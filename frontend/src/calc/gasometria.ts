import { Calc, err, num, opts, Result } from "./types";
const n = (id: string, label: string, unit?: string, extra: object = {}) => ({ id, label, type: "number" as const, unit, ...extra });

const r1 = (x: number) => Math.round(x * 10) / 10;

/** Interpretação de gasometria arterial passo a passo (regras clássicas; não substitui o contexto clínico). */
export function gasometria(v: Record<string, any>): Result {
  const ph = num(v.ph), pco2 = num(v.pco2), hco3 = num(v.hco3), na = num(v.na), cl = num(v.cl), alb = num(v.alb);
  if (ph === null || pco2 === null || hco3 === null) return err("Indique pH, pCO₂ e HCO₃⁻.");
  if (ph < 6.8 || ph > 7.8 || pco2 < 10 || pco2 > 150 || hco3 < 2 || hco3 > 60) return err("Valores fora do intervalo plausível: confirme as unidades (pCO₂ em mmHg).");
  const d: string[] = []; const passos: string[] = [];
  // Coerência (Henderson-Hasselbalch)
  const phCalc = 6.1 + Math.log10(hco3 / (0.03 * pco2));
  if (Math.abs(phCalc - ph) > 0.05) d.push(`Atenção: valores pouco coerentes (pH calculado ${phCalc.toFixed(2)}): confirme a amostra.`);
  const estado = ph < 7.35 ? "acidemia" : ph > 7.45 ? "alcalemia" : "pH normal";
  passos.push(`1) ${estado === "pH normal" ? "pH normal (7,35–7,45)" : estado[0].toUpperCase() + estado.slice(1)} (pH ${ph.toFixed(2)}).`);
  let primario = ""; let alerta: Result["alerta"] = "baixo";
  if (estado === "acidemia") primario = hco3 < 22 && pco2 > 45 ? "Acidose mista (metabólica + respiratória)" : hco3 < 22 ? "Acidose metabólica" : pco2 > 45 ? "Acidose respiratória" : "Acidemia sem causa evidente nos valores";
  else if (estado === "alcalemia") primario = hco3 > 26 && pco2 < 35 ? "Alcalose mista (metabólica + respiratória)" : hco3 > 26 ? "Alcalose metabólica" : pco2 < 35 ? "Alcalose respiratória" : "Alcalemia sem causa evidente nos valores";
  else primario = (pco2 > 45 && hco3 > 26) || (pco2 < 35 && hco3 < 22) ? "pH normal com pCO₂ e HCO₃⁻ alterados: distúrbio misto compensado ou crónico" : pco2 >= 35 && pco2 <= 45 && hco3 >= 22 && hco3 <= 26 ? "Sem distúrbio ácido-base aparente" : "pH normal com alteração isolada: possível distúrbio misto";
  passos.push(`2) Distúrbio primário provável: ${primario}.`);
  // Compensação
  if (primario.startsWith("Acidose metabólica")) {
    const esp = 1.5 * hco3 + 8; passos.push(`3) Compensação (Winter): pCO₂ esperada ${r1(esp - 2)}–${r1(esp + 2)} mmHg.`);
    if (pco2 > esp + 2) d.push("Acidose respiratória associada (pCO₂ acima do esperado)."); else if (pco2 < esp - 2) d.push("Alcalose respiratória associada (pCO₂ abaixo do esperado)."); else d.push("Compensação respiratória adequada.");
  } else if (primario.startsWith("Alcalose metabólica")) {
    const esp = 0.7 * (hco3 - 24) + 40; passos.push(`3) Compensação: pCO₂ esperada ≈ ${r1(esp - 5)}–${r1(esp + 5)} mmHg.`);
    if (pco2 > esp + 5) d.push("Acidose respiratória associada."); else if (pco2 < esp - 5) d.push("Alcalose respiratória associada."); else d.push("Compensação respiratória adequada.");
  } else if (primario.startsWith("Acidose respiratória")) {
    const ag = 24 + (pco2 - 40) / 10, cr = 24 + 3.5 * (pco2 - 40) / 10;
    passos.push(`3) HCO₃⁻ esperado: aguda ≈ ${r1(ag)}, crónica ≈ ${r1(cr)} mmHg.`);
    d.push(hco3 < ag - 2 ? "HCO₃⁻ abaixo do esperado: acidose metabólica associada." : hco3 > cr + 2 ? "HCO₃⁻ acima do esperado: alcalose metabólica associada." : Math.abs(hco3 - ag) <= Math.abs(hco3 - cr) ? "Padrão de acidose respiratória aguda." : "Padrão de acidose respiratória crónica (compensada pelo rim).");
  } else if (primario.startsWith("Alcalose respiratória")) {
    const ag = 24 - 2 * (40 - pco2) / 10, cr = 24 - 5 * (40 - pco2) / 10;
    passos.push(`3) HCO₃⁻ esperado: aguda ≈ ${r1(ag)}, crónica ≈ ${r1(cr)}.`);
    d.push(hco3 > ag + 2 ? "HCO₃⁻ acima do esperado: alcalose metabólica associada." : hco3 < cr - 2 ? "HCO₃⁻ abaixo do esperado: acidose metabólica associada." : Math.abs(hco3 - ag) <= Math.abs(hco3 - cr) ? "Padrão de alcalose respiratória aguda." : "Padrão de alcalose respiratória crónica.");
  }
  // Anion gap
  let agc: number | null = null;
  if (na !== null && cl !== null) {
    const ag = na - (cl + hco3); agc = alb !== null ? ag + 2.5 * (4 - alb) : ag;
    passos.push(`4) Anion gap ${r1(ag)}${alb !== null ? ` (corrigido para albumina ${r1(agc)})` : ""} mmol/L (normal ≈ 8–12).`);
    if (agc > 12) {
      const delta = (agc - 12) / Math.max(0.1, 24 - hco3);
      d.push(`AG elevado: considerar acidose láctica, cetoacidose, insuficiência renal, tóxicos (metanol, etilenoglicol, salicilatos).`);
      if (hco3 < 24) passos.push(`5) Razão delta ${delta.toFixed(1)}: ${delta < 0.4 ? "acidose hiperclorémica (AG normal) predominante" : delta < 0.8 ? "acidose de AG elevado + AG normal" : delta <= 2 ? "acidose de AG elevado isolada" : "acidose de AG elevado + alcalose metabólica (ou acidose respiratória crónica)"}.`);
      else d.push("AG elevado com HCO₃⁻ normal/alto: pode haver alcalose metabólica a mascarar uma acidose de AG elevado.");
    } else if (primario.startsWith("Acidose metabólica")) d.push("AG normal (hiperclorémica): perdas GI de bicarbonato (diarreia), acidose tubular renal, soros com muito cloreto.");
  } else passos.push("4) Para o anion gap indique Na⁺ e Cl⁻ (e albumina, se baixa).");
  if (ph < 7.2 || ph > 7.6) alerta = "alto"; else if (estado !== "pH normal") alerta = "moderado";
  return { score: Math.round((agc ?? ph) * 100) / 100, nivel: primario, interpretacao: d.join(" "), detalhe: passos, alerta };
}

export const GASO_CALCS: Calc[] = [
  { id: "gaso", nome: "Gasometria", descricao: "Interpretação passo a passo: distúrbio primário, compensação, anion gap e razão delta (o valor mostrado é o AG corrigido, ou o pH se faltar Na/Cl)", calcula: gasometria, campos: [
    n("ph", "pH", "", { step: 0.01 }), n("pco2", "pCO₂", "mmHg"), n("hco3", "HCO₃⁻", "mmol/L", { step: 0.1 }), n("na", "Na⁺ (opcional)", "mmol/L"), n("cl", "Cl⁻ (opcional)", "mmol/L"), n("alb", "Albumina (opcional)", "g/dL", { step: 0.1 })] as any },
];
void opts;
