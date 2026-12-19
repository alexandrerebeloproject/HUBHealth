import { describe, expect, it } from "vitest";
import { gasometria } from "../gasometria";
import { nnt, posTeste, preditivos } from "../estatistica";

describe("gasometria", () => {
  it("acidose metabólica de AG elevado com compensação adequada", () => {
    const r = gasometria({ ph: 7.25, pco2: 26, hco3: 11, na: 140, cl: 102, alb: 4 });
    expect(r.nivel).toBe("Acidose metabólica"); expect(r.score).toBe(27);
    expect(r.interpretacao).toContain("Compensação respiratória adequada"); expect(r.interpretacao).toContain("AG elevado");
  });
  it("acidose respiratória aguda", () => {
    const r = gasometria({ ph: 7.24, pco2: 60, hco3: 26 });
    expect(r.nivel).toBe("Acidose respiratória"); expect(r.interpretacao).toContain("aguda");
  });
  it("alcalose metabólica e valores incoerentes/implausíveis", () => {
    expect(gasometria({ ph: 7.5, pco2: 47, hco3: 36 }).nivel).toBe("Alcalose metabólica");
    expect(gasometria({ ph: 7.4, pco2: 5, hco3: 24 }).erro).toBeTruthy();
    expect(gasometria({ ph: 7.1, pco2: 40, hco3: 24 }).interpretacao).toContain("pouco coerentes");
  });
  it("AG corrigido para albumina e razão delta", () => {
    const r = gasometria({ ph: 7.3, pco2: 30, hco3: 15, na: 138, cl: 113, alb: 2 });
    expect(r.score).toBe(15); expect(r.detalhe!.join(" ")).toMatch(/Razão delta/);
  });
});
describe("estatística clínica", () => {
  it("NNT e NNH", () => {
    expect(nnt({ cer: 20, eer: 15 }).score).toBe(20);
    expect(nnt({ cer: 10, eer: 12 }).nivel).toBe("NNH = 50");
  });
  it("pós-teste e valores preditivos", () => {
    expect(posTeste({ pre: 50, sens: 90, esp: 90, res: "pos" }).score).toBe(90);
    expect(posTeste({ pre: 50, sens: 90, esp: 90, res: "neg" }).score).toBe(10);
    const r = preditivos({ sens: 99, esp: 99, prev: 1 }); expect(r.score).toBe(50);
  });
});
