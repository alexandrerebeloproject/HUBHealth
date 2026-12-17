import { buildIndex, Index, search as bm25 } from "./bm25";
import { allChunks, allDocs, ChunkRec, DocRec } from "./db";

let cache: { ix: Index; chunks: Map<number, ChunkRec>; docs: Map<number, DocRec> } | null = null;
export const invalidateIndex = () => { cache = null; };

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

/** Pesquisa híbrida simples: BM25 nos chunks (título com reforço); máx. 2 chunks por documento. */
export async function searchLibrary(query: string, k = 6): Promise<Hit[]> {
  const c = await ensure();
  if (!c.ix.n) return [];
  const per = new Map<number, number>(); const out: Hit[] = [];
  for (const r of bm25(c.ix, query, k * 6)) {
    const ch = c.chunks.get(r.id)!; const doc = c.docs.get(ch.docId)!;
    if ((per.get(doc.id!) ?? 0) >= 2) continue;
    per.set(doc.id!, (per.get(doc.id!) ?? 0) + 1);
    out.push({ chunkId: r.id, score: r.score, text: ch.text, page: ch.page, doc });
    if (out.length >= k) break;
  }
  return out;
}

export async function libraryStats() {
  const docs = await allDocs();
  return { docs, ok: docs.filter((d) => d.status === "ok").length, chunks: docs.reduce((a, d) => a + d.chunks, 0) };
}
