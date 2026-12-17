import { describe, expect, it, vi } from "vitest";
import { makeLLM } from "../llm";
import { DEFAULTS } from "../../lib/store";

const rate = () => new Response("x", { status: 429 });
describe("makeLLM", () => {
  it("em modo gemini não passa ao Ollama e mostra o erro do Gemini", async () => {
    vi.useFakeTimers();
    const calls: string[] = []; const orig = globalThis.fetch;
    globalThis.fetch = (async (u: string) => { calls.push(String(u)); return rate(); }) as any;
    const p = makeLLM({ ...DEFAULTS, provider: "gemini", gemini_api_key: "k", gemini_model: "m" })("s", "u").catch((e) => e);
    await vi.advanceTimersByTimeAsync(70_000);
    const e: any = await p; globalThis.fetch = orig; vi.useRealTimers();
    expect(e.message).toMatch(/Limite de pedidos do plano gratuito/);
    expect(calls.length).toBe(3); expect(calls.every((c) => c.includes("generativelanguage"))).toBe(true);
  });
  it("modo auto: Ollama em baixo mostra o erro original do Gemini", async () => {
    vi.useFakeTimers(); const orig = globalThis.fetch;
    globalThis.fetch = (async (u: string) => { if (String(u).includes("11434")) throw new TypeError("x"); return rate(); }) as any;
    const p = makeLLM({ ...DEFAULTS, provider: "auto", gemini_api_key: "k", gemini_model: "m" })("s", "u").catch((e) => e);
    await vi.advanceTimersByTimeAsync(70_000);
    const e: any = await p; globalThis.fetch = orig; vi.useRealTimers();
    expect(e.message).toMatch(/Limite de pedidos.*Ollama também não/);
  });
});
