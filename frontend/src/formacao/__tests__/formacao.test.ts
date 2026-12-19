// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { adicionarCartoes, cartoesDeJson, dasNotas, devidos, doQuiz, dosErros, listarCartoes, responder, sm2 } from "../flashcards";
import { CASOS_PRONTOS, pontuar, validarCaso } from "../casos";
import { certificadoMd, registarAtividade, resumir, todasAtividades } from "../atividades";

const DIA = 86_400_000;
describe("flashcards SM-2", () => {
  beforeEach(() => localStorage.clear());
  it("intervalos 1 → 6 → ×EF; errar volta ao início", () => {
    adicionarCartoes([{ frente: "A?", verso: "a", baralho: "x", origem: "manual" }], 0);
    let c = listarCartoes()[0];
    c = sm2(c, 4, 0); expect(c.intervalo).toBe(1); expect(c.proxima).toBe(DIA);
    c = sm2(c, 4, 0); expect(c.intervalo).toBe(6);
    c = sm2(c, 5, 0); expect(c.intervalo).toBe(15);
    c = sm2(c, 1, 0); expect(c.reps).toBe(0); expect(c.ef).toBeGreaterThanOrEqual(1.3);
  });
  it("não duplica e respeita devidos", () => {
    expect(adicionarCartoes(doQuiz(["DAE"]), 0)).toBeGreaterThan(5);
    expect(adicionarCartoes(doQuiz(["DAE"]), 0)).toBe(0);
    const id = listarCartoes()[0].id; responder(id, 5, 0);
    expect(devidos(listarCartoes(), 1000).some((c) => c.id === id)).toBe(false);
  });
  it("notas com :: , erros da simulação e JSON da IA", () => {
    expect(dasNotas([{ texto: "Dose de adrenalina :: 1 mg\nsem cartão", tags: ["sav"] }])).toEqual([{ frente: "Dose de adrenalina", verso: "1 mg", baralho: "Notas #sav", origem: "nota" }]);
    expect(dosErros(["amio_cedo", "amio_cedo", "xpto"])).toHaveLength(1);
    expect(cartoesDeJson({ cartoes: [{ frente: "a", verso: "b" }, { frente: 1 }] }, "IA")).toHaveLength(1);
  });
});
describe("casos interativos", () => {
  it("valida o JSON e pontua", () => {
    expect(validarCaso({ titulo: "x", apresentacao: "y", passos: [{ pergunta: "p", opcoes: ["a", "b"], correta: 3 }] })).toBeNull();
    const c = CASOS_PRONTOS[0];
    expect(validarCaso(c)?.passos).toHaveLength(c.passos.length);
    expect(pontuar([0, 0, 1, 0], c)).toBe(75);
  });
});
describe("atividades e certificado", () => {
  beforeEach(() => localStorage.clear());
  it("soma horas por tipo e gera certificado", () => {
    registarAtividade({ tipo: "flashcards", titulo: "Revisão", data: 1000, segundos: 600 });
    registarAtividade({ tipo: "caso interativo", titulo: "C", data: 2000, segundos: 1200, pontos: 80 });
    localStorage.setItem("scc.sim.sessoes.v1", JSON.stringify([{ data: 3000, cenario: "SAV — FV", pontos: 90, resultado: "ROSC", fracao: 0.8, tempoCompressao: 5, tempoChoque: 60, erros: 0, duracao: 1800 }]));
    const l = todasAtividades(); expect(l).toHaveLength(3);
    expect(resumir(l).find((r) => r.tipo === "simulação")?.segundos).toBe(1800);
    const md = certificadoMd("Enf. X", 0, 5000, l); expect(md).toContain("**Total:** 1 h 00 min"); expect(md).toContain("Não constitui certificação oficial");
  });
});
