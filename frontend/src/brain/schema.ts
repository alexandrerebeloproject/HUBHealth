import { z } from "zod";

export const FINAL_PHRASE = "O que ainda pode estar escondido neste caso?";
export const HIDDEN_HEADING = "O que provavelmente passaria despercebido";

export const Tipo = z.enum(["FACTO", "INFERÊNCIA", "HIPÓTESE"]);
export type TipoT = z.infer<typeof Tipo>;

/** Aceita string simples ou objeto; normaliza para Item. */
export const Item = z.preprocess(
  (v) => (typeof v === "string" ? { texto: v } : v),
  z.object({
    texto: z.string().catch(""),
    tipo: Tipo.catch("INFERÊNCIA"),
    evidencia: z.string().optional().catch(undefined),
    fontes: z.array(z.coerce.number().int()).catch([]),
    rebaixado: z.boolean().optional(),
  })
);
export type ItemT = z.infer<typeof Item>;
const Items = z.array(Item).catch([]);
const Strs = z.array(z.string()).catch([]);

/** As 15 secções do Bloco B, por ordem. */
export const SECTIONS: { key: string; titulo: string }[] = [
  { key: "o_que_sabemos", titulo: "1. O que sabemos" },
  { key: "o_que_nao_sabemos", titulo: "2. O que não sabemos" },
  { key: "achados_relevantes", titulo: "3. Achados relevantes" },
  { key: "achados_aparentemente_irrelevantes", titulo: "4. Achados aparentemente irrelevantes mas potencialmente críticos" },
  { key: "relacoes_exames", titulo: "5. Relações entre exames" },
  { key: "relacoes_sinais", titulo: "6. Relações entre sinais clínicos" },
  { key: "relacoes_diagnosticos", titulo: "7. Relações entre diagnósticos" },
  { key: "relacoes_tratamentos", titulo: "8. Relações entre tratamentos" },
  { key: "hipoteses", titulo: "9. Hipóteses clínicas" },
  { key: "diagnosticos_diferenciais", titulo: "10. Diagnósticos diferenciais" },
  { key: "riscos_imediatos", titulo: "11. Riscos imediatos" },
  { key: "prioridades_clinicas", titulo: "12. Prioridades clínicas" },
  { key: "cuidados_enfermagem", titulo: "13. Cuidados de enfermagem prioritários" },
  { key: "evidencia_conclusoes", titulo: "14. Evidência que suporta cada conclusão" },
  { key: "perguntas_por_responder", titulo: "15. Perguntas por responder" },
];

const ENF_KEYS = ["diagnosticos", "prioridades", "riscos", "complicacoes", "intervencoes_independentes", "intervencoes_interdependentes", "monitorizacao", "indicadores", "educacao", "seguranca", "continuidade", "melhoria"] as const;
export const ENF_TITULOS: Record<(typeof ENF_KEYS)[number], string> = {
  diagnosticos: "Diagnósticos de enfermagem (CIPE/NANDA)", prioridades: "Prioridades", riscos: "Riscos", complicacoes: "Complicações previsíveis",
  intervencoes_independentes: "Intervenções independentes", intervencoes_interdependentes: "Intervenções interdependentes", monitorizacao: "Monitorização",
  indicadores: "Indicadores sensíveis aos cuidados de enfermagem", educacao: "Educação ao doente", seguranca: "Segurança clínica", continuidade: "Continuidade de cuidados", melhoria: "Oportunidades de melhoria da prática",
};

const sectionShape = Object.fromEntries(SECTIONS.map((s) => [s.key, Items]));
const enfShape = Object.fromEntries(ENF_KEYS.map((k) => [k, Strs]));

export const BlocoB = z.object({
  ...sectionShape,
  consultoria: z.object({
    hipotese_principal: Item.catch({ texto: "", tipo: "HIPÓTESE", fontes: [] }),
    alternativas: Items,
    apoia_contradiz: z.array(z.object({ hipotese: z.string().catch(""), apoia: Strs, contradiz: Strs })).catch([]),
    exames_em_falta: Strs,
    vieses: Strs,
  }).catch({ hipotese_principal: { texto: "", tipo: "HIPÓTESE", fontes: [] }, alternativas: [], apoia_contradiz: [], exames_em_falta: [], vieses: [] }),
  enfermagem: z.object(enfShape).catch(Object.fromEntries(ENF_KEYS.map((k) => [k, []])) as any),
  evidencia_para_este_doente: Items,
  perguntas_socraticas: Strs,
  oportunidades_investigacao: Strs,
  passaria_despercebido: Items,
  red_flags: Strs,
  debate: z.array(z.object({ papel: z.string().catch(""), intervencao: z.string().catch("") })).catch([]),
});
export type BlocoBT = z.infer<typeof BlocoB> & Record<string, any>;

/** Chaves obrigatórias que têm de ter conteúdo. */
export function missingKeys(b: BlocoBT): string[] {
  const miss = SECTIONS.map((s) => s.key).filter((k) => !(b[k] as ItemT[]).some((i) => i.texto.trim()));
  if (!b.passaria_despercebido.some((i) => i.texto.trim())) miss.push("passaria_despercebido");
  if (!b.perguntas_socraticas.length) miss.push("perguntas_socraticas");
  if (!b.consultoria.hipotese_principal.texto.trim()) miss.push("consultoria");
  return miss;
}

/** Extrai o primeiro objeto JSON de um texto (tolera ```json e texto à volta). */
export function parseJsonLoose(s: string): unknown | null {
  const m = s.match(/\{[\s\S]*\}/); if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}
