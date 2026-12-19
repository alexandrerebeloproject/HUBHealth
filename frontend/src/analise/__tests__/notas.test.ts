import { describe, expect, it } from "vitest";
import { notaDeJson, notaMd, promptNota } from "../notas";
describe("notas estruturadas", () => {
  it("valida o JSON e formata", () => {
    const n = notaDeJson("SBAR", { S: "Dispneia", B: ["IC", "DRC"], A: 3, X: "lixo" });
    expect(n).toEqual({ S: "Dispneia", B: "IC; DRC", A: "", R: "" });
    expect(notaMd("SBAR", n)).toContain("**R — Recomendação:** —");
    expect(promptNota("ISBAR")).toContain('"I", "S", "B", "A", "R"');
  });
});
