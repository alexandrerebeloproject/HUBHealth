import { describe, expect, it } from "vitest";
import { promptFicheiro, TIPOS_FICHEIRO } from "../ficheiroCardio";
describe("prompt de análise de ficheiro", () => {
  it("todos os tipos pedem descrição e confirmação", () => TIPOS_FICHEIRO.forEach((t) => { const p = promptFicheiro(t, ""); expect(p).toMatch(/DESCREVE/); expect(p).toMatch(/confirmes/); }));
  it("ECG pede leitura sistemática e Brugada", () => expect(promptFicheiro("ECG de 12 derivações", "")).toMatch(/Brugada/));
  it("inclui a pergunta do utilizador", () => expect(promptFicheiro("Ecocardiograma", " Qual a FEVE? ")).toMatch(/Qual a FEVE\?/));
});
