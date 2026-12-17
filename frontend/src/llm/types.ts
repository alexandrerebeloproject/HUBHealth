export type Role = "user" | "assistant";
export interface Msg { role: Role; content: string }

export class LLMError extends Error {
  constructor(message: string, public kind: "key" | "rate" | "network" | "other" = "other") { super(message); }
}

export interface LLMProvider {
  name: "gemini" | "ollama";
  stream(system: string, history: Msg[], onToken: (t: string) => void, signal?: AbortSignal): Promise<void>;
}
