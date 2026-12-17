import { pickProvider } from "../llm/router";
import { LLMError } from "../llm/types";
import { Settings } from "../lib/store";
import { LLMFn } from "./orchestrator";

const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((res) => { const t = setTimeout(res, ms); signal?.addEventListener("abort", () => { clearTimeout(t); res(); }); });

/**
 * Adaptador: chamada única. Em limite de pedidos (429) espera e repete até 2 vezes.
 * O recurso ao Ollama só acontece em modo "Automático"; se também falhar, mostra o erro ORIGINAL.
 */
export function makeLLM(s: Settings, signal?: AbortSignal, onNote?: (m: string) => void): LLMFn {
  return async (system, user, opts) => {
    const { primary, fallback } = pickProvider(s);
    const run = async (p: typeof primary) => { let out = ""; await p.stream(system, [{ role: "user", content: user }], (t) => { out += t; opts?.onToken?.(t); }, signal, { json: opts?.json }); return out; };
    let err: unknown;
    for (let i = 0; i < 3; i++) {
      try { return await run(primary); }
      catch (e) {
        err = e;
        if (e instanceof LLMError && e.kind === "rate" && i < 2) { const w = 20 * (i + 1); onNote?.(`Limite de pedidos do Gemini: a aguardar ${w} s e a repetir…`); await sleep(w * 1000, signal); continue; }
        break;
      }
    }
    if (fallback && s.provider === "auto" && err instanceof LLMError && (err.kind === "rate" || err.kind === "network")) {
      try { return await run(fallback); }
      catch { throw new LLMError(`${err.message} (O Ollama também não está acessível.)`, err.kind); }
    }
    throw err;
  };
}
