import { describe, it, expect } from "vitest";
import { BANCO } from "../banco";
import { escolher, vista, codificar, descodificar, corrigir, mensagemResultado, ligacao, htmlAutonomo, baralhar } from "../gerar";

describe("banco de questões", () => {
  it("tem ≥100 questões válidas e únicas", () => {
    expect(BANCO.length).toBeGreaterThanOrEqual(100);
    expect(new Set(BANCO.map((q) => q.q)).size).toBe(BANCO.length);
    for (const q of BANCO) {
      expect(new Set([q.ok, ...q.erradas]).size).toBe(4);
      expect(q.q.length).toBeGreaterThan(10); expect(q.e.length).toBeGreaterThan(5);
    }
    for (const c of ["SBV", "DAE", "SAV"]) expect(BANCO.filter((q) => q.cat === c).length).toBeGreaterThanOrEqual(20);
  });
});
describe("geração", () => {
  it("escolhe n questões distintas, equilibradas e reprodutíveis", () => {
    for (const n of [10, 20, 30]) {
      const a = escolher(n, ["SBV", "DAE", "SAV"], 42);
      expect(a).toHaveLength(n); expect(new Set(a).size).toBe(n);
      expect(escolher(n, ["SBV", "DAE", "SAV"], 42)).toEqual(a);
    }
    expect(escolher(10, ["SBV", "DAE", "SAV"], 1)).not.toEqual(escolher(10, ["SBV", "DAE", "SAV"], 2));
    const so = escolher(10, ["DAE"], 3); expect(so.every((id) => BANCO[id - 1].cat === "DAE")).toBe(true);
    expect(escolher(500, ["DAE"], 3).length).toBe(BANCO.filter((q) => q.cat === "DAE").length);
  });
  it("opções baralhadas mantêm a resposta certa", () => {
    const c = { titulo: "T", ids: [1, 2, 3, 50], seed: 9, mostrar: true };
    for (const q of vista(c)) { const o = BANCO[q.id - 1]; expect(q.opcoes[q.certa]).toBe(o.ok); expect(q.opcoes).toHaveLength(4); }
    expect(baralhar([1, 2, 3, 4, 5], 1)).toEqual(baralhar([1, 2, 3, 4, 5], 1));
  });
  it("codifica/descodifica com acentos e rejeita lixo", () => {
    const c = { titulo: "Formação SBV/DAE – Équipa ✓", ids: [1, 5, 99], seed: 7, mostrar: false, email: "a@b.pt", whatsapp: "351912345678" };
    expect(descodificar(codificar(c))).toEqual(c);
    expect(descodificar("xx")).toBeNull();
    expect(descodificar(codificar({ ...c, ids: [] }))).toBeNull();
    expect(ligacao(c, "https://x.io/app/#/algo")).toMatch(/^https:\/\/x\.io\/app\/#\/quiz\/[\w-]+$/);
  });
  it("corrige e gera mensagem", () => {
    const v = vista({ titulo: "T", ids: [1, 2, 40], seed: 1, mostrar: true });
    const r = corrigir(v, [v[0].certa, v[1].certa, (v[2].certa + 1) % 4]);
    expect(r.certas).toBe(2); expect(r.pct).toBe(67);
    expect(mensagemResultado("T", "Ana", r)).toContain("2/3 (67%)");
  });
  it("HTML autónomo escapa conteúdo e não depende de rede", () => {
    const h = htmlAutonomo({ titulo: "<b>x</b>", ids: [1, 2], seed: 1, mostrar: true });
    expect(h).toContain("&lt;b&gt;"); expect(h).not.toMatch(/src="http/);
  });
});
