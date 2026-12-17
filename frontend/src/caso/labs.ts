export interface LabDef { id: string; nome: string; unidade: string; min: number; max: number }
/** Valores de referência de adulto (indicativos; usar sempre os do laboratório quando existirem). */
export const LABS: LabDef[] = [
  { id: "hb", nome: "Hemoglobina", unidade: "g/dL", min: 12, max: 17.5 }, { id: "leuc", nome: "Leucócitos", unidade: "×10³/µL", min: 4, max: 11 },
  { id: "plq", nome: "Plaquetas", unidade: "×10³/µL", min: 150, max: 400 }, { id: "na", nome: "Sódio", unidade: "mmol/L", min: 135, max: 145 },
  { id: "k", nome: "Potássio", unidade: "mmol/L", min: 3.5, max: 5.1 }, { id: "cl", nome: "Cloro", unidade: "mmol/L", min: 98, max: 107 },
  { id: "cr", nome: "Creatinina", unidade: "mg/dL", min: 0.6, max: 1.2 }, { id: "ureia", nome: "Ureia", unidade: "mg/dL", min: 15, max: 45 },
  { id: "pcr", nome: "PCR", unidade: "mg/L", min: 0, max: 5 }, { id: "tropi", nome: "Troponina (hs)", unidade: "ng/L", min: 0, max: 14 },
  { id: "bnp", nome: "NT-proBNP", unidade: "pg/mL", min: 0, max: 125 }, { id: "glic", nome: "Glicemia", unidade: "mg/dL", min: 70, max: 110 },
  { id: "bili", nome: "Bilirrubina total", unidade: "mg/dL", min: 0.2, max: 1.2 }, { id: "inr", nome: "INR", unidade: "", min: 0.8, max: 1.2 },
  { id: "lact", nome: "Lactato", unidade: "mmol/L", min: 0.5, max: 2 }, { id: "ddim", nome: "D-dímeros", unidade: "ng/mL", min: 0, max: 500 },
];

export type Flag = "baixo" | "normal" | "alto";
export const flagValue = (v: number, min: number, max: number): Flag => (v < min ? "baixo" : v > max ? "alto" : "normal");

/** Derivações determinísticas da gasometria/ionograma. */
export function derivados(g: { fio2?: number | null; pao2?: number | null; na?: number | null; cl?: number | null; hco3?: number | null; alb?: number | null }) {
  const out: string[] = [];
  const fio2 = g.fio2 != null ? (g.fio2 > 1 ? g.fio2 / 100 : g.fio2) : null;
  if (g.pao2 != null && fio2) out.push(`PaO₂/FiO₂ = ${Math.round(g.pao2 / fio2)} mmHg`);
  if (g.na != null && g.cl != null && g.hco3 != null) {
    const ag = g.na - g.cl - g.hco3; out.push(`Anion gap = ${ag.toFixed(1)} mmol/L${g.alb != null ? ` (corrigido p/ albumina: ${(ag + 2.5 * (4.4 - g.alb)).toFixed(1)})` : ""}`);
  }
  return out;
}
