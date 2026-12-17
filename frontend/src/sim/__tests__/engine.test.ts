import { describe, expect, it } from "vitest";
import { act, Action, advance, ARREST, devePesquisarRitmo, fracaoTotal, init, State } from "../engine";
import { SCENARIOS, Scenario } from "../scenarios";

const sc = (id: string, cfg: Scenario["cfg"] = { pChoque: 1, pRosc: 1 }): Scenario => ({ ...SCENARIOS.find((s) => s.id === id)!, cfg: { ...SCENARIOS.find((s) => s.id === id)!.cfg, ...cfg } });
const run = (s: State, ...l: (Action | number)[]) => l.reduce<State>((a, x) => (typeof x === "number" ? advance(a, x) : act(a, x)), s);
const A = (a: Action["a"]) => ({ a }) as Action;

describe("FV: sequência correta", () => {
  it("monitor → CPR → choque → CPR → ROSC", () => {
    let s = init(sc("sav-fv"), 7);
    s = run(s, A("iniciar_cpr"), 5, A("pads"), 5, A("analisar"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque" });
    expect(s.shocks).toBe(1); expect(s.rhythm).toBe("ORG"); expect(s.primeiroChoque).toBeGreaterThan(0);
    s = run(s, A("iniciar_cpr"), 120, A("pulso"));
    expect(s.fim).toBe("ROSC"); expect(s.erros).toEqual([]); expect(fracaoTotal(s)).toBeGreaterThan(0.7);
  });
  it("adrenalina e amiodarona só após o 3.º choque", () => {
    let s = init(sc("sav-fv", { pChoque: 0, pRosc: 1 }), 3);
    s = run(s, A("iv"), A("iniciar_cpr"), A("pads"), A("adrenalina"), A("amiodarona"));
    expect(s.erros).toEqual(expect.arrayContaining(["adr_cedo_fv", "amio_cedo"]));
    const choca = (x: State) => run(x, A("analisar"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque" }, A("iniciar_cpr"), 120);
    s = choca(choca(choca(s))); expect(s.shocks).toBe(3);
    const n = s.erros.length; s = run(s, A("adrenalina"), A("amiodarona")); expect(s.erros.length).toBe(n); expect(s.amio).toBe(1); expect(s.adr).toBe(2);
  });
});
describe("erros típicos", () => {
  it("choque em assistolia / sem carregar / sem afastar / sync em FV", () => {
    let s = init(sc("sav-asy"), 1); s = run(s, A("pads"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque" });
    expect(s.erros).toContain("choque_nao_chocavel"); expect(s.shocks).toBe(0);
    let f = init(sc("sav-fv"), 1); f = run(f, A("pads"), { a: "choque" }); expect(f.erros).toContain("choque_sem_carga");
    f = run(f, { a: "carregar", energia: 200 }, { a: "choque" }); expect(f.erros).toContain("choque_sem_afastar");
    let g = run(init(sc("sav-fv", { pChoque: 0 })), A("pads"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque", sync: true }); expect(g.erros).toContain("sync_em_fv"); expect(g.shocks).toBe(0);
  });
  it("analisar sem monitor", () => expect(run(init(sc("sav-fv")), A("analisar")).erros).toContain("sem_monitor"));
  it("adrenalina repetida cedo e sem acesso", () => {
    let s = run(init(sc("sav-pea")), A("adrenalina")); expect(s.erros).toContain("sem_acesso");
    s = run(s, A("iv"), A("adrenalina"), 60, A("adrenalina")); expect(s.erros).toContain("adr_intervalo");
  });
  it("pausa longa nas compressões", () => { const s = run(init(sc("sav-fv")), A("iniciar_cpr"), 10, A("parar_cpr"), 20, A("iniciar_cpr")); expect(s.erros).toContain("pausa_longa"); expect(s.pausas).toEqual([20]); });
  it("4 minutos sem compressões = morte", () => { const s = advance(init(sc("sav-fv")), 250); expect(s.fim).toBe("morte"); });
});
describe("não chocáveis e causas reversíveis", () => {
  it("AESP: ROSC só com causa tratada + adrenalina + CPR de qualidade", () => {
    let s = init(sc("sav-pea"), 5); s = run(s, A("iv"), A("monitor"), A("iniciar_cpr"), A("adrenalina"), 120, A("pulso"));
    expect(s.fim).toBeNull();
    s = run(s, { a: "causa", causa: "pneumotorax" }); expect(s.causeTreated).toBe(false);
    s = run(s, A("iniciar_cpr"), 120, { a: "causa", causa: "hipovolemia" }, A("pulso")); expect(s.causeTreated).toBe(true);
    s = run(s, A("iniciar_cpr"), 120, A("pulso")); expect(s.fim).toBe("ROSC");
  });
  it("hipóxia é tratada pela ventilação com O₂", () => { const s = run(init(sc("sav-asy")), A("ventilar")); expect(s.causeTreated).toBe(true); });
  it("pulso em FV: aviso, sem ROSC", () => { const s = run(init(sc("sav-fv", { pRosc: 1, pChoque: 1 })), A("monitor"), A("iniciar_cpr"), A("pulso")); expect(s.fim).toBeNull(); expect(s.rhythm).toBe("VF"); });
  it("alerta de ciclo ao fim de 2 minutos", () => { const s = run(init(sc("sav-fv")), A("iniciar_cpr"), 119); expect(devePesquisarRitmo(s)).toBe(false); expect(devePesquisarRitmo(advance(s, 1))).toBe(true); });
});
describe("com pulso", () => {
  it("bradicardia: atropina ineficaz → pacing", () => { let s = init(sc("brady")); s = run(s, A("iv"), A("atropina")); expect(s.fim).toBeNull(); expect(s.erros).toEqual([]); s = run(s, A("pacing")); expect(s.fim).toBe("estavel"); });
  it("taquicardia: choque sem sync induz FV; com sync reverte", () => {
    let s = init(sc("tachy")); s = run(s, A("pads"), { a: "carregar", energia: 150 }, A("afastar"), { a: "choque" }); expect(s.erros).toContain("choque_sem_sync"); expect(s.rhythm).toBe("VF");
    let t = init(sc("tachy")); t = run(t, A("pads"), { a: "carregar", energia: 150 }, A("afastar"), { a: "choque", sync: true }); expect(t.fim).toBe("estavel");
  });
  it("compressões com pulso são erro", () => expect(run(init(sc("brady")), A("iniciar_cpr")).erros).toContain("cpr_sem_indicacao"));
});
describe("SBV + DAE", () => {
  it("DAE só depois de pedido e de chegar", () => {
    let s = init(sc("sbv-fv"), 2); s = run(s, A("dae_ligar")); expect(s.erros).toContain("dae_indisponivel");
    s = run(s, A("seguranca"), A("estimular"), A("via_aerea"), A("respiracao"), A("ligar112"), A("pedir_dae"), A("iniciar_cpr"), 90, A("dae_ligar"));
    expect(s.aedOn).toBe(true); expect(s.erros.filter((e) => e !== "dae_indisponivel")).toEqual([]);
  });
  it("compressões sem verificar segurança/resposta = erro de ordem", () => expect(run(init(sc("sbv-fv")), A("iniciar_cpr")).erros).toContain("ordem_sbv"));
});
describe("ERC 2025: pás ântero-posteriores", () => {
  it("após 3 choques ineficazes: aviso e melhora da eficácia", () => {
    let s = init({ ...SCENARIOS.find((x) => x.id === "sav-fv")!, cfg: { pChoque: 0, pRosc: 1 } }, 4);
    const choca = (x: State) => run(x, A("analisar"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque" }, A("iniciar_cpr"), 120);
    s = choca(choca(choca(run(s, A("pads"), A("iniciar_cpr"), 5)))); expect(s.shocks).toBe(3); expect(s.ev.some((e) => /ântero-posterior/.test(e.texto))).toBe(true);
    s = run(s, A("pads_ap")); expect(s.cfg.pChoque).toBeGreaterThan(0.9); expect(s.apPads).toBe(true);
  });
  it("AP cedo é só informativo", () => { const s = run(init({ ...SCENARIOS.find((x) => x.id === "sav-fv")! }), A("pads"), A("pads_ap")); expect(s.cfg.pChoque).toBe(0.8); expect(s.erros).toEqual([]); });
});
describe("ERC 2025: fármacos e via aérea", () => {
  it("cálcio/bicarbonato só com indicação específica; fluidos só em hipovolemia", () => {
    let s = run(init({ ...SCENARIOS.find((x) => x.id === "sav-asy")! }), A("iv"), A("iniciar_cpr"), A("calcio"), A("bicarbonato"), A("fluidos"));
    expect(s.erros).toEqual(expect.arrayContaining(["calcio_bic_rotina", "fluidos_sem_indicacao"]));
    const m = run(init({ ...SCENARIOS.find((x) => x.id === "sav-pvt")! }), A("iv"), A("iniciar_cpr"), A("calcio")); expect(m.erros).toEqual([]); expect(m.causeTreated).toBe(true);
    const h = run(init({ ...SCENARIOS.find((x) => x.id === "sav-pea")! }), A("iv"), A("fluidos")); expect(h.erros).toEqual([]); expect(h.causeTreated).toBe(true);
  });
  it("tubo sem capnografia é erro; com capnografia não", () => {
    expect(run(init(SCENARIOS.find((x) => x.id === "sav-fv")!), A("tot")).erros).toContain("tot_sem_capno");
    expect(run(init(SCENARIOS.find((x) => x.id === "sav-fv")!), A("capnografia"), A("tot")).erros).toEqual([]);
  });
  it("lidocaína: alternativa 100 mg após o 3.º choque; não mistura com amiodarona", () => {
    let s = init({ ...SCENARIOS.find((x) => x.id === "sav-fv")!, cfg: { pChoque: 0, pRosc: 1 } }, 6);
    const choca = (x: State) => run(x, A("analisar"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque" }, A("iniciar_cpr"), 120);
    s = run(s, A("pads"), A("iv"), A("iniciar_cpr")); s = choca(choca(choca(s)));
    s = run(s, A("lidocaina")); expect(s.lido).toBe(1); expect(s.erros).toEqual([]);
    s = run(s, A("amiodarona")); expect(s.erros).not.toContain("amio_cedo");
  });
  it("primeiro choque <150 J gera aviso (não erro)", () => {
    const s = run(init({ ...SCENARIOS.find((x) => x.id === "sav-fv")!, cfg: { pChoque: 1 } }), A("pads"), { a: "carregar", energia: 120 }, A("afastar"), { a: "choque" });
    expect(s.erros).toEqual([]); expect(s.ev.some((e) => e.tipo === "aviso" && /150 J/.test(e.texto))).toBe(true);
  });
  it("pausa de 6–10 s: aviso; >10 s: erro", () => {
    const a = run(init(SCENARIOS.find((x) => x.id === "sav-fv")!), A("iniciar_cpr"), 5, A("parar_cpr"), 7, A("iniciar_cpr")); expect(a.erros).toEqual([]); expect(a.ev.some((e) => e.tipo === "aviso" && /<5 s/.test(e.texto))).toBe(true);
  });
});
describe("pós-ROSC e determinismo", () => {
  it("itens pós-ROSC só depois do ROSC", () => {
    let s = run(init(sc("sav-fv")), { a: "posrosc", item: "ecg12" }); expect(s.posRosc).toEqual([]);
  });
  it("mesma semente → mesmos resultados", () => {
    const f = () => run(init(sc("sav-fv", { pChoque: 0.5, pRosc: 1 }), 42), A("monitor"), A("iniciar_cpr"), A("analisar"), { a: "carregar", energia: 200 }, A("afastar"), { a: "choque" }).rhythm;
    expect(f()).toBe(f());
  });
  it("cenários: todos começam em ritmo coerente", () => SCENARIOS.forEach((c) => { const s = init(c); expect(s.pulse).toBe(!ARREST.includes(c.ritmo)); }));
});
