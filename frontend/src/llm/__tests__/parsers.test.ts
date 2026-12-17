import { describe, expect, it } from "vitest";
import { parseGeminiChunk } from "../gemini";
import { parseOllamaLine } from "../ollama";
import { pickProvider } from "../router";
import { DEFAULTS } from "../../lib/store";

describe("parsers", () => {
  it("gemini", () => expect(parseGeminiChunk('{"candidates":[{"content":{"parts":[{"text":"Olá"},{"text":"!"}]}}]}')).toBe("Olá!"));
  it("gemini lixo", () => expect(parseGeminiChunk("{x")).toBe(""));
  it("ollama", () => expect(parseOllamaLine('{"message":{"content":"ok"},"done":false}')).toBe("ok"));
});
describe("router", () => {
  it("auto sem chave -> ollama", () => expect(pickProvider(DEFAULTS).primary.name).toBe("ollama"));
  it("auto com chave -> gemini + fallback", () => {
    const r = pickProvider({ ...DEFAULTS, gemini_api_key: "k", gemini_model: "m" });
    expect(r.primary.name).toBe("gemini"); expect(r.fallback?.name).toBe("ollama");
  });
});

import { parseGeminiEvent } from "../gemini";
describe("gemini eventos", () => {
  it("erro a meio do stream", () => expect(parseGeminiEvent('{"error":{"message":"overloaded"}}').error).toBe("overloaded"));
  it("MAX_TOKENS", () => expect(parseGeminiEvent('{"candidates":[{"content":{"parts":[{"text":"a"}]},"finishReason":"MAX_TOKENS"}]}').finish).toBe("MAX_TOKENS"));
  it("STOP não é aviso", () => expect(parseGeminiEvent('{"candidates":[{"content":{"parts":[{"text":"a"}]},"finishReason":"STOP"}]}').finish).toBeUndefined());
});
