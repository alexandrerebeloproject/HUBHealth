// Comparação de dois ECG (anterior vs atual) com regras fixas, sobre valores confirmados pelo utilizador.
import type { EcgCampos } from "../features/caso/ecgExtract";

export interface Mudanca { nivel: "alto" | "medio" | "info"; texto: string }
const n = (s: string) => { const v = parseFloat(String(s).replace(",", ".")); return isFinite(v) ? v : null; };
export const qtc = (qt: number | null, fc: number | null) => (qt && fc ? Math.round(qt / Math.sqrt(60 / fc)) : null); // Bazett

const EIXO: Record<string, string> = { normal: "normal", esquerdo: "desvio esquerdo", direito: "desvio direito", extremo: "extremo" };
export function compararEcg(a: EcgCampos, b: EcgCampos): Mudanca[] {
  const m: Mudanca[] = [];
  const fa = n(a.fc), fb = n(b.fc), pa = n(a.pr), pb = n(b.pr), qa = n(a.qrs), qb = n(b.qrs);
  const ca = qtc(n(a.qt), fa), cb = qtc(n(b.qt), fb);
  if (a.regular !== b.regular || a.ondaP !== b.ondaP) {
    const novaFa = b.regular === "irregular" && b.ondaP === "ausente" && !(a.regular === "irregular" && a.ondaP === "ausente");
    m.push({ nivel: novaFa ? "alto" : "medio", texto: novaFa ? "Ritmo novo irregular sem onda P: fibrilhação auricular de novo? Confirmar no traçado." : `Ritmo mudou: ${a.regular}/${a.ondaP === "presente" ? "P presente" : "P ausente"} → ${b.regular}/${b.ondaP === "presente" ? "P presente" : "P ausente"}.` });
  }
  if (fa !== null && fb !== null && Math.abs(fb - fa) >= 20) m.push({ nivel: fb < 50 || fb > 120 ? "alto" : "medio", texto: `FC ${fa} → ${fb} bpm.` });
  if (pa !== null && pb !== null && pb > 200 && pa <= 200) m.push({ nivel: "medio", texto: `PR passou a ${pb} ms (BAV 1.º grau de novo).` });
  if (qa !== null && qb !== null) {
    if (qb >= 120 && qa < 120) m.push({ nivel: "alto", texto: `QRS alargou para ${qb} ms (bloqueio de ramo de novo? Hipercaliémia? Toxicidade por bloqueadores de sódio?). Num contexto de dor torácica, BCRE novo é equivalente de STEMI.` });
    else if (qb - qa >= 20) m.push({ nivel: "medio", texto: `QRS aumentou ${qb - qa} ms (${qa} → ${qb}).` });
  }
  if (ca !== null && cb !== null) {
    if (cb >= 500) m.push({ nivel: "alto", texto: `QTc ${cb} ms (Bazett) ≥ 500: risco de torsade — rever fármacos e eletrólitos.` });
    if (cb - ca >= 60) m.push({ nivel: "alto", texto: `QTc aumentou ${cb - ca} ms (${ca} → ${cb}).` });
    else if (cb - ca >= 30) m.push({ nivel: "medio", texto: `QTc aumentou ${cb - ca} ms (${ca} → ${cb}).` });
  }
  if (a.st !== b.st && b.st !== "normal") m.push({ nivel: "alto", texto: b.st === "supra" ? "Supradesnivelamento de ST de novo: excluir enfarte agudo (Via Verde Coronária)." : "Infradesnivelamento de ST / T invertidas de novo: isquemia? Seriar troponina." });
  if (a.st !== b.st && b.st === "normal") m.push({ nivel: "info", texto: "Alteração de ST anterior resolveu." });
  if (a.eixo !== b.eixo) m.push({ nivel: "medio", texto: `Eixo mudou: ${EIXO[a.eixo] ?? a.eixo} → ${EIXO[b.eixo] ?? b.eixo} (hemibloqueio? sobrecarga direita / TEP?).` });
  if (!m.length) m.push({ nivel: "info", texto: "Sem diferenças relevantes nos parâmetros preenchidos." });
  return m;
}
export const resumoComparacao = (m: Mudanca[], ca: string, cb: string) => [`Comparação de ECG (${ca} vs ${cb}; valores confirmados pelo utilizador):`, ...m.map((x) => `- ${x.texto}`)].join("\n");
