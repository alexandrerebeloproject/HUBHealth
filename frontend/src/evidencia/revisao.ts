// Revisão sistemática «light»: estratégia, triagem em 2 fases e contagens PRISMA 2020.
import { SourceItem } from "../sources/types";
import { gravar, ler, uid } from "./armazem";

export type Decisao = "" | "incluir" | "excluir" | "talvez";
export interface Registo { id: string; titulo: string; ano: number | null; doi: string | null; pmid: string | null; url: string; resumo: string; fonte: string; duplicado?: boolean; t1: Decisao; t2: Decisao; motivo?: string }
export interface Projeto { id: string; titulo: string; P: string; I: string; C: string; O: string; sinonimos: Record<"P" | "I" | "C" | "O", string>; filtros: string; registos: Registo[]; criado: number }

const K = "scc.revisoes.v1";
export const listarProjetos = (): Projeto[] => ler<Projeto[]>(K, []);
export const guardarProjeto = (p: Projeto) => { const l = listarProjetos(); const i = l.findIndex((x) => x.id === p.id); if (i >= 0) l[i] = p; else l.unshift(p); gravar(K, l); };
export const apagarProjeto = (id: string) => gravar(K, listarProjetos().filter((p) => p.id !== id));
export const novoProjeto = (titulo: string): Projeto => ({ id: uid(), titulo, P: "", I: "", C: "", O: "", sinonimos: { P: "", I: "", C: "", O: "" }, filtros: "", registos: [], criado: Date.now() });

const termos = (base: string, sin: string) => [base, ...sin.split(/[;,\n]+/)].map((t) => t.trim()).filter(Boolean);
const aspas = (t: string) => (/\s/.test(t) && !/^".*"$/.test(t) ? `"${t}"` : t);
/** Estratégia booleana: sinónimos de cada elemento unidos por OR, elementos por AND (C é opcional). */
export function estrategia(p: Projeto, campo = "[tiab]"): string {
  const blocos = (["P", "I", "C", "O"] as const).map((k) => termos(p[k], p.sinonimos[k])).filter((l) => l.length).map((l) => `(${l.map((t) => aspas(t) + campo).join(" OR ")})`);
  return [blocos.join(" AND "), p.filtros.trim()].filter(Boolean).join(" AND ");
}
export const estrategiaSimples = (p: Projeto) => estrategia(p, "").replace(/\s+/g, " ");

const chave = (r: Pick<Registo, "doi" | "pmid" | "titulo">) => (r.doi ? "d:" + r.doi.toLowerCase() : r.pmid ? "p:" + r.pmid : "t:" + r.titulo.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 80));
/** Junta registos novos marcando duplicados (que ficam contados no PRISMA mas fora da triagem). */
export function juntarRegistos(p: Projeto, itens: SourceItem[]): { novos: number; duplicados: number } {
  const vistos = new Set(p.registos.filter((r) => !r.duplicado).map(chave)); let n = 0, d = 0;
  for (const i of itens) {
    const r: Registo = { id: uid(), titulo: i.title, ano: i.year, doi: i.doi, pmid: i.pmid, url: i.url, resumo: (i.abstract ?? "").slice(0, 4000), fonte: i.sources?.join("+") || i.source, t1: "", t2: "" };
    const k = chave(r); if (vistos.has(k)) { r.duplicado = true; d++; } else { vistos.add(k); n++; }
    p.registos.push(r);
  }
  return { novos: n, duplicados: d };
}
export interface Prisma { identificados: number; duplicados: number; triados: number; excluidosT1: number; porTriar1: number; avaliados: number; excluidosT2: number; porTriar2: number; incluidos: number; motivos: Record<string, number> }
export function prisma(p: Projeto): Prisma {
  const u = p.registos.filter((r) => !r.duplicado);
  const passa1 = u.filter((r) => r.t1 === "incluir" || r.t1 === "talvez");
  const motivos: Record<string, number> = {};
  passa1.filter((r) => r.t2 === "excluir").forEach((r) => { const m = r.motivo?.trim() || "sem motivo"; motivos[m] = (motivos[m] ?? 0) + 1; });
  return {
    identificados: p.registos.length, duplicados: p.registos.length - u.length, triados: u.length,
    excluidosT1: u.filter((r) => r.t1 === "excluir").length, porTriar1: u.filter((r) => !r.t1).length,
    avaliados: passa1.length, excluidosT2: passa1.filter((r) => r.t2 === "excluir").length, porTriar2: passa1.filter((r) => !r.t2 || r.t2 === "talvez").length,
    incluidos: passa1.filter((r) => r.t2 === "incluir").length, motivos,
  };
}
export function prismaMd(p: Projeto): string {
  const x = prisma(p);
  return [`# ${p.titulo}`, `**Pergunta (PICO):** P: ${p.P || "—"} · I: ${p.I || "—"} · C: ${p.C || "—"} · O: ${p.O || "—"}`, "", "**Estratégia:**", "```", estrategia(p), "```", "", "## Fluxo PRISMA 2020",
    `- Registos identificados: ${x.identificados}`, `- Duplicados removidos: ${x.duplicados}`, `- Registos triados (título/resumo): ${x.triados}`, `- Excluídos na triagem: ${x.excluidosT1}${x.porTriar1 ? ` (por triar: ${x.porTriar1})` : ""}`,
    `- Avaliados em texto integral: ${x.avaliados}`, `- Excluídos em texto integral: ${x.excluidosT2}`, ...Object.entries(x.motivos).map(([m, n]) => `  - ${m}: ${n}`), `- **Incluídos: ${x.incluidos}**`,
    "", "## Estudos incluídos", ...p.registos.filter((r) => !r.duplicado && r.t2 === "incluir").map((r) => `- ${r.titulo}${r.ano ? ` (${r.ano})` : ""}${r.doi ? ` — doi:${r.doi}` : ""}`)].join("\n");
}
