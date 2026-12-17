import { buildIndex, search, tokenize } from "../rag/bm25";
import { CasoRec, textoDoCaso } from "./casos";

export interface Semelhante { caso: CasoRec; score: number; rel: number; partilhados: string[] }

/** Casos mais semelhantes (BM25 sobre texto, hipótese e alternativas). `rel` = score / score do próprio caso (0–1). */
export function semelhantes(alvo: CasoRec, todos: CasoRec[], k = 5): Semelhante[] {
  const docs = todos.map((c, i) => ({ id: i, text: textoDoCaso(c) })); const ix = buildIndex(docs);
  const q = textoDoCaso(alvo); const hits = search(ix, q, todos.length + 1);
  const idAlvo = todos.findIndex((c) => c.id === alvo.id); const proprio = hits.find((h) => h.id === idAlvo)?.score ?? Math.max(1, hits[0]?.score ?? 1);
  const tq = new Set(tokenize(q));
  return hits.filter((h) => h.id !== idAlvo).slice(0, k).map((h) => {
    const c = todos[h.id]; const tc = new Set(tokenize(textoDoCaso(c)));
    return { caso: c, score: h.score, rel: Math.min(1, h.score / proprio), partilhados: [...tq].filter((t) => tc.has(t)).sort((a, b) => b.length - a.length).slice(0, 6) };
  });
}

export interface NotaLike { id: string; escopo: string; texto: string; tags: string[]; criado: number }
/** Notas pessoais mais relevantes para uma pergunta (BM25). */
export function notasRelevantes(pergunta: string, notas: NotaLike[], k = 3): NotaLike[] {
  if (!notas.length || !pergunta.trim()) return [];
  const ix = buildIndex(notas.map((n, i) => ({ id: i, text: n.texto, boost: n.tags.join(" ") })));
  return search(ix, pergunta, k).filter((h) => h.score > 0.5).map((h) => notas[h.id]);
}
export const memoriaBloco = (notas: NotaLike[]) => notas.length
  ? `\n\nNOTAS PESSOAIS DO UTILIZADOR (memória; NÃO são fontes: não as cites como evidência nem com [Fn]; usa-as só como contexto):\n${notas.map((n) => `- ${n.texto.slice(0, 400)}${n.tags.length ? ` (#${n.tags.join(" #")})` : ""}`).join("\n")}` : "";
