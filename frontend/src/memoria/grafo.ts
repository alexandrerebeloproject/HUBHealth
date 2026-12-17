import { CasoRec } from "./casos";
import { semelhantes } from "./similar";

export interface No { id: string; tipo: "caso" | "diagnostico" | "fonte"; label: string; x: number; y: number; ref?: string }
export interface Aresta { a: string; b: string; tipo: "diagnostico" | "fonte" | "semelhante"; w: number }
export interface Grafo { nos: No[]; arestas: Aresta[] }

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Grafo de relações: casos ↔ diagnóstico principal ↔ fontes partilhadas ↔ casos semelhantes. */
export function construirGrafo(casos: CasoRec[], opts: { todasFontes?: boolean; limiarSemelhanca?: number } = {}): Grafo {
  const nos = new Map<string, No>(); const arestas: Aresta[] = []; const lim = opts.limiarSemelhanca ?? 0.35;
  const add = (n: Omit<No, "x" | "y">) => { if (!nos.has(n.id)) nos.set(n.id, { ...n, x: 0, y: 0 }); };
  const usoFonte = new Map<string, Set<string>>(); const fonteLabel = new Map<string, string>();
  for (const c of casos) {
    add({ id: `c:${c.id}`, tipo: "caso", label: c.titulo.slice(0, 40), ref: c.id });
    const d = norm(c.hipotese).slice(0, 60); if (d) { add({ id: `d:${d}`, tipo: "diagnostico", label: c.hipotese.slice(0, 50) }); arestas.push({ a: `c:${c.id}`, b: `d:${d}`, tipo: "diagnostico", w: 1 }); }
    for (const f of c.fontes) { const k = (f.doi ?? "").toLowerCase() || norm(f.title).slice(0, 80); if (!k) continue; fonteLabel.set(k, f.title); (usoFonte.get(k) ?? usoFonte.set(k, new Set()).get(k)!).add(c.id); }
  }
  for (const [k, ids] of usoFonte) {
    if (!opts.todasFontes && ids.size < 2) continue; add({ id: `f:${k}`, tipo: "fonte", label: (fonteLabel.get(k) ?? k).slice(0, 45) });
    for (const id of ids) arestas.push({ a: `c:${id}`, b: `f:${k}`, tipo: "fonte", w: 1 });
  }
  const visto = new Set<string>();
  for (const c of casos) for (const s of semelhantes(c, casos, 3)) if (s.rel >= lim) { const key = [c.id, s.caso.id].sort().join("|"); if (!visto.has(key)) { visto.add(key); arestas.push({ a: `c:${c.id}`, b: `c:${s.caso.id}`, tipo: "semelhante", w: s.rel }); } }
  return layout({ nos: [...nos.values()], arestas });
}

/** Disposição por forças (determinística) dentro de 800×520. */
export function layout(g: Grafo, W = 800, H = 520, iter = 220): Grafo {
  const n = g.nos.length; if (!n) return g; const idx = new Map(g.nos.map((x, i) => [x.id, i]));
  const X = g.nos.map((_, i) => W / 2 + Math.cos((2 * Math.PI * i) / n) * W * 0.3), Y = g.nos.map((_, i) => H / 2 + Math.sin((2 * Math.PI * i) / n) * H * 0.3);
  const k = Math.sqrt((W * H) / Math.max(1, n)) * 0.7;
  for (let it = 0; it < iter; it++) {
    const t = 1 - it / iter; const dx = new Array(n).fill(0), dy = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let ex = X[i] - X[j], ey = Y[i] - Y[j]; let d = Math.hypot(ex, ey) || 0.01; const f = (k * k) / d; ex /= d; ey /= d; dx[i] += ex * f; dy[i] += ey * f; dx[j] -= ex * f; dy[j] -= ey * f; }
    for (const e of g.arestas) { const i = idx.get(e.a)!, j = idx.get(e.b)!; let ex = X[i] - X[j], ey = Y[i] - Y[j]; const d = Math.hypot(ex, ey) || 0.01; const f = (d * d) / k; ex /= d; ey /= d; dx[i] -= ex * f; dy[i] -= ey * f; dx[j] += ex * f; dy[j] += ey * f; }
    for (let i = 0; i < n; i++) { dx[i] += (W / 2 - X[i]) * 0.05; dy[i] += (H / 2 - Y[i]) * 0.05; const d = Math.hypot(dx[i], dy[i]) || 1; const m = Math.min(d, 30 * t + 2); X[i] += (dx[i] / d) * m; Y[i] += (dy[i] / d) * m; X[i] = Math.max(30, Math.min(W - 30, X[i])); Y[i] = Math.max(30, Math.min(H - 30, Y[i])); }
  }
  return { ...g, nos: g.nos.map((x, i) => ({ ...x, x: X[i], y: Y[i] })) };
}
