import { pickProvider } from "../llm/router";
import { LLMError } from "../llm/types";
import { Settings } from "../lib/store";
import { LLMFn } from "./orchestrator";

/** Adaptador: chamada única (não-streaming ao exterior) com recurso ao Ollama se o Gemini falhar por limite/rede. */
export function makeLLM(s: Settings, signal?: AbortSignal): LLMFn {
  return async (system, user, opts) => {
    const { primary, fallback } = pickProvider(s);
    const run = async (p: typeof primary) => { let out = ""; await p.stream(system, [{ role: "user", content: user }], (t) => { out += t; opts?.onToken?.(t); }, signal, { json: opts?.json }); return out; };
    try { return await run(primary); }
    catch (e) {
      if (fallback && e instanceof LLMError && (e.kind === "rate" || e.kind === "network")) return run(fallback);
      throw e;
    }
  };
}
