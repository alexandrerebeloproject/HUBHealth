// Favoritos e histórico das calculadoras (só no browser).
const KF = "scc.calc.fav.v1", KH = "scc.calc.hist.v1";
export interface RegCalc { id: string; nome: string; resumo: string; t: number }
const rd = <T,>(k: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? d; } catch { return d; } };
export const favoritos = (): string[] => rd<string[]>(KF, []);
export function alternarFavorito(id: string): string[] {
  const f = favoritos(); const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
  localStorage.setItem(KF, JSON.stringify(n)); window.dispatchEvent(new Event("scc-calc")); return n;
}
export const historico = (): RegCalc[] => rd<RegCalc[]>(KH, []);
/** Guarda um cálculo (o mesmo resumo seguido não se repete); máximo 25. */
export function registar(r: Omit<RegCalc, "t">) {
  const h = historico(); if (h[0]?.resumo === r.resumo) return;
  localStorage.setItem(KH, JSON.stringify([{ ...r, t: Date.now() }, ...h].slice(0, 25))); window.dispatchEvent(new Event("scc-calc"));
}
export const limparHistorico = () => { localStorage.removeItem(KH); window.dispatchEvent(new Event("scc-calc")); };
