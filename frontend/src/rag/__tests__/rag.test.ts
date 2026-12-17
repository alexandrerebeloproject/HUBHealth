import { describe, expect, it } from "vitest";
import { chunkPages, CHUNK_CHARS } from "../chunk";
import { classify } from "../classify";
import { buildIndex, search, tokenize } from "../bm25";
import { docxToText } from "../extract";
import { badCites } from "../../features/chat/Chat";

describe("chunk", () => {
  it("preserva páginas e respeita tamanho", () => {
    const para = (w: string) => (w + " ").repeat(150);
    const pages = [1, 2, 3, 4, 5].map((n) => ({ page: n, text: [para("alfa"), para("beta"), para("gama")].join("\n") }));
    const c = chunkPages(pages);
    expect(c.length).toBeGreaterThan(2);
    expect(c.every((x) => x.text.length <= CHUNK_CHARS + 600)).toBe(true);
    expect(c[0].page).toBe(1);
    expect(c[c.length - 1].page).toBeGreaterThan(1);
  });
  it("parágrafo gigante é partido", () => {
    expect(chunkPages([{ page: null, text: "x".repeat(10000) }]).length).toBeGreaterThan(2);
  });
  it("texto curto", () => expect(chunkPages([{ page: 1, text: "Texto de teste com mais de quarenta caracteres no total." }]).length).toBe(1));
});
describe("bm25", () => {
  const ix = buildIndex([
    { id: 1, text: "Fibrilhação auricular e anticoagulação oral em doentes idosos" },
    { id: 2, text: "Diálise peritoneal e peritonite" },
    { id: 3, text: "Ressuscitação cardiopulmonar avançada" },
  ]);
  it("encontra por acentos e plural", () => expect(search(ix, "fibrilhacao auriculares")[0].id).toBe(1));
  it("sem correspondência", () => expect(search(ix, "xyzzy")).toEqual([]));
  it("tokenize", () => expect(tokenize("O Coração é de ouro")).toEqual(["coracao", "ouro"]));
});
describe("classify", () => {
  it("guideline cardio", () => {
    const m = classify("Cardiologia/ESC/2024 ESC Guidelines atrial fibrillation.pdf", "2024 ESC Guidelines", "doi 10.1093/eurheartj/ehae176 ...");
    expect(m.type).toBe("guideline"); expect(m.specialties).toContain("Cardiologia"); expect(m.year).toBe(2024); expect(m.doi).toBe("10.1093/eurheartj/ehae176");
  });
  it("RCT", () => expect(classify("a.pdf", "A randomized trial of X", "").type).toBe("RCT"));
});
describe("docx", () => it("extrai texto", () => expect(docxToText("<w:p><w:r><w:t>Olá &amp; mundo</w:t></w:r></w:p><w:p><w:t>2</w:t></w:p>")).toBe("Olá & mundo\n2\n")));
describe("citações", () => it("deteta inexistentes", () => expect(badCites("a [F1] b [F7] c [F0]", 3)).toEqual([7, 0])));

import { bilingualQuery, parseQueriesJson } from "../../brain/queries";
describe("pesquisa bilingue", () => {
  it("junta original, inglês e português", () => expect(bilingualQuery("fibrilhação", { pubmed: "x", general: "atrial fibrillation", pt: "fibrilhação auricular" })).toBe("fibrilhação atrial fibrillation fibrilhação auricular"));
  it("pt opcional no JSON", () => expect(parseQueriesJson('{"pubmed":"a","general":"b","pt":"c"}')?.pt).toBe("c"));
  it("encontra documento inglês com pergunta em português traduzida", () => {
    const ix = buildIndex([{ id: 1, text: "Anticoagulation in atrial fibrillation with direct oral anticoagulants" }, { id: 2, text: "Peritoneal dialysis" }]);
    expect(search(ix, "anticoagulação na fibrilhação auricular")).toEqual([]);
    expect(search(ix, bilingualQuery("anticoagulação na fibrilhação auricular", { pubmed: "", general: "anticoagulation atrial fibrillation" }))[0].id).toBe(1);
  });
});

import { filterDocs } from "../../features/fontes/Documentos";
describe("filtro de documentos", () => {
  const mk = (title: string, type: string, specs: string[]) => ({ id: 1, path: "p/" + title, title, type, specialties: specs, year: null, doi: null, size: 1, mtime: 1, status: "ok", chunks: 1, pages: 1 }) as any;
  const docs = [mk("Fibrilhação auricular", "guideline", ["Arritmologia"]), mk("Diálise peritoneal", "livro", ["Diálise"])];
  it("por texto sem acentos", () => expect(filterDocs(docs, "fibrilhacao", "", "").length).toBe(1));
  it("por tipo e especialidade", () => { expect(filterDocs(docs, "", "livro", "").length).toBe(1); expect(filterDocs(docs, "", "", "Diálise").length).toBe(1); expect(filterDocs(docs, "", "livro", "Arritmologia").length).toBe(0); });
});
