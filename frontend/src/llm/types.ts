export type Role = "user" | "assistant";
export interface Attachment { name: string; mime: string; data: string /* base64 */ }
export interface Msg { role: Role; content: string; attachments?: Attachment[] }

export class LLMError extends Error {
  constructor(message: string, public kind: "key" | "rate" | "network" | "other" = "other") { super(message); }
}

export interface LLMProvider {
  name: "gemini" | "ollama";
  /** Devolve o motivo de paragem se a resposta não terminou normalmente. */
  stream(system: string, history: Msg[], onToken: (t: string) => void, signal?: AbortSignal, opts?: { json?: boolean }): Promise<string | void>;
}
