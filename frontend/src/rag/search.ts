import { buildIndex, Index, search as bm25 } from "./bm25";
import { allChunks, allDocs, ChunkRec, DocRec } from "./db";
import { invalidarVetores, maisProximos, rrf } from "./semantica";

let cache: { ix: Index; chunks: Map<number, ChunkRec>; docs: Map<number, DocRec> } | null = null;
export const invalidateIndex = () => { cache = null; invalidarVetores(); };

async function ensure() {
  if (cache) return cache;
  const [allD, allC] = await Promise.all([allDocs(), allChunks()]);
  const docs = allD.filter((d) => d.enabled !== false);
  const on = new Set(docs.map((d) => d.id!));
  const chunks = allC.filter((c) => on.has(c.docId));
  const dm = new Map(docs.map((d) => [d.id!, d]));
  const ix = buildIndex(chunks.map((c) => ({ id: c.id!, text: c.text, boost: dm.get(c.docId)?.title })));
  cache = { ix, chunks: new Map(chunks.map((c) => [c.id!, c])), docs: dm };
  return cache;
}

export interface Hit { chunkId: number; score: number; text: string; page: number | null; doc: DocRec }

export interface Semantica { url: string; model: string; pergunta: string }
export type ModoPesquisa = "palavras" | "híbrida";

/** Pesquisa na biblioteca: BM25 (palavras, título com reforço) e, se houver vetores, também por significado
 *  (embeddings do Ollama), fundidos por RRF. Máx. 2 excertos por documento. Sem Ollama → só palavras. */
export async function searchLibrary(query: string, k = 6, sem?: Semantica, onModo?: (m: ModoPesquisa, aviso?: string) => void): Promise<Hit[]> {
  const c = await ensure();
  if (!c.ix.n) return [];
  const pal = bm25(c.ix, query, Math.max(60, k * 6));
  let ordem: { id: number; score: number }[] = pal; let modo: ModoPesquisa = "palavras"; let aviso: string | undefined;
  if (sem) {
    try {
      const viz = await maisProximos(sem.url, sem.model, sem.pergunta, new Set(c.chunks.keys()));
      if (viz.length) { ordem = rrf([pal.map((x) => x.id), viz]); modo = "híbrida"; } else aviso = "Ainda sem embeddings: pesquisa só por palavras.";
    } catch (e: any) { aviso = `Pesquisa por significado indisponível (${e?.message ?? e}); usei só palavras.`; }
  }
  onModo?.(modo, aviso);
  // Protocolos do serviço (marcados pelo utilizador ou classificados como «protocolo») sobem na ordem: +30 % na pontuação.
  const prio = (id: number) => { const ch = c.chunks.get(id); const d = ch && c.docs.get(ch.docId); return !!d && (d.prioritario || d.type === "protocolo"); };
  ordem = ordem.map((r) => ({ id: r.id, score: prio(r.id) ? r.score * 1.3 : r.score })).sort((a, b) => b.score - a.score);
  const per = new Map<number, number>(); const out: Hit[] = [];
  for (const r of ordem) {
    const ch = c.chunks.get(r.id); if (!ch) continue; const doc = c.docs.get(ch.docId)!;
    if ((per.get(doc.id!) ?? 0) >= 2) continue;
    per.set(doc.id!, (per.get(doc.id!) ?? 0) + 1);
    out.push({ chunkId: r.id, score: r.score, text: ch.text, page: ch.page, doc });
    if (out.length >= k) break;
  }
  return out;
}

/** Todos os excertos ativos que contêm o padrão dado (ex.: legendas de figuras), com o respetivo documento. */
export async function excertosCom(re: RegExp): Promise<{ text: string; page: number | null; doc: DocRec }[]> {
  const c = await ensure(); const out: { text: string; page: number | null; doc: DocRec }[] = [];
  for (const x of c.chunks.values()) if (re.test(x.text)) { const doc = c.docs.get(x.docId); if (doc) out.push({ text: x.text, page: x.page, doc }); }
  return out;
}

export async function libraryStats() {
  const docs = await allDocs();
  return { docs, ok: docs.filter((d) => d.status === "ok").length, chunks: docs.reduce((a, d) => a + d.chunks, 0) };
}
