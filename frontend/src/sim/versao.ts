import { GUIDELINE } from "./scenarios";

const KEY = "scc.sim.versao.v1";
export interface Versao { nome: string; nota: string; docTitulo?: string; docPath?: string; atualizada?: number }
export const versaoPadrao = (): Versao => ({ nome: GUIDELINE.nome, nota: GUIDELINE.nota });
export function loadVersao(): Versao { try { return { ...versaoPadrao(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return versaoPadrao(); } }
export function saveVersao(v: Versao) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* quota */ } window.dispatchEvent(new Event("scc-versao")); }
export const repor = () => { localStorage.removeItem(KEY); window.dispatchEvent(new Event("scc-versao")); };

const RE = /\b(ERC|resuscitation council|ressuscita[çc][ãa]o|reanima[çc][ãa]o|suporte (avan[çc]ado|b[áa]sico) de vida|advanced life support|basic life support|\bSAV\b|\bSBV\b|\bDAE\b|INEM|PNSDA|ACLS|BLS|ALS|cardiac arrest|paragem card[íi]aca)\b/i;
export interface DocLike { title: string; path: string; year: number | null; type: string; status: string; enabled?: boolean }
/** Documentos da biblioteca que parecem guidelines de reanimação, do mais recente para o mais antigo. */
export function candidatos<T extends DocLike>(docs: T[]): T[] {
  return docs.filter((d) => d.status === "ok" && d.enabled !== false && RE.test(`${d.title} ${d.path}`))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (a.type === "guideline" ? -1 : 0) - (b.type === "guideline" ? -1 : 0));
}
export function nomeDeDoc(d: { title: string; year: number | null }) { return `${d.title.slice(0, 90)}${d.year ? ` (${d.year})` : ""}`; }
