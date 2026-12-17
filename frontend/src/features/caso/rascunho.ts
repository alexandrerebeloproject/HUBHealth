import { CasoForm, emptyForm } from "../../caso/build";

const KEY = "scc.caso.rascunho.v1";
export const loadRascunho = (): CasoForm => { try { return { ...emptyForm(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return emptyForm(); } };
export const saveRascunho = (f: CasoForm) => { try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* quota */ } };
export function addCalculo(texto: string) { const f = loadRascunho(); if (!f.calculos.includes(texto)) f.calculos.push(texto); saveRascunho(f); window.dispatchEvent(new Event("scc-rascunho")); }
