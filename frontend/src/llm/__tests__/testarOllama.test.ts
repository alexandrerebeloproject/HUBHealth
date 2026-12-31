import { describe, expect, it, vi } from "vitest";
import { emFalta, testarOllama } from "../testarOllama";

const M = { texto: "qwen2.5:7b", visao: "gemma3:4b", embeddings: "bge-m3" }; const O = "https://exemplo.github.io";
const tags = (...n: string[]) => new Response(JSON.stringify({ models: n.map((name) => ({ name })) }));

describe("teste de ligação ao Ollama", () => {
  it("compara modelos com e sem :latest", () => { expect(emFalta(["bge-m3", "qwen2.5:7b", ""], ["bge-m3:latest"])).toEqual(["qwen2.5:7b"]); });
  it("tudo instalado", async () => { const r = await testarOllama("http://localhost:11434/", M, O, async () => tags("qwen2.5:7b", "gemma3:4b", "bge-m3:latest")); expect(r.estado).toBe("ok"); expect(r.comandos).toEqual([]); });
  it("só faltam os opcionais", async () => { const r = await testarOllama("http://localhost:11434", M, O, async () => tags("qwen2.5:7b")); expect(r.estado).toBe("ok"); expect(r.comandos).toEqual(["ollama pull gemma3:4b", "ollama pull bge-m3"]); });
  it("sem o modelo de texto avisa e dá o comando", async () => { const r = await testarOllama("http://localhost:11434", M, O, async () => tags()); expect(r.estado).toBe("aviso"); expect(r.comandos).toEqual(["ollama pull qwen2.5:7b"]); });
  it("a correr mas sem autorizar o site", async () => {
    const f = vi.fn(async (_: string, o?: RequestInit) => { if (o?.mode === "no-cors") return new Response(); throw new TypeError("Failed to fetch"); });
    const r = await testarOllama("http://localhost:11434", M, O, f); expect(r.estado).toBe("erro"); expect(r.comandos).toEqual([`setx OLLAMA_ORIGINS "${O}"`]);
  });
  it("desligado, sem resposta a tempo ou outro programa no URL", async () => {
    expect((await testarOllama("x", M, O, async () => { throw new TypeError("Failed to fetch"); })).texto).toMatch(/Não consegui chegar/);
    expect((await testarOllama("x", M, O, async () => { throw new DOMException("", "TimeoutError"); })).texto).toMatch(/não respondeu a tempo/);
    expect((await testarOllama("x", M, O, async () => new Response("<html>"))).texto).toMatch(/não parece ser o Ollama/);
  });
});
