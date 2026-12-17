import { BlocoBT, ItemT, SECTIONS } from "./schema";

export interface Verification { rebaixados: number; fontesRemovidas: number; citacoesNarrativaInvalidas: number; seccoesVazias: string[] }

const GENERAL = /conhecimento geral|sem suporte/i;

/** Percorre todos os Itens do Bloco B (secções e blocos aninhados). */
export function forEachItem(b: BlocoBT, fn: (i: ItemT) => void) {
  for (const s of SECTIONS) (b[s.key] as ItemT[]).forEach(fn);
  [b.evidencia_para_este_doente, b.passaria_despercebido, b.consultoria.alternativas, [b.consultoria.hipotese_principal]].forEach((l) => l.forEach(fn));
}

/** Verificador determinístico: remove [Fn] inexistentes e rebaixa FACTO sem suporte para INFERÊNCIA. */
export function verifyBlocoB(b: BlocoBT, nSources: number): Verification {
  const v: Verification = { rebaixados: 0, fontesRemovidas: 0, citacoesNarrativaInvalidas: 0, seccoesVazias: [] };
  forEachItem(b, (i) => {
    const ok = i.fontes.filter((n) => n >= 1 && n <= nSources);
    v.fontesRemovidas += i.fontes.length - ok.length; i.fontes = [...new Set(ok)];
    if (i.tipo === "FACTO" && i.fontes.length === 0 && !GENERAL.test(i.texto + " " + (i.evidencia ?? ""))) { i.tipo = "INFERÊNCIA"; i.rebaixado = true; v.rebaixados++; }
  });
  v.seccoesVazias = SECTIONS.filter((s) => !(b[s.key] as ItemT[]).some((i) => i.texto.trim())).map((s) => s.titulo);
  return v;
}

/** Marca como [F?] as citações da narrativa que não existem. */
export function sanitizeNarrative(text: string, nSources: number): { text: string; invalid: number } {
  let invalid = 0;
  const out = text.replace(/\[F(\d+)\]/g, (m, d) => { const n = Number(d); if (n >= 1 && n <= nSources) return m; invalid++; return "[F?]"; });
  return { text: out, invalid };
}
