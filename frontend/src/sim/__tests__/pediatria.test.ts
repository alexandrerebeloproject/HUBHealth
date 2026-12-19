import { describe, expect, it } from "vitest";
import { act, advance, init, State } from "../engine";
import { SCENARIOS, pedDoses } from "../scenarios";
import { debrief, relatorioMd } from "../debrief";

const sc = (id: string) => SCENARIOS.find((x) => x.id === id)!;
const run = (s: State, ...a: Parameters<typeof act>[1][]) => a.reduce((x, y) => act(x, y), s);

describe("simulação pediátrica", () => {
  it("doses por peso com máximo do adulto", () => {
    expect(pedDoses(16)).toMatchObject({ energia: 64, adrenalina: 160, amiodarona: 80, fluidos: 160 });
    expect(pedDoses(120)).toMatchObject({ adrenalina: 1000, amiodarona: 300, energiaMax: 360, energia: 360 });
  });
  it("SBV lactente: compressões sem 5 insuflações é erro", () => {
    let s = init(sc("ped-sbv-lactente"), 3);
    s = run(s, { a: "seguranca" }, { a: "estimular" }, { a: "via_aerea" }, { a: "respiracao" }, { a: "iniciar_cpr" });
    expect(s.erros).toContain("ordem_sbv_ped");
    let b = init(sc("ped-sbv-lactente"), 3);
    b = run(b, { a: "seguranca" }, { a: "estimular" }, { a: "via_aerea" }, { a: "respiracao" }, { a: "resgate" }, { a: "iniciar_cpr" });
    expect(b.erros).toEqual([]); expect(b.ev.some((e) => /15:2/.test(e.texto))).toBe(true);
  });
  it("FV pediátrica: energia e fármacos por peso", () => {
    let s = init(sc("ped-sav-fv"), 5);
    s = run(s, { a: "monitor" }, { a: "pads" }, { a: "iniciar_cpr" }, { a: "carregar", energia: 360 });
    expect(s.erros).toContain("energia_ped");
    s = run(s, { a: "carregar", energia: 100 }, { a: "afastar" }, { a: "choque" });
    s = run(s, { a: "iv" }); s.shocks = 3; s.rhythm = "VF"; s = act(s, { a: "adrenalina" });
    expect(s.ev[s.ev.length - 1].texto).toContain("260 µg"); s = act(s, { a: "amiodarona" }); expect(s.ev[s.ev.length - 1].texto).toContain("130 mg");
  });
  it("bradicardia pediátrica: ventilar resolve; atropina é erro", () => {
    let s = init(sc("ped-brady"), 1); s = act(s, { a: "atropina" }); expect(s.erros).toContain("atropina_ped");
    s = act(s, { a: "ventilar" }); expect(s.fim).toBe("estavel");
  });
  it("relatório de debriefing inclui métricas e cronologia", () => {
    let s = init(sc("ped-sav-asy"), 2); s = run(s, { a: "iniciar_cpr" }); s = advance(s, 30); s = act(s, { a: "concluir" });
    const md = relatorioMd(s, debrief(s), "Equipa B");
    expect(md).toContain("# Relatório de debriefing"); expect(md).toContain("Equipa B"); expect(md).toContain("16 kg"); expect(md).toContain("## Cronologia");
  });
});
