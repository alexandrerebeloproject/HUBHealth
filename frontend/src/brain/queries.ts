import { Act, noAct } from "./activity";
import { callLLM } from "./llm";
import { Settings } from "../lib/store";

export interface Queries { pubmed: string; general: string; pt?: string }

/** Extrai o primeiro objeto JSON de um texto (o modelo pode rodeá-lo de markdown). */
export function parseQueriesJson(s: string): Queries | null {
  const m = s.match(/\{[\s\S]*\}/); if (!m) return null;
  try { const j = JSON.parse(m[0]); return j.pubmed && j.general ? { pubmed: String(j.pubmed), general: String(j.general), pt: j.pt ? String(j.pt) : undefined } : null; } catch { return null; }
}

/** Fallback sem LLM: o próprio texto, truncado. */
export const fallbackQueries = (text: string): Queries => ({ pubmed: text.slice(0, 200), general: text.slice(0, 200) });

const SYS = `Converte a pergunta/caso clínico numa pesquisa bibliográfica. Responde SÓ com JSON: {"pubmed": "<query PubMed em inglês com termos MeSH e operadores AND/OR, estrutura PICO>", "general": "<5-8 palavras-chave em inglês, sem operadores>", "pt": "<5-8 palavras-chave em português europeu, sem operadores>"}. Sem texto adicional.`;

const cache = new Map<string, Queries>();

export async function generateQueries(text: string, s: Settings, act: Act = noAct): Promise<Queries> {
  const hit = cache.get(text); if (hit) { act("ok", "Pesquisa bilingue reaproveitada (cache)."); return hit; }
  act("info", "A traduzir a pergunta e a gerar palavras-chave (PT/EN, PICO/MeSH)…");
  let out = "";
  try { out = (await callLLM(s, SYS, [{ role: "user", content: text.slice(0, 3000) }], { json: true, act, retries: 0 })).text; }
  catch { act("warn", "Não foi possível gerar a pesquisa com IA: uso o texto original."); return fallbackQueries(text); }
  const r = parseQueriesJson(out); if (!r) { act("warn", "Resposta da IA sem JSON válido: uso o texto original."); return fallbackQueries(text); }
  cache.set(text, r); act("ok", `Palavras-chave: ${r.general}${r.pt ? " | " + r.pt : ""}`); return r;
}

/** Pergunta original + palavras-chave em inglês e português, para pesquisar a biblioteca em qualquer das duas línguas. */
export function bilingualQuery(original: string, q: Queries): string {
  return [original, q.general, q.pt].filter(Boolean).join(" ");
}
