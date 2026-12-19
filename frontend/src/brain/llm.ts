import { pickProvider } from "../llm/router";
import { LLMError, LLMProvider, Msg } from "../llm/types";
import { Settings } from "../lib/store";
import { Act, noAct, PROVIDER_LABEL } from "./activity";
import { LLMFn } from "./orchestrator";
import { finalidade, registarAuditoria } from "../lib/auditoria";

const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((res) => { const t = setTimeout(res, ms); signal?.addEventListener("abort", () => { clearTimeout(t); res(); }); });

export interface CallOpts { signal?: AbortSignal; onToken?: (t: string) => void; json?: boolean; act?: Act; retries?: number }
export interface CallResult { text: string; stop?: string; provider: "gemini" | "ollama" }

/**
 * Chamada ao LLM com registo de atividade:
 *  - limite de pedidos (429): espera e repete (retries, por defeito 2);
 *  - em modo «Automático», se o Gemini falhar, passa para o Ollama (e regista a passagem);
 *  - se o Ollama também falhar, mostra o erro ORIGINAL.
 * Se já houve texto em streaming, não repete (evita duplicar): propaga o erro.
 */
export async function callLLM(s: Settings, system: string, history: Msg[], o: CallOpts = {}): Promise<CallResult> {
  const t0 = Date.now(); const chars = system.length + history.reduce((n, m) => n + (m.content?.length ?? 0), 0); const anexos = history.reduce((n, m) => n + ((m as any).attachments?.length ?? 0), 0);
  const modelo = (p: string) => (p === "gemini" ? s.gemini_model : s.ollama_model);
  try {
    const r = await callLLM0(s, system, history, o);
    registarAuditoria({ t: t0, provider: r.provider, modelo: modelo(r.provider), fim: finalidade(system), chars, anexos, ok: true, ms: Date.now() - t0 });
    return r;
  } catch (e: any) {
    const p = pickProvider(s).primary.name;
    registarAuditoria({ t: t0, provider: p, modelo: modelo(p), fim: finalidade(system), chars, anexos, ok: false, erro: String(e?.message ?? e).slice(0, 120), ms: Date.now() - t0 });
    throw e;
  }
}

async function callLLM0(s: Settings, system: string, history: Msg[], o: CallOpts = {}): Promise<CallResult> {
  const act = o.act ?? noAct; const { primary, fallback } = pickProvider(s);
  let emitted = 0;
  const attempt = async (p: LLMProvider): Promise<CallResult> => {
    const L = PROVIDER_LABEL[p.name]; let first = true; let text = "";
    act("provider", `A enviar o pedido ao ${L}…`, p.name);
    const stop = await p.stream(system, history, (t) => {
      if (first) { first = false; act("provider", `${L} a responder…`, p.name); }
      emitted++; text += t; o.onToken?.(t);
    }, o.signal, { json: o.json });
    return { text, stop: stop || undefined, provider: p.name };
  };
  let err: unknown;
  // Em «Automático» com Ollama disponível, não espera: passa logo para o Ollama.
  const retries = fallback && s.provider === "auto" ? 0 : (o.retries ?? 2);
  for (let i = 0; i <= retries; i++) {
    try { return await attempt(primary); }
    catch (e) {
      err = e;
      if (e instanceof LLMError && e.kind === "rate" && i < retries && !emitted) {
        const w = 20 * (i + 1); act("wait", `${PROVIDER_LABEL[primary.name]}: limite de pedidos. A aguardar ${w} s antes de repetir…`, primary.name);
        await sleep(w * 1000, o.signal); continue;
      }
      break;
    }
  }
  if (fallback && s.provider === "auto" && !emitted && err instanceof LLMError && (err.kind === "rate" || err.kind === "network")) {
    act("switch", `${PROVIDER_LABEL[primary.name]} indisponível (${err.message}) — a passar o pensamento para o Ollama…`, "ollama");
    try { return await attempt(fallback); }
    catch { act("error", "O Ollama também não respondeu.", "ollama"); throw new LLMError(`${err.message} (O Ollama também não está acessível.)`, err.kind); }
  }
  if (err instanceof LLMError) act("error", err.message, primary.name);
  throw err;
}

/** Adaptador para o orquestrador: uma pergunta, uma resposta. */
export function makeLLM(s: Settings, signal?: AbortSignal, act?: Act): LLMFn {
  return async (system, user, opts) => (await callLLM(s, system, [{ role: "user", content: user }], { signal, act, json: opts?.json, onToken: opts?.onToken })).text;
}
