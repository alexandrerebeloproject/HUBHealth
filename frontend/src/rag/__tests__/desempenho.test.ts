import { describe, it, expect } from "vitest";
import { buildIndex, search } from "../bm25";

describe("desempenho BM25 com 1000 documentos", () => {
  it("indexa e pesquisa em tempo aceitável", () => {
    const vocab = Array.from({ length: 800 }, (_, i) => `termo${i}`);
    const docs = Array.from({ length: 1000 }, (_, i) => ({
      id: i,
      text: Array.from({ length: 400 }, (_, j) => vocab[(i * 7 + j * 13) % 800]).join(" ") + (i === 777 ? " fibrilhacao auricular anticoagulacao" : ""),
    }));
    const t0 = performance.now();
    const ix = buildIndex(docs);
    const t1 = performance.now();
    const r = search(ix, "anticoagulação na fibrilhação auricular", 5);
    const t2 = performance.now();
    expect(r[0].id).toBe(777);
    expect(t1 - t0).toBeLessThan(5000);
    expect(t2 - t1).toBeLessThan(200);
  });
});
