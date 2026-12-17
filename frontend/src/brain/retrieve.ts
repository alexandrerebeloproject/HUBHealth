import { Settings, SourceRef } from "../lib/store";
import { searchLibrary } from "../rag/search";
import { searchAll } from "../sources";
import { bilingualQuery, fallbackQueries, generateQueries, Queries } from "./queries";

export interface Block { n: number; title: string; year: number | null; page: number | null; type: string; text: string }

/** Recupera fontes (biblioteca local + externas) e devolve as referências [Fn] com o texto. */
export async function retrieveSources(q: string, s: Settings): Promise<{ sources: SourceRef[]; blocks: Block[] }> {
  const sources: SourceRef[] = []; const blocks: Block[] = [];
  let qs: Queries = fallbackQueries(q);
  if ((s.use_library || s.use_external) && q) qs = await generateQueries(q, s);
  if (s.use_library) {
    try {
      const hits = await searchLibrary(bilingualQuery(q, qs), 6);
      hits.forEach((h) => { const n = sources.length + 1; const r: SourceRef = { n, title: h.doc.title, year: h.doc.year, page: h.page, path: h.doc.path, doi: h.doc.doi, type: h.doc.type, origin: "local" }; sources.push(r); blocks.push({ ...r, text: h.text }); });
    } catch { /* sem biblioteca */ }
  }
  if (s.use_external) {
    try {
      const { items } = await searchAll(qs, s.sources as any, { ncbi: s.ncbi_key, s2: s.s2_key, youtube: s.youtube_key }, { limit: 5 });
      items.slice(0, 6).forEach((it) => { const n = sources.length + 1; const r: SourceRef = { n, title: it.title, year: it.year, page: null, path: "", doi: it.doi, type: it.evidence, url: it.url, origin: "externa" }; sources.push(r); blocks.push({ ...r, text: it.abstract || it.title }); });
    } catch { /* fontes externas indisponíveis */ }
  }
  return { sources, blocks };
}
