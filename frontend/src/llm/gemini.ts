import { LLMError, LLMProvider, Msg } from "./types";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

function toError(status: number, body: string): LLMError {
  if (status === 429) return new LLMError("Limite de pedidos do plano gratuito do Gemini atingido. Aguarde um minuto ou use o Ollama.", "rate");
  if (status === 400 && /API key/i.test(body)) return new LLMError("Chave API do Gemini inválida.", "key");
  if (status === 401 || status === 403) return new LLMError("Chave API do Gemini inválida ou sem permissão.", "key");
  return new LLMError(`Erro do Gemini (${status}).`, "other");
}

export async function listGeminiModels(key: string): Promise<string[]> {
  let r: Response;
  try { r = await fetch(`${BASE}/models?pageSize=200`, { headers: { "x-goog-api-key": key } }); }
  catch { throw new LLMError("Sem ligação ao Gemini. Verifique a internet.", "network"); }
  if (!r.ok) throw toError(r.status, await r.text());
  const j = await r.json();
  return (j.models ?? [])
    .filter((m: any) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
    .map((m: any) => String(m.name).replace(/^models\//, ""));
}

/** Extrai o texto de um evento SSE do Gemini (exportado para testes). */
export function parseGeminiChunk(json: string): string {
  try {
    const j = JSON.parse(json);
    return (j.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? "").join("");
  } catch { return ""; }
}

export function geminiProvider(key: string, model: string): LLMProvider {
  return {
    name: "gemini",
    async stream(system, history: Msg[], onToken, signal) {
      if (!key) throw new LLMError("Falta a chave API do Gemini (Definições).", "key");
      if (!model) throw new LLMError("Escolha um modelo Gemini em Definições.", "other");
      let r: Response;
      try {
        r = await fetch(`${BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
          method: "POST", signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: history.map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.content }] })),
          }),
        });
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        throw new LLMError("Sem ligação ao Gemini. Verifique a internet.", "network");
      }
      if (!r.ok) throw toError(r.status, await r.text());
      const reader = r.body!.getReader(); const dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split(/\r?\n/); buf = lines.pop() ?? "";
        for (const l of lines) if (l.startsWith("data:")) { const t = parseGeminiChunk(l.slice(5).trim()); if (t) onToken(t); }
      }
    },
  };
}
