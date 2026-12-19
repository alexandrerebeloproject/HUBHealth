import { describe, expect, it } from "vitest";
import { compararEcg, qtc } from "../compararEcg";

const base = { fc: "75", regular: "regular", ondaP: "presente", pr: "160", qrs: "90", qt: "400", eixo: "normal", st: "normal" } as any;
describe("comparar ECG", () => {
  it("QTc de Bazett", () => { expect(qtc(400, 60)).toBe(400); expect(qtc(360, 100)).toBe(465); });
  it("deteta FA de novo, QRS largo e ST", () => {
    const t = compararEcg(base, { ...base, fc: "130", regular: "irregular", ondaP: "ausente", qrs: "130", st: "supra" }).map((m) => m.texto).join("|");
    expect(t).toContain("fibrilhação auricular"); expect(t).toContain("QRS alargou"); expect(t).toContain("Supradesnivelamento"); expect(t).toContain("75 → 130");
  });
  it("sem mudanças", () => { expect(compararEcg(base, base)[0].nivel).toBe("info"); });
});
