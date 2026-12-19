import { Calc, err, num, opts, Result } from "./types";
const n = (id: string, label: string, unit?: string, extra: object = {}) => ({ id, label, type: "number" as const, unit, ...extra });
const sel = (id: string, label: string, ...o: [number | string, string][]) => ({ id, label, type: "select" as const, options: opts(...o) });
const pct = (x: number) => `${(Math.round(x * 1000) / 10).toString().replace(".", ",")}%`;
const p01 = (x: number | null) => (x === null ? null : x / 100);

/** NNT/NNH, redução de risco absoluto e relativo, a partir das taxas de eventos. */
export function nnt(v: Record<string, any>): Result {
  const cer = p01(num(v.cer)), eer = p01(num(v.eer));
  if (cer === null || eer === null || cer < 0 || cer > 1 || eer < 0 || eer > 1) return err("Indique as taxas de eventos (0–100%).");
  const arr = cer - eer; if (arr === 0) return { score: 0, nivel: "Sem diferença", interpretacao: "As duas taxas são iguais: NNT infinito." };
  const rrr = cer ? arr / cer : 0; const nn = Math.ceil(1 / Math.abs(arr) - 1e-9);
  return { score: nn, nivel: arr > 0 ? `NNT = ${nn}` : `NNH = ${nn}`, interpretacao: arr > 0 ? `É preciso tratar ${nn} doentes para evitar 1 evento.` : `Por cada ${nn} doentes tratados, ocorre 1 evento adicional (dano).`,
    detalhe: [`RAR ${pct(Math.abs(arr))}`, `RRR ${pct(Math.abs(rrr))}`, `RR ${cer ? (eer / cer).toFixed(2).replace(".", ",") : "—"}`], alerta: arr > 0 ? "baixo" : "moderado" };
}
/** Probabilidade pós-teste (teorema de Bayes / nomograma de Fagan). */
export function posTeste(v: Record<string, any>): Result {
  const pre = p01(num(v.pre)), se = p01(num(v.sens)), es = p01(num(v.esp));
  if (pre === null || se === null || es === null || pre <= 0 || pre >= 1 || se <= 0 || se > 1 || es <= 0 || es > 1) return err("Indique probabilidade pré-teste (1–99%), sensibilidade e especificidade.");
  const pos = v.res !== "neg"; const lrp = es === 1 ? Infinity : se / (1 - es), lrn = (1 - se) / es; const lr = pos ? lrp : lrn;
  const odds = (pre / (1 - pre)) * lr; const post = lr === Infinity ? 1 : odds / (1 + odds);
  return { score: Math.round(post * 1000) / 10, max: 100, nivel: `Pós-teste ${pct(post)}`, interpretacao: `Com um resultado ${pos ? "positivo" : "negativo"}, a probabilidade passa de ${pct(pre)} para ${pct(post)}.`,
    detalhe: [`LR+ ${lrp === Infinity ? "∞" : lrp.toFixed(2).replace(".", ",")}`, `LR− ${lrn.toFixed(2).replace(".", ",")}`, Math.abs(Math.log(lr)) > Math.log(10) ? "LR forte (>10 ou <0,1)" : Math.abs(Math.log(lr)) > Math.log(5) ? "LR moderada" : "LR fraca: muda pouco a probabilidade"] };
}
/** Valores preditivos a partir de sensibilidade, especificidade e prevalência. */
export function preditivos(v: Record<string, any>): Result {
  const se = p01(num(v.sens)), es = p01(num(v.esp)), pr = p01(num(v.prev));
  if (se === null || es === null || pr === null || pr <= 0 || pr >= 1) return err("Indique sensibilidade, especificidade e prevalência (1–99%).");
  const vpp = (se * pr) / (se * pr + (1 - es) * (1 - pr)), vpn = (es * (1 - pr)) / (es * (1 - pr) + (1 - se) * pr);
  return { score: Math.round(vpp * 1000) / 10, max: 100, nivel: `VPP ${pct(vpp)} · VPN ${pct(vpn)}`, interpretacao: "Os valores preditivos dependem da prevalência: o mesmo teste tem VPP baixo quando a doença é rara.", detalhe: [`Em 1000 pessoas: ${Math.round(1000 * se * pr)} VP, ${Math.round(1000 * (1 - es) * (1 - pr))} FP, ${Math.round(1000 * (1 - se) * pr)} FN, ${Math.round(1000 * es * (1 - pr))} VN`] };
}

export const ESTAT_CALCS: Calc[] = [
  { id: "nnt", nome: "NNT / NNH", descricao: "Número necessário tratar e reduções de risco a partir das taxas de eventos de um estudo", calcula: nnt, campos: [n("cer", "Eventos no grupo controlo", "%", { step: 0.1 }), n("eer", "Eventos no grupo intervenção", "%", { step: 0.1 })] as any },
  { id: "posteste", nome: "Probabilidade pós-teste", descricao: "Bayes / nomograma de Fagan: como um resultado muda a probabilidade de doença", calcula: posTeste, campos: [n("pre", "Probabilidade pré-teste", "%", { step: 0.1 }), n("sens", "Sensibilidade", "%", { step: 0.1 }), n("esp", "Especificidade", "%", { step: 0.1 }), sel("res", "Resultado do teste", ["pos", "Positivo"], ["neg", "Negativo"])] as any },
  { id: "vpp", nome: "Valores preditivos", descricao: "VPP e VPN segundo a prevalência", calcula: preditivos, campos: [n("sens", "Sensibilidade", "%", { step: 0.1 }), n("esp", "Especificidade", "%", { step: 0.1 }), n("prev", "Prevalência", "%", { step: 0.1 })] as any },
];
