// Perguntas próprias e resultados recebidos (só neste browser).
import type { Questao } from "./banco";
import { CodigoRes, ID_PROPRIAS } from "./gerar";

const KP = "scc.quiz.proprias.v1", KR = "scc.quiz.resultados.v1";
const rd = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const ev = () => window.dispatchEvent(new Event("scc-quiz"));

export const proprias = (): Questao[] => rd<Questao[]>(KP, []);
export function guardarPropria(q: Omit<Questao, "id" | "cat"> & { id?: number }): Questao {
  const l = proprias(); const id = q.id ?? Math.max(ID_PROPRIAS - 1, ...l.map((x) => x.id)) + 1;
  const nova: Questao = { ...q, id, cat: "OUT" };
  localStorage.setItem(KP, JSON.stringify(q.id ? l.map((x) => (x.id === id ? nova : x)) : [...l, nova])); ev(); return nova;
}
export const apagarPropria = (id: number) => { localStorage.setItem(KP, JSON.stringify(proprias().filter((x) => x.id !== id))); ev(); };

export interface Registo extends CodigoRes { recebido: number }
export const resultados = (): Registo[] => rd<Registo[]>(KR, []);
const chave = (r: CodigoRes) => `${r.t}|${r.s}|${r.n}|${r.k}|${r.q.join(",")}`;
/** Junta códigos novos (ignora repetidos). Devolve quantos foram acrescentados. */
export const registarCodigos = (l: CodigoRes[]): number => registarNovos(l).length;
/** Igual, mas devolve os registos acrescentados. */
export function registarNovos(l: CodigoRes[]): Registo[] {
  const atual = resultados(); const vistos = new Set(atual.map(chave)); const novos: Registo[] = [];
  for (const r of l) { const k = chave(r); if (!vistos.has(k)) { vistos.add(k); novos.push({ ...r, recebido: Date.now() }); } }
  if (novos.length) { localStorage.setItem(KR, JSON.stringify([...atual, ...novos])); ev(); }
  return novos;
}
/** Junta resultados de uma cópia de segurança (sem duplicar). */
export function juntarResultados(l: Registo[]): number { return registarNovos(l.filter((r) => r && typeof r.k === "string" && Array.isArray(r.q))).length; }
export const apagarResultados = (t: string, s: number) => { localStorage.setItem(KR, JSON.stringify(resultados().filter((r) => !(r.t === t && r.s === s)))); ev(); };

/** Grupos de resultados por quiz (título + conjunto). */
export function grupos(l: Registo[]): { t: string; s: number; regs: Registo[] }[] {
  const m = new Map<string, { t: string; s: number; regs: Registo[] }>();
  for (const r of l) { const k = `${r.t}|${r.s}`; if (!m.has(k)) m.set(k, { t: r.t, s: r.s, regs: [] }); m.get(k)!.regs.push(r); }
  return [...m.values()].sort((a, b) => Math.max(...b.regs.map((r) => r.recebido)) - Math.max(...a.regs.map((r) => r.recebido)));
}
/** % de acerto por questão (mais difíceis primeiro) e média do grupo. */
export function estatisticas(regs: Registo[]) {
  const por = new Map<number, [number, number]>();
  for (const r of regs) r.q.forEach((id, i) => { const p = por.get(id) ?? [0, 0]; p[1]++; if (r.k[i] === "1") p[0]++; por.set(id, p); });
  const questoes = [...por.entries()].map(([id, [ok, n]]) => ({ id, ok, n, pct: Math.round((ok / n) * 100) })).sort((a, b) => a.pct - b.pct || a.id - b.id);
  const pcts = regs.map((r) => (r.k.length ? (r.k.split("").filter((x) => x === "1").length / r.k.length) * 100 : 0));
  return { questoes, media: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0 };
}
