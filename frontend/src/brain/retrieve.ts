import { Settings, SourceRef } from "../lib/store";
import { searchLibrary } from "../rag/search";
import { searchAll } from "../sources";
import { Act, noAct } from "./activity";
import { bilingualQuery, fallbackQueries, generateQueries, Queries } from "./queries";

export interface Block { n: number; title: string; year: number | null; page: number | null; type: string; text: string; protocolo?: boolean }

/** Recupera fontes (biblioteca local + externas) e devolve as referências [Fn] com o texto. */
export async function retrieveSources(q: string, s: Settings, act: Act = noAct): Promise<{ sources: SourceRef[]; blocks: Block[] }> {
  const sources: SourceRef[] = []; const blocks: Block[] = [];
  let qs: Queries = fallbackQueries(q);
  if ((s.use_library || s.use_external) && q) qs = await generateQueries(q, s, act);
  if (s.use_library) {
    try {
      act("info", "A pesquisar na biblioteca local…");
      const sem = s.semantic_search ? { url: s.ollama_url, model: s.ollama_embed_model, pergunta: q } : undefined;
      const hits = await searchLibrary(bilingualQuery(q, qs), 6, sem, (m, aviso) => { if (aviso) act("warn", aviso); else if (m === "híbrida") act("info", "Pesquisa híbrida: palavras + significado (embeddings locais)."); });
      act(hits.length ? "ok" : "warn", hits.length ? `${hits.length} excertos encontrados em ${new Set(hits.map((h) => h.doc.id)).size} documentos.` : "Nada relevante na biblioteca local.");
      hits.forEach((h) => { const n = sources.length + 1; const r: SourceRef = { n, title: h.doc.title, year: h.doc.year, page: h.page, path: h.doc.path, doi: h.doc.doi, type: h.doc.type, origin: "local", ...(h.doc.prioritario || h.doc.type === "protocolo" ? { protocolo: true } : {}) }; sources.push(r); blocks.push({ ...r, text: h.text, protocolo: !!h.doc.prioritario || h.doc.type === "protocolo" }); });
    } catch { act("warn", "Biblioteca local indisponível."); }
  }
  if (s.use_external) {
    try {
      const ativos = Object.entries(s.sources).filter(([, v]) => v).map(([k]) => k).join(", ");
      act("info", `A consultar fontes externas (${ativos})…`);
      const { items, status } = await searchAll(qs, s.sources as any, { ncbi: s.ncbi_key, s2: s.s2_key, youtube: s.youtube_key }, { limit: 5 });
      act(items.length ? "ok" : "warn", `${items.length} referências: ` + status.map((x) => `${x.label} ${x.ok ? x.count : "erro"}`).join(" · "));
      items.slice(0, 6).forEach((it) => { const n = sources.length + 1; const r: SourceRef = { n, title: it.title, year: it.year, page: null, path: "", doi: it.doi, type: it.evidence, url: it.url, origin: "externa" }; sources.push(r); blocks.push({ ...r, text: it.abstract || it.title }); });
    } catch { act("warn", "Fontes externas indisponíveis."); }
  }
  return { sources, blocks };
}
