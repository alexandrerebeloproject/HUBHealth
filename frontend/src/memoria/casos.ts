import { Conversation, SourceRef } from "../lib/store";

export interface CasoRec { id: string; titulo: string; updated: number; profile: string; texto: string; hipotese: string; alternativas: string[]; oportunidades: string[]; despercebido: string[]; fontes: SourceRef[]; caso: any }

/** Converte conversas com análise de caso em registos de caso para memória, semelhança e grafo. */
export function casosDe(convs: Conversation[]): CasoRec[] {
  const out: CasoRec[] = [];
  for (const c of convs) {
    const m = c.messages.find((x) => x.caso); if (!m) continue; const b = m.caso.blocoB ?? {};
    out.push({ id: c.id, titulo: c.title, updated: c.updated, profile: c.profile, texto: c.messages[0]?.content ?? "",
      hipotese: b.consultoria?.hipotese_principal?.texto ?? "", alternativas: (b.consultoria?.alternativas ?? []).map((i: any) => i.texto).filter(Boolean),
      oportunidades: b.oportunidades_investigacao ?? [], despercebido: (b.passaria_despercebido ?? []).map((i: any) => i.texto).filter(Boolean),
      fontes: m.caso.sources ?? m.sources ?? [], caso: m.caso });
  }
  return out;
}
export const textoDoCaso = (c: CasoRec) => `${c.titulo}\n${c.texto}\n${c.hipotese}\n${c.alternativas.join(" ")}`;
