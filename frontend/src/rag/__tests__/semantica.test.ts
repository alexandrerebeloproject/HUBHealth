import { describe, expect, it, vi } from "vitest";
import { cosseno, embeddings, quantizar, rrf } from "../semantica";

describe("pesquisa por significado", () => {
  it("quantiza e compara por cosseno", () => {
    const a = quantizar([1, 2, 3]), b = quantizar([2, 4, 6]), c = quantizar([-1, -2, -3]);
    expect(cosseno(a, b)).toBeCloseTo(1, 1); expect(cosseno(a, c)).toBeCloseTo(-1, 1);
    expect(Math.abs(cosseno(quantizar([1, 0]), quantizar([0, 1])))).toBeLessThan(0.01);
  });
  it("RRF favorece o que aparece bem nas duas listas", () => {
    const r = rrf([[1, 2, 3], [3, 1, 9]]);
    expect(r[0].id).toBe(1); expect(r.map((x) => x.id)).toContain(9);
  });
  it("chama /api/embed e trata modelo em falta", async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ embeddings: [[0.1, 0.2]] }), { status: 200 })).mockResolvedValueOnce(new Response("", { status: 404 }));
    vi.stubGlobal("fetch", f);
    expect(await embeddings("http://localhost:11434/", "bge-m3", ["x"])).toEqual([[0.1, 0.2]]);
    expect(f.mock.calls[0][0]).toBe("http://localhost:11434/api/embed");
    await expect(embeddings("http://localhost:11434", "bge-m3", ["x"])).rejects.toThrow(/ollama pull bge-m3/);
    vi.unstubAllGlobals();
  });
});
