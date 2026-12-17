import { LABS, derivados, flagValue } from "./labs";

export interface CasoForm {
  idade: string; sexo: string; motivo: string; historia: string; antecedentes: string; medicacao: string; alergias: string;
  vitais: { tas: string; tad: string; fc: string; fr: string; spo2: string; temp: string; gcs: string; glicemia: string };
  labs: Record<string, string>; labsExtra: string;
  gaso: { ph: string; pco2: string; po2: string; hco3: string; lactato: string; be: string; fio2: string };
  leituras: { nome: string; texto: string; confirmada: boolean }[];
  calculos: string[];
}
export const emptyForm = (): CasoForm => ({
  idade: "", sexo: "", motivo: "", historia: "", antecedentes: "", medicacao: "", alergias: "",
  vitais: { tas: "", tad: "", fc: "", fr: "", spo2: "", temp: "", gcs: "", glicemia: "" }, labs: {}, labsExtra: "",
  gaso: { ph: "", pco2: "", po2: "", hco3: "", lactato: "", be: "", fio2: "" }, leituras: [], calculos: [],
});

const n = (s: string) => (s.trim() === "" || Number.isNaN(Number(s.replace(",", "."))) ? null : Number(s.replace(",", ".")));
const line = (k: string, v: string) => (v.trim() ? `${k}: ${v.trim()}` : "");

/** Serializa o formulário em texto estruturado (determinístico) para o orquestrador. Só inclui leituras de imagem CONFIRMADAS. */
export function buildCaseText(f: CasoForm): string {
  const sec: string[] = [];
  const id = [f.idade && `${f.idade} anos`, f.sexo].filter(Boolean).join(", ");
  sec.push(["CASO CLÍNICO", id && `Doente: ${id}`, line("Motivo / queixa", f.motivo), line("História da doença atual", f.historia), line("Antecedentes", f.antecedentes), line("Medicação habitual", f.medicacao), line("Alergias", f.alergias)].filter(Boolean).join("\n"));
  const v = f.vitais; const vit = [v.tas && v.tad ? `TA ${v.tas}/${v.tad} mmHg` : v.tas && `TAS ${v.tas} mmHg`, v.fc && `FC ${v.fc} bpm`, v.fr && `FR ${v.fr} cpm`, v.spo2 && `SpO₂ ${v.spo2}%`, v.temp && `Tº ${v.temp} °C`, v.gcs && `Glasgow ${v.gcs}`, v.glicemia && `Glicemia ${v.glicemia} mg/dL`].filter(Boolean);
  if (vit.length) sec.push("SINAIS VITAIS\n" + vit.join("; "));
  const labs = LABS.filter((l) => n(f.labs[l.id] ?? "") !== null).map((l) => {
    const val = n(f.labs[l.id])!; const fl = flagValue(val, l.min, l.max);
    return `${l.nome}: ${val} ${l.unidade}${fl !== "normal" ? ` [${fl.toUpperCase()}; ref. ${l.min}–${l.max}]` : ""}`;
  });
  if (f.labsExtra.trim()) labs.push(f.labsExtra.trim());
  if (labs.length) sec.push("ANALÍTICAS\n" + labs.join("\n"));
  const g = f.gaso; const gl = [g.ph && `pH ${g.ph}`, g.pco2 && `pCO₂ ${g.pco2}`, g.po2 && `pO₂ ${g.po2}`, g.hco3 && `HCO₃⁻ ${g.hco3}`, g.be && `BE ${g.be}`, g.lactato && `lactato ${g.lactato}`, g.fio2 && `FiO₂ ${g.fio2}`].filter(Boolean);
  const der = derivados({ fio2: n(g.fio2), pao2: n(g.po2), na: n(f.labs.na ?? ""), cl: n(f.labs.cl ?? ""), hco3: n(g.hco3) });
  if (gl.length || der.length) sec.push("GASOMETRIA\n" + [gl.join("; "), ...der.map((d) => d + " (calculado)")].filter(Boolean).join("\n"));
  const ok = f.leituras.filter((l) => l.confirmada && l.texto.trim());
  if (ok.length) sec.push("EXAMES (leitura assistida por IA, CONFIRMADA pelo utilizador)\n" + ok.map((l) => `- ${l.nome}: ${l.texto.trim()}`).join("\n"));
  if (f.calculos.length) sec.push("SCORES CALCULADOS (determinísticos)\n" + f.calculos.join("\n"));
  return sec.join("\n\n");
}

export const formVazio = (f: CasoForm) => buildCaseText(f).replace(/CASO CLÍNICO/, "").trim() === "";
