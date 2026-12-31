/** Circulação: trajetos do sangue pelos dois lados do coração e avanço das partículas ao ritmo das válvulas. */
import { LINHAS, P3, VALVULAS } from "./estruturas";
import { AD, AD_ALTA, AD_BAIXA, AE, VD, VD_AP, VE, VE_AP, VSVD, VSVE } from "./procedimentos";
import { norma, pontosDe, soma } from "./geometria";
import type { Estado } from "./ciclo";

export interface Trajeto { p: P3[]; s: number[]; raio: number[]; comp: number; av: number; semi: number; venoso: boolean }
type N = [P3, number]; // ponto e raio livre
function trajeto(antes: N[], av: P3, vent: N[], semi: P3, depois: N[], venoso: boolean): Trajeto {
  const nos: N[] = [...antes, [av, 0.75], ...vent, [semi, 0.42], ...depois]; const p = nos.map((x) => x[0]); const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + norma(soma(p[i], p[i - 1], -1)));
  return { p, s, raio: nos.map((x) => x[1]), comp: s[s.length - 1], av: s[antes.length], semi: s[antes.length + 1 + vent.length], venoso };
}
const L = (l: keyof typeof LINHAS, r: number, de = 0, ate = 1): N[] => pontosDe([{ l, de, ate }]).filter((_, i) => i % 2 === 0).map((p) => [p, r]);
const vd: N[] = [[VD, 1.1], [[0.4, -2.3, 3.0], 0.8], [VD_AP, 0.3], [[-0.5, -1.2, 2.8], 0.8], [VSVD, 0.8]], ve: N[] = [[VE, 0.9], [[2.4, -1.6, 1.4], 0.75], [VE_AP, 0.45], [[1.2, -0.4, 0.1], 0.8], [VSVE, 0.45]];
const T = VALVULAS.tricuspide.c, M = VALVULAS.mitral.c, P = VALVULAS.pulmonar.c, A = VALVULAS.aortica.c;
export const TRAJETOS: Trajeto[] = [
  trajeto([...L("vcs", 0.6), [AD_ALTA, 0.9], [AD, 1.2]], T, vd, P, [...L("tp", 0.6, 0.2), ...L("ape", 0.45, 0.1)], true),
  trajeto([...L("vci", 0.7), [AD_BAIXA, 1.1], [AD, 1.2]], T, vd, P, [...L("tp", 0.6, 0.2), ...L("apd", 0.45, 0.1)], true),
  ...(["vpse", "vpie", "vpsd", "vpid"] as const).map((v) => trajeto([...L(v, 0.25, 1, 0), [AE, 0.8]], M, ve, A, L("aorta", 0.55, 0.05, 0.7), false)),
];
export interface Gota { t: number; s: number; a: number; r: number; v: number }
export function criarGotas(n = 420, aleat: () => number = Math.random): Gota[] {
  return Array.from({ length: n }, (_, i) => { const dir = i % 2 === 0; const t = dir ? (i / 2) % 2 : 2 + ((i - 1) / 2) % 4; return { t, s: aleat() * TRAJETOS[t].comp, a: aleat() * 2 * Math.PI, r: Math.sqrt(aleat()), v: 0.75 + aleat() * 0.5 }; });
}
/** Avança uma gota dt segundos. Não atravessa válvulas fechadas. */
export function avancar(g: Gota, e: Pick<Estado, "av" | "semi">, dt: number) {
  const t = TRAJETOS[g.t]; let v: number, limite = Infinity;
  if (g.s < t.av) { v = 4 + 9 * e.av; if (e.av < 0.15) limite = t.av - 0.15 - 1.6 * g.r * (g.v - 0.5); }
  else if (g.s < t.semi) { v = e.semi > 0.15 ? 30 * e.semi : 9 * e.av; if (e.semi < 0.15) limite = t.semi - 0.2 - 2.2 * g.r * (g.v - 0.5); }
  else v = 4 + 26 * e.semi;
  const novo = g.s + v * g.v * dt; g.s = novo > limite ? Math.max(g.s, limite) : novo; if (g.s >= t.comp) g.s -= t.comp;
}
export function lugar(g: Gota): P3 {
  const t = TRAJETOS[g.t]; let i = 0; while (i < t.s.length - 2 && t.s[i + 1] < g.s) i++;
  const u = Math.min(1, Math.max(0, (g.s - t.s[i]) / (t.s[i + 1] - t.s[i] || 1))); const p = [0, 1, 2].map((k) => t.p[i][k] + (t.p[i + 1][k] - t.p[i][k]) * u) as P3; const r = (t.raio[i] + (t.raio[i + 1] - t.raio[i]) * u) * g.r;
  // desvio transversal simples: três senos desfasados dão um espalhamento uniforme sem calcular referenciais
  return [p[0] + r * Math.cos(g.a), p[1] + r * Math.sin(g.a) * 0.8, p[2] + r * Math.sin(g.a + 2.1) * 0.8];
}
