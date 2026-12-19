// Pedidos à IA da secção Evidência (Gemini/Ollama, conforme as Definições). Só envia texto de artigos/guidelines.
import { callLLM } from "../brain/llm";
import { parseJsonLoose } from "../brain/schema";
import { loadSettings } from "../lib/store";
import { buildIndex, search } from "../rag/bm25";
import { allChunks, allDocs, DocRec } from "../rag/db";
import { Ficha, fichaDeIA } from "./grade";

export const FICHA_SYSTEM = `És um especialista em prática baseada na evidência. A partir do título e resumo de um artigo, extrai a ficha de leitura crítica em JSON, em português europeu:
{"desenho":"RCT"|"observacional"|"revisão sistemática"|"outro","P":"população","I":"intervenção/exposição","C":"comparador","O":"resultado(s) principal(is)","n":"número de participantes","seguimento":"duração","resultado":"resultado principal com efeito e IC 95% se existir"}
Usa só o que está no texto; se não constar escreve "não referido". Devolve apenas o JSON.`;

export async function extrairFicha(titulo: string, resumo: string, base: Ficha, signal?: AbortSignal): Promise<Ficha> {
  const r = await callLLM(loadSettings(), FICHA_SYSTEM, [{ role: "user", content: `Título: ${titulo}\n\nResumo: ${resumo || "(sem resumo)"}` }], { json: true, signal });
  const o = parseJsonLoose(r.text); if (!o) throw new Error("A IA não devolveu uma ficha válida. Tente de novo.");
  return fichaDeIA(o, base);
}

export interface Excerto { rotulo: string; doc: DocRec; page: number | null; texto: string }
/** Melhores excertos de cada documento escolhido para um tema (BM25 dentro de cada documento). */
export async function excertosPorDoc(docIds: number[], tema: string, k = 4): Promise<Excerto[]> {
  const [docs, chunks] = await Promise.all([allDocs(), allChunks()]);
  const out: Excerto[] = [];
  docIds.forEach((id, gi) => {
    const doc = docs.find((d) => d.id === id); if (!doc) return;
    const cs = chunks.filter((c) => c.docId === id); if (!cs.length) return;
    const ix = buildIndex(cs.map((c) => ({ id: c.id!, text: c.text })));
    const melhores = search(ix, tema, k).map((h) => cs.find((c) => c.id === h.id)!).filter(Boolean);
    (melhores.length ? melhores : cs.slice(0, 2)).forEach((c) => out.push({ rotulo: `G${gi + 1}`, doc, page: c.page, texto: c.text.slice(0, 1500) }));
  });
  return out;
}
export const GUIDE_SYSTEM = `Compara recomendações de guidelines/protocolos sobre um tema, usando APENAS os excertos fornecidos. Responde em português europeu, em Markdown:
1. Uma tabela: | Aspeto | G1 | G2 | (G3…) | Concordância | — com valores concretos (doses, limiares, prazos) e citação no formato [G1 p.12].
2. "### Divergências relevantes para a prática" (lista curta).
3. "### O que os excertos não cobrem" (para não inventar).
Se um documento não aborda um aspeto, escreve "não refere". Nunca inventes recomendações.`;
export async function compararGuidelines(tema: string, ex: Excerto[], onToken?: (t: string) => void, signal?: AbortSignal): Promise<string> {
  const docs = [...new Map(ex.map((e) => [e.rotulo, e.doc])).entries()].map(([r, d]) => `${r} = ${d.title}${d.year ? ` (${d.year})` : ""}`).join("\n");
  const corpo = ex.map((e) => `[${e.rotulo}${e.page ? ` p.${e.page}` : ""}] ${e.texto}`).join("\n\n");
  const r = await callLLM(loadSettings(), GUIDE_SYSTEM, [{ role: "user", content: `Tema: ${tema}\n\nDocumentos:\n${docs}\n\nExcertos:\n${corpo}` }], { onToken, signal });
  return r.text;
}
