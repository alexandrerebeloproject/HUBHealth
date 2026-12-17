import { pickProvider } from "../llm/router";
import { Settings } from "../lib/store";

export interface Queries { pubmed: string; general: string }

/** Extrai o primeiro objeto JSON de um texto (o modelo pode rodeá-lo de markdown). */
export function parseQueriesJson(s: string): Queries | null {
  const m = s.match(/\{[\s\S]*\}/); if (!m) return null;
  try { const j = JSON.parse(m[0]); return j.pubmed && j.general ? { pubmed: String(j.pubmed), general: String(j.general) } : null; } catch { return null; }
}

/** Fallback sem LLM: o próprio texto, truncado. */
export const fallbackQueries = (text: string): Queries => ({ pubmed: text.slice(0, 200), general: text.slice(0, 200) });

const SYS = `Converte a pergunta/caso clínico numa pesquisa bibliográfica. Responde SÓ com JSON: {"pubmed": "<query PubMed em inglês com termos MeSH e operadores AND/OR, estrutura PICO>", "general": "<5-8 palavras-chave em inglês, sem operadores>"}. Sem texto adicional.`;

export async function generateQueries(text: string, s: Settings): Promise<Queries> {
  const { primary } = pickProvider(s); let out = "";
  try { await primary.stream(SYS, [{ role: "user", content: text.slice(0, 3000) }], (t) => (out += t)); } catch { return fallbackQueries(text); }
  return parseQueriesJson(out) ?? fallbackQueries(text);
}
