// Verificação de afirmações: compara cada frase com os excertos das fontes que cita (sem IA, por sobreposição de termos).
const STOP = new Set("para pelo pela pelos pelas como mais menos entre sobre quando onde deve devem pode podem está estão esta este isso isto essa esse também ainda muito pouco sendo foram será seja após antes durante através sempre nunca outro outra outros outras cada qual quais that with from this these those have which their there were been into than then they will would should could about other such only also more most some what when where your doente doentes".split(" "));
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const termos = (s: string) => new Set(norm(s).replace(/\[f\d+\]/g, " ").match(/[a-z0-9]{4,}|\d+(?:[.,]\d+)?/g)?.filter((w) => !STOP.has(w)) ?? []);
/** Raiz simples (6 primeiros caracteres) para tolerar plural/flexões e PT/EN próximos (ex.: «hiperkalemia» vs «hipercaliémia» não). */
const raiz = (w: string) => (/^\d/.test(w) ? w.replace(",", ".") : w.slice(0, 6));

export type Estado = "suportada" | "parcial" | "fraca" | "sem citação";
export interface Afirmacao { frase: string; cites: number[]; suporte: number | null; estado: Estado; comuns: string[] }

export function frases(texto: string): string[] {
  return texto.replace(/\r/g, "").split(/\n+/).flatMap((l) => l.replace(/^\s*(?:[-*•]|\d+\.)\s+/, "").replace(/\*\*|__|`/g, "").split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])/)).map((x) => x.trim()).filter((x) => x.length > 25 && !/^#+\s/.test(x) && !/^\|/.test(x));
}
export function verificar(texto: string, excertos: { n: number; texto: string }[]): Afirmacao[] {
  const ex = new Map(excertos.map((e) => [e.n, new Set([...termos(e.texto)].map(raiz))]));
  return frases(texto).map((frase) => {
    const cites = [...frase.matchAll(/\[F(\d+)\]/g)].map((m) => Number(m[1]));
    if (!cites.length) return { frase, cites, suporte: null, estado: "sem citação" as const, comuns: [] };
    const t = [...termos(frase)]; if (!t.length) return { frase, cites, suporte: null, estado: "sem citação" as const, comuns: [] };
    const alvo = new Set(cites.flatMap((n) => [...(ex.get(n) ?? [])]));
    const comuns = t.filter((w) => alvo.has(raiz(w)));
    const sup = comuns.length / t.length;
    return { frase, cites, suporte: Math.round(sup * 100) / 100, estado: sup >= 0.35 ? "suportada" : sup >= 0.15 ? "parcial" : "fraca", comuns };
  });
}
/** Selo de atualidade: anos desde a publicação (null se desconhecido). */
export const idadeFonte = (ano: number | null, agora = new Date().getFullYear()) => (ano ? agora - ano : null);
export const fonteAntiga = (ano: number | null, agora = new Date().getFullYear()) => { const i = idadeFonte(ano, agora); return i !== null && i > 5; };
