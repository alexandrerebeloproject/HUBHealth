import { describe, expect, it } from "vitest";
import { debrief } from "../debrief";
import { ecgSample, vitais } from "../ecg";
import { act, Action, advance, init, State } from "../engine";
import { SCENARIOS, cenarioAleatorio } from "../scenarios";

const A = (a: Action["a"]) => ({ a }) as Action;
const run = (s: State, ...l: (Action | number)[]) => l.reduce<State>((a, x) => (typeof x === "number" ? advance(a, x) : act(a, x)), s);
const fv = () => ({ ...SCENARIOS.find((s) => s.id === "sav-fv")!, cfg: { pChoque: 1, pRosc: 1 } });

describe("debriefing", () => {
  it("sessão ideal: pontuação alta, sem erros, métricas ok", () => {
    let s = init(fv(), 9); s = run(s, A("chamar_ajuda"), A("iniciar_cpr"), 5, A("pads"), A("iv"), 5, A("analisar"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque" }, A("iniciar_cpr"), 120, A("pulso"));
    expect(s.fim).toBe("ROSC"); const d = debrief(s); expect(d.erros).toEqual([]); expect(d.pontos).toBeGreaterThanOrEqual(85); expect(d.metricas.find((m) => m.nome.includes("1.º choque"))!.ok).toBe(true);
  });
  it("sessão fraca: erros penalizam e causa oculta é revelada", () => {
    let s = init({ ...SCENARIOS.find((x) => x.id === "sav-asy")!, cfg: { pChoque: 1, pRosc: 1 } }, 2); s = run(s, A("pads"), { a: "carregar", energia: 200 }, { a: "choque" }, 250);
    const d = debrief(s); expect(s.fim).toBe("morte"); expect(d.pontos).toBeLessThan(50); expect(d.erros.map((e) => e.codigo)).toEqual(expect.arrayContaining(["choque_nao_chocavel", "sem_fluxo"])); expect(d.causa).toMatch(/Hipóxia/);
  });
});
describe("ECG e vitais", () => {
  it("amostras finitas e limitadas; assistolia quase plana; FV ≠ plana", () => {
    for (const r of ["VF", "pVT", "ASY", "PEA", "BRADI", "TACHI", "ORG", "SINUS"] as const) for (let t = 0; t < 5; t += 0.01) { const v = ecgSample(r, t, false); expect(Number.isFinite(v)).toBe(true); expect(Math.abs(v)).toBeLessThan(2); }
    const max = (r: "ASY" | "VF") => Math.max(...Array.from({ length: 300 }, (_, i) => Math.abs(ecgSample(r, i / 100)))); expect(max("ASY")).toBeLessThan(0.1); expect(max("VF")).toBeGreaterThan(0.3);
  });
  it("sem monitor, sem vitais; com monitor FV sem FC; EtCO₂ só com capnografia", () => {
    let s = init(fv()); expect(vitais(s).fc).toBeNull(); s = run(s, A("monitor")); expect(vitais(s).fc).toBeNull(); expect(vitais(s).etco2).toBeNull();
    s = run(s, A("capnografia"), A("iniciar_cpr")); expect(vitais(s).etco2).toBe(12);
  });
  it("cenário aleatório é válido e reprodutível", () => { const a = cenarioAleatorio(5), b = cenarioAleatorio(5); expect(a).toEqual(b); expect(a.causa).toBeTruthy(); });
});
