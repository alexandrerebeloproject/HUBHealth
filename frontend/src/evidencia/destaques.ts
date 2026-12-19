// Destaques e anotações sobre documentos da biblioteca local (guardados só neste computador).
import { gravar, ler, uid } from "./armazem";
export type Cor = "amarelo" | "verde" | "rosa" | "azul";
export interface Destaque { id: string; docId: number; path: string; docTitulo: string; page: number | null; texto: string; nota: string; cor: Cor; criado: number }
const K = "scc.destaques.v1";
export const listarDestaques = (docId?: number) => ler<Destaque[]>(K, []).filter((d) => docId === undefined || d.docId === docId);
export const addDestaque = (d: Omit<Destaque, "id" | "criado">) => { const n = { ...d, texto: d.texto.trim().slice(0, 2000), id: uid(), criado: Date.now() }; gravar(K, [n, ...listarDestaques()]); return n; };
export const setDestaque = (id: string, p: Partial<Destaque>) => gravar(K, listarDestaques().map((d) => (d.id === id ? { ...d, ...p } : d)));
export const delDestaque = (id: string) => gravar(K, listarDestaques().filter((d) => d.id !== id));
/** Marca no texto de uma página os destaques existentes (devolve segmentos para desenhar). */
export function segmentos(texto: string, ds: Pick<Destaque, "texto" | "cor" | "id">[]): { t: string; d?: { cor: Cor; id: string } }[] {
  const marcas: { i: number; f: number; cor: Cor; id: string }[] = [];
  for (const d of ds) { const i = texto.indexOf(d.texto); if (i >= 0 && !marcas.some((m) => i < m.f && i + d.texto.length > m.i)) marcas.push({ i, f: i + d.texto.length, cor: d.cor, id: d.id }); }
  marcas.sort((a, b) => a.i - b.i);
  const out: { t: string; d?: { cor: Cor; id: string } }[] = []; let p = 0;
  for (const m of marcas) { if (m.i > p) out.push({ t: texto.slice(p, m.i) }); out.push({ t: texto.slice(m.i, m.f), d: { cor: m.cor, id: m.id } }); p = m.f; }
  if (p < texto.length) out.push({ t: texto.slice(p) });
  return out;
}
export function destaquesMd(l: Destaque[]): string {
  const por = new Map<string, Destaque[]>(); l.forEach((d) => por.set(d.docTitulo, [...(por.get(d.docTitulo) ?? []), d]));
  return [...por].map(([t, ds]) => [`## ${t}`, ...ds.map((d) => `> ${d.texto}${d.page ? ` (p. ${d.page})` : ""}${d.nota ? `\n\n${d.nota}` : ""}`)].join("\n\n")).join("\n\n");
}
