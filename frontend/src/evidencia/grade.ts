// Leitura crítica: PICO, risco de viés (RoB 2 / ROBINS-I / AMSTAR 2 simplificados) e certeza GRADE.
export type Desenho = "RCT" | "observacional" | "revisão sistemática" | "outro";
export type Juizo = "" | "baixo" | "algumas" | "alto";
export interface Ficha {
  P: string; I: string; C: string; O: string; desenho: Desenho; n: string; seguimento: string; resultado: string;
  rob: Record<string, Juizo>; desce: Record<string, 0 | 1 | 2>; sobe: Record<string, 0 | 1 | 2>; notas: string; ia?: boolean;
}
export const DOMINIOS: Record<Desenho, { id: string; nome: string; ajuda: string }[]> = {
  RCT: [
    { id: "rand", nome: "Processo de aleatorização", ajuda: "Sequência aleatória e ocultação da alocação; grupos semelhantes na base?" },
    { id: "desvios", nome: "Desvios às intervenções", ajuda: "Ocultação de participantes/profissionais; análise por intenção de tratar?" },
    { id: "perdas", nome: "Dados de resultado em falta", ajuda: "Perdas de seguimento baixas e equilibradas?" },
    { id: "medicao", nome: "Medição do resultado", ajuda: "Avaliador cego? Medição igual nos grupos?" },
    { id: "selecao", nome: "Seleção do resultado reportado", ajuda: "Resultados conforme o protocolo/registo?" },
  ],
  observacional: [
    { id: "confund", nome: "Confundimento", ajuda: "Os principais confundidores foram medidos e ajustados?" },
    { id: "selecao", nome: "Seleção dos participantes", ajuda: "Entrada no estudo relacionada com a intervenção e o resultado?" },
    { id: "class", nome: "Classificação das intervenções", ajuda: "Exposição bem definida e medida?" },
    { id: "desvios", nome: "Desvios às intervenções", ajuda: "Co-intervenções equilibradas?" },
    { id: "perdas", nome: "Dados em falta", ajuda: "Perdas pequenas e semelhantes?" },
    { id: "medicao", nome: "Medição do resultado", ajuda: "Objetiva / avaliador cego?" },
    { id: "report", nome: "Seleção do resultado reportado", ajuda: "Múltiplas análises com reporte seletivo?" },
  ],
  "revisão sistemática": [
    { id: "protocolo", nome: "Protocolo registado a priori", ajuda: "PROSPERO ou equivalente, antes de começar?" },
    { id: "pesquisa", nome: "Pesquisa abrangente", ajuda: "≥ 2 bases, literatura cinzenta, sem restrição de língua injustificada?" },
    { id: "exclusoes", nome: "Lista de excluídos justificada", ajuda: "Estudos excluídos na fase de texto integral com motivo?" },
    { id: "rob", nome: "Risco de viés dos estudos avaliado", ajuda: "Ferramenta adequada (RoB 2, ROBINS-I)?" },
    { id: "meta", nome: "Métodos de meta-análise adequados", ajuda: "Modelo e heterogeneidade apropriados?" },
    { id: "robint", nome: "Viés considerado na interpretação", ajuda: "Conclusões tiveram em conta o risco de viés?" },
    { id: "pub", nome: "Viés de publicação avaliado", ajuda: "Funnel plot / testes quando aplicável?" },
  ],
  outro: [{ id: "geral", nome: "Avaliação global", ajuda: "Limitações principais do estudo." }],
};
export const DESCE = [
  { id: "vies", nome: "Risco de viés" }, { id: "inconsistencia", nome: "Inconsistência" }, { id: "indireta", nome: "Evidência indireta" },
  { id: "imprecisao", nome: "Imprecisão" }, { id: "publicacao", nome: "Viés de publicação" },
];
export const SOBE = [{ id: "efeito", nome: "Efeito grande" }, { id: "dose", nome: "Gradiente dose-resposta" }, { id: "confund", nome: "Confundimento plausível reduziria o efeito" }];
export const NIVEIS = ["muito baixa", "baixa", "moderada", "alta"] as const;
export type Certeza = (typeof NIVEIS)[number];

export const fichaVazia = (desenho: Desenho = "RCT"): Ficha => ({ P: "", I: "", C: "", O: "", desenho, n: "", seguimento: "", resultado: "", rob: {}, desce: {}, sobe: {}, notas: "" });

/** Juízo global (regra RoB 2: qualquer «alto» → alto; qualquer «algumas» → algumas; todos baixos → baixo). */
export function robGlobal(f: Ficha): Juizo {
  const v = DOMINIOS[f.desenho].map((d) => f.rob[d.id] ?? "");
  if (v.includes("alto")) return "alto";
  if (v.includes("algumas")) return "algumas";
  return v.length && v.every((x) => x === "baixo") ? "baixo" : "";
}
/** Certeza GRADE: RCT/revisão de RCT começam em alta, observacionais em baixa; desce 1–2 níveis por domínio; só observacionais sobem. */
export function certeza(f: Ficha): Certeza {
  let n = f.desenho === "observacional" || f.desenho === "outro" ? 1 : 3;
  n -= DESCE.reduce((a, d) => a + (f.desce[d.id] ?? 0), 0);
  if (f.desenho === "observacional") n += SOBE.reduce((a, d) => a + (f.sobe[d.id] ?? 0), 0);
  return NIVEIS[Math.max(0, Math.min(3, n))];
}
export const ROB_TXT: Record<Juizo, string> = { "": "por avaliar", baixo: "baixo", algumas: "algumas preocupações", alto: "alto" };

export function fichaMd(titulo: string, f: Ficha): string {
  const d = DOMINIOS[f.desenho];
  return [`## ${titulo}`, `**Desenho:** ${f.desenho}${f.n ? ` · n = ${f.n}` : ""}${f.seguimento ? ` · seguimento ${f.seguimento}` : ""}`,
    `- **P:** ${f.P || "—"}`, `- **I:** ${f.I || "—"}`, `- **C:** ${f.C || "—"}`, `- **O:** ${f.O || "—"}`, `**Resultado principal:** ${f.resultado || "—"}`,
    `### Risco de viés (${ROB_TXT[robGlobal(f)]})`, ...d.map((x) => `- ${x.nome}: ${ROB_TXT[f.rob[x.id] ?? ""]}`),
    `### Certeza da evidência (GRADE): ${certeza(f)}`,
    ...DESCE.filter((x) => f.desce[x.id]).map((x) => `- ↓ ${x.nome} (−${f.desce[x.id]})`), ...SOBE.filter((x) => f.sobe[x.id]).map((x) => `- ↑ ${x.nome} (+${f.sobe[x.id]})`),
    f.notas ? `### Notas\n${f.notas}` : "", f.ia ? "_Campos pré-preenchidos por IA a partir do resumo: confirmar no texto integral._" : ""].filter(Boolean).join("\n");
}

/** Converte a resposta JSON da IA (extração a partir do resumo) numa ficha, ignorando campos inválidos. */
export function fichaDeIA(o: any, base: Ficha): Ficha {
  if (!o || typeof o !== "object") return base;
  const s = (x: unknown) => (typeof x === "string" ? x.trim().slice(0, 600) : "");
  const des: Desenho = ["RCT", "observacional", "revisão sistemática", "outro"].includes(o.desenho) ? o.desenho : base.desenho;
  return { ...base, desenho: des, P: s(o.P) || base.P, I: s(o.I) || base.I, C: s(o.C) || base.C, O: s(o.O) || base.O, n: s(String(o.n ?? "")) || base.n, seguimento: s(o.seguimento) || base.seguimento, resultado: s(o.resultado) || base.resultado, ia: true };
}
