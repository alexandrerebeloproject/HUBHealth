// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { SourceItem } from "../../sources/types";
import { criarAlerta, listarAlertas, precisaVerificar, registarVerificacao, totalNovos } from "../alertas";
import { segmentos } from "../destaques";
import { estrategia, juntarRegistos, novoProjeto, prisma, prismaMd } from "../revisao";

const item = (t: string, doi: string | null = null): SourceItem => ({ source: "pubmed", sources: ["pubmed"], title: t, authors: [], year: 2024, venue: null, doi, pmid: null, nct: null, url: "", abstract: "", evidence: "RCT" });

describe("revisão sistemática", () => {
  it("constrói a estratégia booleana", () => {
    const p = novoProjeto("x"); p.P = "hemodialysis"; p.sinonimos.P = "haemodialysis; renal dialysis"; p.I = "cool dialysate"; p.O = "hypotension"; p.filtros = "2015:2025[dp]";
    expect(estrategia(p)).toBe('(hemodialysis[tiab] OR haemodialysis[tiab] OR "renal dialysis"[tiab]) AND ("cool dialysate"[tiab]) AND (hypotension[tiab]) AND 2015:2025[dp]');
  });
  it("deduplica e conta o PRISMA", () => {
    const p = novoProjeto("x");
    expect(juntarRegistos(p, [item("A", "10/1"), item("B"), item("a", "10/1"), item("C")])).toEqual({ novos: 3, duplicados: 1 });
    const [a, b, c] = p.registos.filter((r) => !r.duplicado);
    a.t1 = "incluir"; a.t2 = "incluir"; b.t1 = "talvez"; b.t2 = "excluir"; b.motivo = "população errada"; c.t1 = "excluir";
    expect(prisma(p)).toMatchObject({ identificados: 4, duplicados: 1, triados: 3, excluidosT1: 1, avaliados: 2, excluidosT2: 1, incluidos: 1, motivos: { "população errada": 1 } });
    expect(prismaMd(p)).toContain("**Incluídos: 1**");
  });
});

describe("alertas de literatura", () => {
  beforeEach(() => localStorage.clear());
  it("primeira verificação é linha de base; depois só novos", () => {
    const a = criarAlerta("hyperkalaemia dialysis");
    expect(precisaVerificar(a)).toBe(true);
    registarVerificacao(a.id, [item("A"), item("B")], 1000);
    expect(totalNovos()).toBe(0);
    registarVerificacao(a.id, [item("A"), item("C")], 2000);
    expect(listarAlertas()[0].novos.map((i) => i.title)).toEqual(["C"]);
    expect(precisaVerificar(listarAlertas()[0], 2000 + 3600_000)).toBe(false);
  });
});

describe("destaques", () => {
  it("segmenta o texto sem sobreposições", () => {
    const s = segmentos("abc def ghi", [{ texto: "def", cor: "verde", id: "1" }, { texto: "ef g", cor: "rosa", id: "2" }]);
    expect(s.map((x) => x.t)).toEqual(["abc ", "def", " ghi"]); expect(s[1].d?.cor).toBe("verde");
  });
});
