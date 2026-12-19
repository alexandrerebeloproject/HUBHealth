// Notas estruturadas (SOAP, SBAR, ISBAR, DAR) a partir de texto livre. Desidentifica antes de enviar à IA.
export type Formato = "SOAP" | "SBAR" | "ISBAR" | "DAR";
export const SECOES: Record<Formato, { k: string; t: string; ajuda: string }[]> = {
  SOAP: [{ k: "S", t: "S — Subjetivo", ajuda: "queixas, história referida" }, { k: "O", t: "O — Objetivo", ajuda: "sinais vitais, exame, análises" }, { k: "A", t: "A — Avaliação", ajuda: "problemas / diagnósticos" }, { k: "P", t: "P — Plano", ajuda: "intervenções, vigilância, reavaliação" }],
  SBAR: [{ k: "S", t: "S — Situação", ajuda: "o que se passa agora" }, { k: "B", t: "B — Background (antecedentes)", ajuda: "contexto relevante" }, { k: "A", t: "A — Avaliação", ajuda: "o que penso que é" }, { k: "R", t: "R — Recomendação", ajuda: "o que peço / proponho" }],
  ISBAR: [{ k: "I", t: "I — Identificação", ajuda: "quem fala, de onde, sobre quem (sem dados identificativos aqui)" }, { k: "S", t: "S — Situação", ajuda: "motivo da comunicação" }, { k: "B", t: "B — Antecedentes", ajuda: "história, terapêutica, alergias" }, { k: "A", t: "A — Avaliação", ajuda: "estado atual, sinais vitais" }, { k: "R", t: "R — Recomendações", ajuda: "o que é preciso fazer e quando" }],
  DAR: [{ k: "D", t: "D — Dados", ajuda: "observações subjetivas e objetivas" }, { k: "A", t: "A — Ação", ajuda: "intervenções de enfermagem realizadas" }, { k: "R", t: "R — Resposta", ajuda: "resposta do doente às intervenções" }],
};
export const notaVazia = (f: Formato) => Object.fromEntries(SECOES[f].map((s) => [s.k, ""])) as Record<string, string>;
export const notaMd = (f: Formato, n: Record<string, string>) => [`**Nota ${f}**`, ...SECOES[f].map((s) => `**${s.t}:** ${n[s.k]?.trim() || "—"}`)].join("\n\n");
export function promptNota(f: Formato): string {
  return `Organiza as notas clínicas do utilizador no formato ${f}, em português europeu, de forma concisa e profissional (estilo de registo clínico).
Devolve APENAS JSON com as chaves ${SECOES[f].map((s) => `"${s.k}"`).join(", ")} (${SECOES[f].map((s) => `${s.k} = ${s.ajuda}`).join("; ")}).
Regras: usa só a informação fornecida; não inventes valores, diagnósticos nem planos; se faltar informação para uma secção escreve "não referido". Mantém números e unidades. Não incluas nomes, números de processo ou datas de nascimento.`;
}
export function notaDeJson(f: Formato, o: unknown): Record<string, string> {
  const n = notaVazia(f); if (!o || typeof o !== "object") return n;
  for (const s of SECOES[f]) { const v = (o as any)[s.k]; n[s.k] = typeof v === "string" ? v.trim() : Array.isArray(v) ? v.join("; ") : ""; }
  return n;
}
