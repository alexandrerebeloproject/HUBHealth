import { describe, expect, it } from "vitest";
import { cenarioAleatorio, regenerarCenario, SCENARIOS, VARIANTES } from "../scenarios";

describe("regenerarCenario", () => {
  it("devolve sempre outro cenário do mesmo tipo e nunca pediátrico", () => {
    for (const sc of [...SCENARIOS, ...VARIANTES].filter((x) => !x.ped)) for (let seed = 0; seed < 30; seed++) {
      const n = regenerarCenario(sc, seed);
      expect(n.id).not.toBe(sc.id); expect(n.modo).toBe(sc.modo); expect(n.ped).toBeUndefined();
    }
  });
  it("no aleatório muda o ritmo ou a causa", () => {
    const a = cenarioAleatorio(123); const n = regenerarCenario(a, 456);
    expect(n.titulo !== a.titulo || n.causa !== a.causa).toBe(true);
  });
});
