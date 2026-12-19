import { describe, expect, it } from "vitest";
import { CHECKLIST, equipaMd, equipaVazia, pontuacaoEquipa } from "../equipa";
import { SCENARIOS } from "../scenarios";
describe("modo equipa e cenários novos", () => {
  it("relatório de equipa só quando há dados", () => {
    const e = equipaVazia(); expect(equipaMd(e)).toBe("");
    e.papeis.lider = "AR"; e.check.readback = true;
    expect(pontuacaoEquipa(e)).toBe(1); expect(equipaMd(e)).toContain(`1/${CHECKLIST.length}`); expect(equipaMd(e)).toContain("**Líder:** AR");
  });
  it("4 cenários de AESP com causa reversível", () => {
    for (const id of ["sav-tamp", "sav-hiperk", "sav-tep", "sav-ptx"]) { const s = SCENARIOS.find((x) => x.id === id)!; expect(s.ritmo).toBe("PEA"); expect(s.causa).toBeTruthy(); }
  });
});
