export interface EcgCampos { fc: string; regular: string; ondaP: string; pr: string; qrs: string; qt: string; eixo: string; st: string }
export interface EcgExtraido { campos: EcgCampos; observacoes: string[]; ilegiveis: string[] }

export const ECG_VAZIO: EcgCampos = { fc: "", regular: "regular", ondaP: "presente", pr: "", qrs: "", qt: "", eixo: "normal", st: "normal" };

export const ECG_EXTRACT_SYSTEM = `És um assistente de leitura de ECG para um profissional de saúde. Analisa a(s) imagem(ns)/PDF anexada(s) e devolve APENAS um JSON com estas chaves:
{"fc": número bpm ou null, "regular": "regular"|"irregular"|null, "ondaP": "presente"|"ausente"|null, "pr_ms": número ou null, "qrs_ms": número ou null, "qt_ms": número ou null, "eixo": "normal"|"esquerdo"|"direito"|"extremo"|null, "st": "normal"|"supra"|"infra"|null, "observacoes": [frases curtas em português europeu sobre o que vês], "ilegiveis": [nomes dos campos que não consegues medir com segurança]}.
Regras: usa null sempre que não consigas medir com segurança (NUNCA inventes valores); se a imagem tiver escala (25 mm/s, 10 mm/mV), usa-a; indica incertezas em "observacoes"; não incluas dados identificáveis.`;

const numOrEmpty = (x: unknown) => { const n = Number(x); return x === null || x === undefined || x === "" || !Number.isFinite(n) || n <= 0 ? "" : String(Math.round(n)); };
const pick = (x: unknown, ok: string[], d: string) => (typeof x === "string" && ok.includes(x) ? x : d);

/** Interpreta a resposta do modelo de forma tolerante (JSON dentro de texto/``` ). */
export function parseEcgJson(text: string): EcgExtraido | null {
  const m = text.match(/\{[\s\S]*\}/); if (!m) return null;
  let o: any; try { o = JSON.parse(m[0]); } catch { return null; }
  if (!o || typeof o !== "object") return null;
  const arr = (x: unknown) => (Array.isArray(x) ? x.filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim()) : []);
  return {
    campos: { fc: numOrEmpty(o.fc), regular: pick(o.regular, ["regular", "irregular"], "regular"), ondaP: pick(o.ondaP, ["presente", "ausente"], "presente"), pr: numOrEmpty(o.pr_ms), qrs: numOrEmpty(o.qrs_ms), qt: numOrEmpty(o.qt_ms),
      eixo: pick(o.eixo, ["normal", "esquerdo", "direito", "extremo"], "normal"), st: pick(o.st, ["normal", "supra", "infra"], "normal") },
    observacoes: arr(o.observacoes), ilegiveis: arr(o.ilegiveis),
  };
}
