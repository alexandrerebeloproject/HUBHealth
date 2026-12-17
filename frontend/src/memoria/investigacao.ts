import { parseJsonLoose } from "../brain/schema";
import { CasoRec } from "./casos";

export interface PicoSug { titulo: string; pergunta: string; P: string; I: string; C: string; O: string; desenho: string; justificacao: string }
export interface InvestigacaoSug { picos: PicoSug[]; lacunas: string[]; desenhos: { desenho: string; porque: string; limitacoes: string }[]; palavrasChave: string }

export const INVESTIGACAO_SYSTEM = `És um mentor de investigação clínica (enfermagem e medicina) em português europeu. A partir do caso (fictício/desidentificado) e das fontes indicadas, propõe oportunidades de investigação realistas, sem inventar resultados nem referências. Responde SÓ com JSON:
{"picos":[{"titulo":"","pergunta":"pergunta PICO completa","P":"população","I":"intervenção/exposição","C":"comparação","O":"outcomes (primário e secundários)","desenho":"desenho adequado (ex.: coorte retrospetiva, ECR, estudo quase-experimental, série de casos, revisão de âmbito)","justificacao":"porque é relevante para este caso"}],
"lacunas":["lacuna provável na literatura (como hipótese a verificar, não como facto)"],
"desenhos":[{"desenho":"","porque":"","limitacoes":"vieses/limitações e viabilidade"}],
"palavras_chave":"termos de pesquisa em inglês (PubMed), separados por AND/OR"}
Regras: 2 a 4 PICOs; indica sempre que as lacunas têm de ser verificadas numa pesquisa de literatura; considera aspetos éticos (aprovação, consentimento) e viabilidade num serviço real.`;

export const investigacaoUser = (c: CasoRec, extra = "") => `CASO:\n${c.texto.slice(0, 3500)}\n\nHIPÓTESE PRINCIPAL: ${c.hipotese || "(n/d)"}\nSUGESTÕES JÁ GERADAS NA ANÁLISE: ${c.oportunidades.join("; ") || "(nenhuma)"}\nFONTES USADAS: ${c.fontes.slice(0, 8).map((f) => f.title).join(" | ") || "(nenhuma)"}${extra ? `\n\nFOCO PEDIDO PELO UTILIZADOR: ${extra}` : ""}`;

const S = (x: unknown) => (typeof x === "string" ? x.trim() : "");
const arr = (x: unknown) => (Array.isArray(x) ? x : []);
export function parseInvestigacao(text: string): InvestigacaoSug | null {
  const o: any = parseJsonLoose(text); if (!o || typeof o !== "object") return null;
  const picos: PicoSug[] = arr(o.picos).map((p: any) => ({ titulo: S(p?.titulo), pergunta: S(p?.pergunta), P: S(p?.P), I: S(p?.I), C: S(p?.C), O: S(p?.O), desenho: S(p?.desenho), justificacao: S(p?.justificacao) })).filter((p) => p.pergunta || p.P);
  const desenhos = arr(o.desenhos).map((d: any) => ({ desenho: S(d?.desenho), porque: S(d?.porque), limitacoes: S(d?.limitacoes) })).filter((d) => d.desenho);
  const lacunas = arr(o.lacunas).map(S).filter(Boolean);
  if (!picos.length && !desenhos.length && !lacunas.length) return null;
  return { picos, lacunas, desenhos, palavrasChave: S(o.palavras_chave) };
}
/** Pergunta PICO textual a partir dos campos. */
export const picoTexto = (p: { P: string; I: string; C: string; O: string }) => `Em ${p.P || "…"}, a ${p.I || "…"} comparada com ${p.C || "…"} resulta em ${p.O || "…"}?`;
