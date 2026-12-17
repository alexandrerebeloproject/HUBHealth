import { LLMError, LLMProvider, Msg } from "./types";

/** Extrai o texto de uma linha NDJSON do Ollama (exportado para testes). */
export function parseOllamaLine(line: string): string {
  try { return JSON.parse(line).message?.content ?? ""; } catch { return ""; }
}

/** Mensagens para o Ollama: imagens em base64; PDF não é suportado. */
export function ollamaMessages(system: string, history: Msg[]): any[] {
  return [{ role: "system", content: system }, ...history.map((m) => {
    const imgs = (m.attachments ?? []).filter((a) => a.mime.startsWith("image/"));
    return imgs.length ? { role: m.role, content: m.content, images: imgs.map((a) => a.data) } : { role: m.role, content: m.content };
  })];
}
export const hasPdf = (h: Msg[]) => h.some((m) => (m.attachments ?? []).some((a) => !a.mime.startsWith("image/")));
export const hasImages = (h: Msg[]) => h.some((m) => (m.attachments ?? []).some((a) => a.mime.startsWith("image/")));

export function ollamaProvider(url: string, model: string, visionModel?: string): LLMProvider {
  const base = url.replace(/\/$/, "");
  return {
    name: "ollama",
    async stream(system, history: Msg[], onToken, signal, opts) {
      if (hasPdf(history)) throw new LLMError("O Ollama não lê PDF. Use o Gemini ou cole o texto / anexe uma imagem.", "other");
      const useModel = hasImages(history) && visionModel ? visionModel : model;
      let r: Response;
      try {
        r = await fetch(`${base}/api/chat`, {
          method: "POST", signal,
          body: JSON.stringify({
            model: useModel, stream: true, format: opts?.json ? "json" : undefined, options: { num_ctx: 8192 },
            messages: ollamaMessages(system, history),
          }),
        });
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        throw new LLMError("Ollama inacessível. Se pretende usar o Gemini: Definições → Fornecedor de IA = Google Gemini, escolha um modelo e guarde. Se pretende o Ollama: confirme que está a correr e que OLLAMA_ORIGINS permite este site.", "network");
      }
      if (r.status === 404) throw new LLMError(`Modelo "${useModel}" não encontrado no Ollama (ollama pull ${useModel}).`, "other");
      if (!r.ok) throw new LLMError(`Erro do Ollama (${r.status}).`, "other");
      const reader = r.body!.getReader(); const dec = new TextDecoder(); let buf = ""; let stop: string | undefined;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() ?? "";
        for (const l of lines) {
          const t = parseOllamaLine(l); if (t) onToken(t);
          try { const j = JSON.parse(l); if (j.done_reason && j.done_reason !== "stop") stop = j.done_reason; } catch { /* ignora */ }
        }
      }
      return stop;
    },
  };
}
