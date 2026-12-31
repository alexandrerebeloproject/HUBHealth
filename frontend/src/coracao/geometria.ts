/** Geometria pura (sem WebGL): eixo do coração, deformação do batimento, planos de corte e trajetos dos cateteres. */
import { APEX, LINHAS, P3, VALVULAS } from "./estruturas";
import type { Troco, Vista } from "./procedimentos";

export const soma = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norma = (a: P3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: P3): P3 => { const m = norma(a) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
export const cruz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const M = VALVULAS.mitral.c, T = VALVULAS.tricuspide.c, A = VALVULAS.aortica.c;

export const BASE: P3 = [(M[0] + T[0]) / 2, (M[1] + T[1]) / 2, (M[2] + T[2]) / 2];
const eixo = soma(APEX, BASE, -1);
export const EIXO = unit(eixo), COMP = norma(eixo);
export const CENTRO_AE: P3 = [-1.27, 1.93, -3.2], CENTRO_AD: P3 = [-3.9, -0.3, 0];

const passoSuave = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Campo de deformação do batimento. V: contração ventricular (0–1); Au: contração auricular (0–1). Tem um gémeo em GLSL (GLSL_DEFORMA). */
export function deforma(p: P3, V: number, Au: number): P3 {
  const d = soma(p, BASE, -1); const s = dot(d, EIXO) / COMP; const rad = soma(d, EIXO, -s * COMP);
  const w = passoSuave(-0.02, 0.3, s); let q = soma(p, rad, -0.16 * V * w);
  const lon = s < 0 ? passoSuave(-0.9, 0, s) : 1 - Math.min(1, s); q = soma(q, EIXO, COMP * 0.085 * V * lon);
  for (const [c, l] of [[CENTRO_AE, 7], [CENTRO_AD, 9]] as [P3, number][]) { const e = soma(p, c, -1); const g = Math.exp(-dot(e, e) / l); q = soma(q, e, -0.14 * Au * g); }
  return q;
}
const v3 = (p: P3) => `vec3(${p.map((x) => x.toFixed(4)).join(",")})`;
export const GLSL_DEFORMA = `
uniform float uV; uniform float uA;
vec3 deforma(vec3 p){
  vec3 d=p-${v3(BASE)}; float s=dot(d,${v3(EIXO)})/${COMP.toFixed(4)}; vec3 rad=d-${v3(EIXO)}*s*${COMP.toFixed(4)};
  vec3 q=p-rad*.16*uV*smoothstep(-.02,.3,s);
  float lon=s<0.?smoothstep(-.9,0.,s):1.-min(1.,s); q+=${v3(EIXO)}*${(COMP * 0.085).toFixed(4)}*uV*lon;
  vec3 e=p-${v3(CENTRO_AE)}; q-=e*.14*uA*exp(-dot(e,e)/7.); e=p-${v3(CENTRO_AD)}; q-=e*.14*uA*exp(-dot(e,e)/9.);
  return q;
}`;

/** Atraso da ativação elétrica dentro dos ventrículos (s): primeiro o ápex, depois a base. */
export const GLSL_ATIVACAO = `float uAtv(vec3 p){ float s=clamp(dot(p-${v3(BASE)},${v3(EIXO)})/${COMP.toFixed(4)},0.,1.); return .062*(1.-s)+.012*n3(p); }`;

export type Corte = "nenhum" | "quatro" | "longo" | "frontal" | "curto";
const plano = (a: P3, b: P3, c: P3, sinal: P3) => { let n = unit(cruz(soma(b, a, -1), soma(c, a, -1))); if (dot(n, sinal) < 0) n = [-n[0], -n[1], -n[2]]; return { n, d: -dot(n, a) }; };
/** Planos: mantém-se o lado para onde aponta n (n·p + d ≥ 0). */
export const CORTES: Record<Exclude<Corte, "nenhum">, { nome: string; n: P3; d: number }> = {
  quatro: { nome: "Quatro câmaras", ...plano(APEX, M, T, [0, -1, 0]) },
  longo: { nome: "Eixo longo do VE", ...plano(APEX, M, A, [-1, 0, 0]) },
  frontal: { nome: "Frontal", n: [0, 0, -1], d: 0.4 },
  curto: { nome: "Eixo curto", n: [-EIXO[0], -EIXO[1], -EIXO[2]], d: dot(EIXO, BASE) + COMP * 0.42 },
};
export const VISTAS: Record<Vista, { nome: string; dir: P3 }> = {
  anterior: { nome: "Anterior", dir: [0, 0.05, 1] }, posterior: { nome: "Posterior", dir: [0, 0.05, -1] }, esquerda: { nome: "Esquerda", dir: [1, 0.05, 0.1] }, direita: { nome: "Direita", dir: [-1, 0.05, 0.1] },
  superior: { nome: "Superior (base)", dir: [0, 1, 0.05] }, inferior: { nome: "Inferior", dir: [0, -1, 0.05] }, oad: { nome: "OAD 30°", dir: [-0.5, 0.05, 0.866] }, oae: { nome: "OAE 45°", dir: [0.707, 0.05, 0.707] },
  quatro: { nome: "Quatro câmaras", dir: [-CORTES.quatro.n[0], -CORTES.quatro.n[1], -CORTES.quatro.n[2]] },
};

/** Pontos de um trajeto, com troços de linhas centrais (de/ate em fração do comprimento), sem pontos colados. */
export function pontosDe(caminho: Troco[]): P3[] {
  const r: P3[] = [];
  for (const c of caminho) {
    if (Array.isArray(c)) { r.push(c); continue; }
    const L = LINHAS[c.l]; const de = c.de ?? 0, ate = c.ate ?? 1; const n = Math.max(2, Math.round(Math.abs(ate - de) * (L.length - 1)) + 1);
    for (let i = 0; i < n; i++) r.push(naLinha(L, de + ((ate - de) * i) / (n - 1)));
  }
  return r.filter((p, i) => i === 0 || norma(soma(p, r[i - 1], -1)) > 0.12);
}
export function naLinha(L: P3[], f: number): P3 {
  const x = Math.min(0.99999, Math.max(0, f)) * (L.length - 1); const i = Math.floor(x), u = x - i; return [0, 1, 2].map((k) => L[i][k] + (L[i + 1][k] - L[i][k]) * u) as P3;
}
