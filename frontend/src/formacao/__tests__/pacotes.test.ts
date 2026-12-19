// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { adicionarCartoes, listarCartoes } from "../flashcards";
import { CASOS_PRONTOS } from "../casos";
import { casosGuardados, criarPacote, guardarCaso, importarPacote, lerPacote } from "../pacotes";
describe("pacotes de formação", () => {
  beforeEach(() => localStorage.clear());
  it("exporta, valida e importa sem duplicar", () => {
    adicionarCartoes([{ frente: "Dose adrenalina SAV?", verso: "1 mg", baralho: "SAV", origem: "manual" }]); guardarCaso(CASOS_PRONTOS[0]);
    const txt = JSON.stringify(criarPacote("Curso SAV", "Formador", { baralhos: ["SAV"], perguntas: true, casos: [CASOS_PRONTOS[0].titulo] }));
    localStorage.clear();
    const r = lerPacote(txt); if (!r.ok) throw new Error(r.erro);
    expect(importarPacote(r.p, r.casos)).toEqual({ cartoes: 1, perguntas: 0, casos: 1 });
    expect(importarPacote(r.p, r.casos).cartoes).toBe(0);
    expect(listarCartoes()[0].reps).toBe(0); expect(casosGuardados()).toHaveLength(1);
  });
  it("rejeita ficheiros inválidos", () => {
    expect(lerPacote("{").ok).toBe(false);
    expect(lerPacote(JSON.stringify({ formato: "outro" })).ok).toBe(false);
  });
});
