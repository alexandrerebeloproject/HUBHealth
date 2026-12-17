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

/** Converte uma mensagem em "parts" do Gemini (texto + anexos inline: imagens e PDF). */
export function geminiParts(m: Msg): any[] {
  const parts: any[] = [{ text: m.content }];
  for (const a of m.attachments ?? []) parts.push({ inlineData: { mimeType: a.mime, data: a.data } });
  return parts;
}

/** Interpreta um evento SSE completo: texto, erro a meio do stream e motivo de paragem. */
export function parseGeminiEvent(json: string): { text: string; error?: string; finish?: string } {
  try {
    const j = JSON.parse(json);
    if (j.error) return { text: "", error: j.error.message ?? "erro" };
    const c = j.candidates?.[0];
    const text = (c?.content?.parts ?? []).map((p: any) => p.text ?? "").join("");
    const finish = c?.finishReason && c.finishReason !== "STOP" ? c.finishReason : undefined;
    return { text, finish: j.promptFeedback?.blockReason ? "BLOCKED" : finish };
  } catch { return { text: "" }; }
}

export function geminiProvider(key: string, model: string): LLMProvider {
  return {
    name: "gemini",
    async stream(system, history: Msg[], onToken, signal, opts) {
      if (!key) throw new LLMError("Falta a chave API do Gemini (Definições).", "key");
      if (!model) throw new LLMError("Escolha um modelo Gemini em Definições.", "other");
      let r: Response;
      try {
        r = await fetch(`${BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
          method: "POST", signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            generationConfig: opts?.json ? { responseMimeType: "application/json" } : undefined,
            contents: history.map((m) => ({ role: m.role === "user" ? "user" : "model", parts: geminiParts(m) })),
          }),
        });
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        throw new LLMError("Sem ligação ao Gemini. Verifique a internet.", "network");
      }
      if (!r.ok) throw toError(r.status, await r.text());
      const reader = r.body!.getReader(); const dec = new TextDecoder(); let buf = "";
      let stop: string | undefined; let got = false;
      const handle = (l: string) => {
        if (!l.startsWith("data:")) return;
        const ev = parseGeminiEvent(l.slice(5).trim());
        if (ev.error) throw new LLMError(`O Gemini interrompeu a resposta: ${ev.error}`, "rate");
        if (ev.text) { got = true; onToken(ev.text); }
        if (ev.finish) stop = ev.finish;
      };
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split(/\r?\n/); buf = lines.pop() ?? "";
          lines.forEach(handle);
        }
        if (buf) handle(buf);
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        if (e instanceof LLMError) throw e;
        throw new LLMError("A ligação ao Gemini foi interrompida a meio da resposta.", "network");
      }
      if (!got && !stop) throw new LLMError("O Gemini não devolveu texto.", "other");
      return stop;
    },
  };
}
