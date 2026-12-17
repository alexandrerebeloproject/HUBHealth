import { NotaLike } from "./similar";

const K_N = "scc.memoria.notas.v1", K_I = "scc.memoria.ideias.v1", K_U = "scc.memoria.usar.v1";
export type Nota = NotaLike;
export interface Ideia { id: string; titulo: string; pergunta: string; P: string; I: string; C: string; O: string; desenho: string; notas: string; origem?: string; estado: "ideia" | "a estudar" | "descartada"; criado: number }

const rd = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return d; } };
const wr = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } window.dispatchEvent(new Event("scc-memoria")); };
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const listNotas = (): Nota[] => rd<Nota[]>(K_N, []);
export const addNota = (n: Omit<Nota, "id" | "criado">) => { const l = [{ ...n, id: uid(), criado: Date.now() }, ...listNotas()]; wr(K_N, l); return l[0]; };
export const delNota = (id: string) => wr(K_N, listNotas().filter((n) => n.id !== id));
export const listIdeias = (): Ideia[] => rd<Ideia[]>(K_I, []);
export const addIdeia = (i: Omit<Ideia, "id" | "criado" | "estado"> & { estado?: Ideia["estado"] }) => { const l = [{ estado: "ideia" as const, ...i, id: uid(), criado: Date.now() }, ...listIdeias()]; wr(K_I, l); return l[0]; };
export const setIdeia = (id: string, p: Partial<Ideia>) => wr(K_I, listIdeias().map((i) => (i.id === id ? { ...i, ...p } : i)));
export const delIdeia = (id: string) => wr(K_I, listIdeias().filter((i) => i.id !== id));
export const usarMemoria = (): boolean => rd<boolean>(K_U, true);
export const setUsarMemoria = (v: boolean) => wr(K_U, v);
export const parseTags = (s: string) => [...new Set(s.split(/[,#\s]+/).map((t) => t.trim().toLowerCase()).filter(Boolean))];
