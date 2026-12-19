import { describe, expect, it } from "vitest";
import { Entrada, excerto, procurar } from "../indice";

const r = { section: "geral" as const, sub: 0 };
const L: Entrada[] = [
  { tipo: "Secção", titulo: "Cardiologia", texto: "arritmologia hemodinâmica", rota: r },
  { tipo: "Conversa", titulo: "Fibromialgia", texto: "dor generalizada e fadiga", rota: r },
  { tipo: "Calculadora", titulo: "NEWS2", texto: "deterioração clínica", rota: r },
];
describe("pesquisa global", () => {
  it("ignora acentos e exige todas as palavras", () => {
    expect(procurar("hemodinamica", L).map((e) => e.titulo)).toEqual(["Cardiologia"]);
    expect(procurar("dor fadiga", L).map((e) => e.titulo)).toEqual(["Fibromialgia"]);
    expect(procurar("dor xyz", L)).toEqual([]);
  });
  it("título pesa mais que o texto", () => {
    const l: Entrada[] = [{ tipo: "Nota", titulo: "x", texto: "news2 alto", rota: r }, ...L];
    expect(procurar("news2", l)[0].titulo).toBe("NEWS2");
  });
  it("vazio mostra secções", () => { expect(procurar("", L).every((e) => e.tipo === "Secção")).toBe(true); });
  it("excerto", () => { expect(excerto("a ".repeat(40) + "fadiga crónica", "fadiga")).toContain("fadiga"); });
});
