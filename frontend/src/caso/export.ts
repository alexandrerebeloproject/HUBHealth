import type { CaseResult } from "../brain/orchestrator";
import { ENF_TITULOS, ItemT, SECTIONS } from "../brain/schema";

const items = (l: ItemT[]) => l.filter((i) => i.texto.trim()).map((i) => `- **${i.tipo}${i.rebaixado ? " (rebaixado)" : ""}** ${i.texto}${i.fontes.map((n) => ` [F${n}]`).join("")}${i.evidencia ? ` _(evidência: ${i.evidencia})_` : ""}`).join("\n") || "_(sem conteúdo)_";

/** Exporta o caso completo para Markdown (referências, narrativa, 15 secções). */
export function caseToMarkdown(texto: string, r: CaseResult, quando = new Date()): string {
  const b = r.blocoB; const L: string[] = [];
  L.push(`# Caso clínico — análise multidisciplinar`, `_${quando.toLocaleString("pt-PT")} · apoio ao raciocínio clínico; não substitui julgamento profissional nem protocolos da instituição._`, "");
  L.push("## Caso", "```", texto, "```", "", "## Bloco A — Reunião clínica", r.narrative, "", "## Bloco B — Painel estruturado");
  SECTIONS.forEach((s) => L.push(`### ${s.titulo}`, items(b[s.key] as ItemT[]), ""));
  L.push("### Consultoria", `**Hipótese principal**\n${items([b.consultoria.hipotese_principal])}`, `**Alternativas**\n${items(b.consultoria.alternativas)}`);
  if (b.consultoria.exames_em_falta.length) L.push(`**Exames em falta:** ${b.consultoria.exames_em_falta.join("; ")}`);
  if (b.consultoria.vieses.length) L.push(`**Riscos de erro diagnóstico:** ${b.consultoria.vieses.join("; ")}`);
  L.push("", "### Enfermagem avançada");
  for (const [k, t] of Object.entries(ENF_TITULOS)) if (b.enfermagem[k]?.length) L.push(`**${t}**`, ...b.enfermagem[k].map((x: string) => `- ${x}`));
  L.push("", "### O que esta evidência significa para ESTE doente", items(b.evidencia_para_este_doente), "", "### O que provavelmente passaria despercebido", items(b.passaria_despercebido));
  L.push("", "### Perguntas socráticas", ...b.perguntas_socraticas.map((q) => `- ${q}`));
  if (b.oportunidades_investigacao.length) L.push("", "### Oportunidades de investigação", ...b.oportunidades_investigacao.map((q) => `- ${q}`));
  L.push("", "## Fontes", ...(r.sources.length ? r.sources.map((s) => `- [F${s.n}] ${s.title}${s.year ? ` (${s.year})` : ""}${s.page ? `, p.${s.page}` : ""}${s.doi ? ` — DOI ${s.doi}` : ""}${s.url ? ` — ${s.url}` : ""}${s.path ? ` — ficheiro: ${s.path}` : ""}`) : ["_Nenhuma fonte recuperada._"]));
  const v = r.verification; L.push("", `_Verificação: ${v.rebaixados} rebaixadas, ${v.fontesRemovidas} citações removidas, ${v.citacoesNarrativaInvalidas} inválidas na narrativa._`);
  return L.join("\n");
}
