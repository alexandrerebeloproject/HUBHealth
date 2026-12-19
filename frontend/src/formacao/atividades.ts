// Registo de atividades de formação (para o painel de competências e o certificado de horas).
import { gravar, ler } from "../evidencia/armazem";
import { listarSessoes } from "../sim/sessoes";

export type TipoAtividade = "simulação" | "flashcards" | "caso interativo" | "quiz" | "leitura crítica";
export interface Atividade { tipo: TipoAtividade; titulo: string; data: number; segundos: number; pontos?: number | null }
const K = "scc.formacao.atividades.v1";
export const atividadesProprias = (): Atividade[] => ler<Atividade[]>(K, []);
export function registarAtividade(a: Atividade) { if (a.segundos < 5) return; gravar(K, [a, ...atividadesProprias()].slice(0, 2000)); }
/** Todas as atividades: as registadas + as sessões de simulação (com duração). */
export function todasAtividades(): Atividade[] {
  const sims: Atividade[] = listarSessoes().map((s) => ({ tipo: "simulação", titulo: s.cenario, data: s.data, segundos: s.duracao ?? 0, pontos: s.pontos }));
  return [...atividadesProprias(), ...sims].sort((a, b) => b.data - a.data);
}
export interface Resumo { tipo: TipoAtividade; n: number; segundos: number; media: number | null }
export function resumir(l: Atividade[]): Resumo[] {
  const m = new Map<TipoAtividade, Atividade[]>(); l.forEach((a) => m.set(a.tipo, [...(m.get(a.tipo) ?? []), a]));
  return [...m].map(([tipo, as]) => { const p = as.map((a) => a.pontos).filter((x): x is number => typeof x === "number"); return { tipo, n: as.length, segundos: as.reduce((s, a) => s + a.segundos, 0), media: p.length ? Math.round(p.reduce((s, x) => s + x, 0) / p.length) : null }; });
}
export const horas = (seg: number) => { const h = Math.floor(seg / 3600), m = Math.round((seg % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`; };
export function certificadoMd(nome: string, de: number, ate: number, l: Atividade[]): string {
  const f = l.filter((a) => a.data >= de && a.data <= ate); const r = resumir(f); const tot = f.reduce((s, a) => s + a.segundos, 0);
  const d = (t: number) => new Date(t).toLocaleDateString("pt-PT");
  return [`# Registo de horas de formação`, "", `**Formando:** ${nome || "—"}  `, `**Período:** ${d(de)} a ${d(ate)}  `, `**Total:** ${horas(tot)}`, "",
    "| Atividade | N.º | Tempo | Pontuação média |", "|---|---|---|---|", ...r.map((x) => `| ${x.tipo} | ${x.n} | ${horas(x.segundos)} | ${x.media ?? "—"} |`), "",
    "## Detalhe", "", ...f.map((a) => `- ${d(a.data)} · ${a.tipo} · ${a.titulo} · ${horas(a.segundos)}${typeof a.pontos === "number" ? ` · ${a.pontos} pts` : ""}`), "",
    "_Registo autodeclarado gerado pelo HUBHealth a partir da atividade neste computador. Não constitui certificação oficial (INEM/ERC/Ordem); serve de evidência para portefólio de desenvolvimento profissional._"].join("\n");
}
