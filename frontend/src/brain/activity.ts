export type ActKind = "info" | "ok" | "warn" | "provider" | "switch" | "wait" | "error";
export interface ActEvent { t: number; kind: ActKind; text: string; provider?: "gemini" | "ollama" }
export type Act = (kind: ActKind, text: string, provider?: "gemini" | "ollama") => void;

export const noAct: Act = () => {};

/** Regista eventos com o tempo (ms) desde o início e notifica a interface. */
export function createLog(onChange: (events: ActEvent[]) => void) {
  const t0 = Date.now(); const events: ActEvent[] = [];
  const act: Act = (kind, text, provider) => { events.push({ t: Date.now() - t0, kind, text, provider }); onChange([...events]); };
  return { act, events, elapsed: () => Date.now() - t0 };
}

export const PROVIDER_LABEL = { gemini: "Gemini", ollama: "Ollama" } as const;
