const STOP = new Set(("a o as os um uma de do da dos das em no na nos nas por para com sem e ou que se ao à é são foi the of and or to in on for with is are was by an as at be this that from it its").split(" "));

export function tokenize(s: string): string[] {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
}

export interface Doc { id: number; text: string; boost?: string }
export interface Index { n: number; avg: number; len: number[]; tf: Map<string, Map<number, number>>; ids: number[] }

export function buildIndex(docs: Doc[]): Index {
  const tf = new Map<string, Map<number, number>>(); const len: number[] = []; const ids: number[] = [];
  docs.forEach((d, i) => {
    const toks = tokenize(d.text + (d.boost ? " " + d.boost + " " + d.boost : ""));
    len.push(toks.length); ids.push(d.id);
    for (const t of toks) {
      let m = tf.get(t); if (!m) tf.set(t, (m = new Map()));
      m.set(i, (m.get(i) ?? 0) + 1);
    }
  });
  return { n: docs.length, avg: len.reduce((a, b) => a + b, 0) / Math.max(1, docs.length), len, tf, ids };
}

export function search(ix: Index, query: string, k = 10): { id: number; score: number }[] {
  const k1 = 1.5, b = 0.75; const scores = new Map<number, number>();
  for (const t of new Set(tokenize(query))) {
    const m = ix.tf.get(t); if (!m) continue;
    const idf = Math.log(1 + (ix.n - m.size + 0.5) / (m.size + 0.5));
    for (const [i, f] of m) {
      const s = idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * ix.len[i] / ix.avg));
      scores.set(i, (scores.get(i) ?? 0) + s);
    }
  }
  return [...scores].sort((a, b) => b[1] - a[1]).slice(0, k).map(([i, score]) => ({ id: ix.ids[i], score }));
}
