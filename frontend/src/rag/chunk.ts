// ~800 tokens ≈ 3200 caracteres; sobreposição ~100 tokens ≈ 400 caracteres.
export const CHUNK_CHARS = 3200;
export const OVERLAP_CHARS = 400;

export interface Page { page: number | null; text: string }
export interface Chunk { page: number | null; text: string }

function splitLong(s: string): string[] {
  if (s.length <= CHUNK_CHARS) return [s];
  const out: string[] = [];
  for (let i = 0; i < s.length; i += CHUNK_CHARS - OVERLAP_CHARS) out.push(s.slice(i, i + CHUNK_CHARS));
  return out;
}

/** Agrupa parágrafos até ~CHUNK_CHARS, com sobreposição, preservando o nº de página do início do chunk. */
export function chunkPages(pages: Page[]): Chunk[] {
  const out: Chunk[] = [];
  let cur = ""; let curPage: number | null = null; let started = false;
  const flush = () => {
    const t = cur.trim();
    if (t.length > 40) out.push({ page: curPage, text: t });
    cur = t.length > OVERLAP_CHARS ? t.slice(-OVERLAP_CHARS) : "";
    started = false;
  };
  for (const p of pages) {
    const paras = p.text.split(/\n+/).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean).flatMap(splitLong);
    for (const para of paras) {
      if (cur.length + para.length > CHUNK_CHARS && cur.length > OVERLAP_CHARS) flush();
      if (!started) { curPage = p.page; started = true; }
      cur += (cur ? " " : "") + para;
    }
  }
  if (cur.trim().length > 40 && (started || out.length === 0)) out.push({ page: curPage, text: cur.trim() });
  return out;
}
