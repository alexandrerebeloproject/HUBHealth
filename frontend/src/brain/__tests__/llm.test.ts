import { describe, expect, it, vi } from "vitest";
import { callLLM, makeLLM } from "../llm";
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
  it("modo auto: passa logo para o Ollama e regista a passagem", async () => {
    const orig = globalThis.fetch; const ev: string[] = [];
    globalThis.fetch = (async (u: string) => String(u).includes("11434") ? new Response('{"message":{"content":"olá"}}\n', { status: 200 }) : rate()) as any;
    const r = await callLLM({ ...DEFAULTS, provider: "auto", gemini_api_key: "k", gemini_model: "m" }, "s", [{ role: "user", content: "u" }], { act: (k, t, p) => ev.push(`${k}:${p}:${t}`) });
    globalThis.fetch = orig;
    expect(r.provider).toBe("ollama"); expect(r.text).toBe("olá");
    expect(ev[0]).toMatch(/provider:gemini:A enviar o pedido ao Gemini/);
    expect(ev.some((e) => e.startsWith("switch:ollama:") && e.includes("passar o pensamento para o Ollama"))).toBe(true);
    expect(ev.some((e) => e.includes("Ollama a responder"))).toBe(true);
  });
  it("modo auto: Ollama em baixo mostra o erro original do Gemini", async () => {
    vi.useFakeTimers(); const orig = globalThis.fetch;
    globalThis.fetch = (async (u: string) => { if (String(u).includes("11434")) throw new TypeError("x"); return rate(); }) as any;
    const p = makeLLM({ ...DEFAULTS, provider: "auto", gemini_api_key: "k", gemini_model: "m" })("s", "u").catch((e) => e);
    await vi.advanceTimersByTimeAsync(1000);
    const e: any = await p; globalThis.fetch = orig; vi.useRealTimers();
    expect(e.message).toMatch(/Limite de pedidos.*Ollama também não/);
  });
});
