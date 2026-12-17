import { describe, expect, it } from "vitest";
import { braden, curb65, dor, glasgow, morse, news2, qsofa, sofa, wellsPE } from "../calculators";

describe("NEWS2", () => {
  it("normal = 0", () => expect(news2({ fr: 16, spo2: 98, oxigenio: false, tas: 120, fc: 70, consciencia: "A", temp: 37 }).score).toBe(0));
  it("doente grave = ≥7", () => { const r = news2({ fr: 26, spo2: 90, oxigenio: true, tas: 85, fc: 135, consciencia: "U", temp: 39.5 }); expect(r.score).toBe(3 + 3 + 2 + 3 + 3 + 3 + 2); expect(r.alerta).toBe("alto"); });
  it("parâmetro isolado = 3 sinaliza", () => { const r = news2({ fr: 8, spo2: 97, oxigenio: false, tas: 120, fc: 70, consciencia: "A", temp: 37 }); expect(r.score).toBe(3); expect(r.nivel).toMatch(/isolado/); });
  it("limites exatos", () => { expect(news2({ fr: 21, spo2: 96, oxigenio: false, tas: 111, fc: 91, consciencia: "A", temp: 38.1 }).score).toBe(2 + 0 + 0 + 0 + 1 + 0 + 1); });
  it("escala 2: 94% em O2 = 1; 90% = 0", () => {
    const base = { fr: 16, oxigenio: true, tas: 120, fc: 70, consciencia: "A", temp: 37, escala2: true };
    expect(news2({ ...base, spo2: 94 }).score).toBe(1 + 2); expect(news2({ ...base, spo2: 90 }).score).toBe(0 + 2); expect(news2({ ...base, spo2: 97 }).score).toBe(3 + 2);
  });
  it("incompleto", () => expect(news2({ fr: 16 }).erro).toBeTruthy());
});
describe("qSOFA", () => {
  it("2 critérios", () => { const r = qsofa({ fr: 24, tas: 95, alteracao: false }); expect(r.score).toBe(2); expect(r.alerta).toBe("alto"); });
  it("0 critérios", () => expect(qsofa({ fr: 18, tas: 120, alteracao: false }).score).toBe(0));
});
describe("SOFA", () => {
  const ok = { pf: 450, plaquetas: 200, bilirrubina: 0.8, pam: 80, gcs: 15, creatinina: 0.9, vasopressor: 0 };
  it("normal = 0", () => expect(sofa(ok).score).toBe(0));
  it("resp 3 só com ventilação", () => { expect(sofa({ ...ok, pf: 150 }).detalhe).toContain("Respiratório: 2"); expect(sofa({ ...ok, pf: 150, ventilado: true }).detalhe).toContain("Respiratório: 3"); });
  it("choque + disfunções", () => { const r = sofa({ pf: 90, ventilado: true, plaquetas: 40, bilirrubina: 7, pam: 55, vasopressor: 4, gcs: 8, creatinina: 4, diurese: 150 }); expect(r.score).toBe(4 + 3 + 3 + 4 + 3 + 4); });
  it("PAM <70 sem vasopressor = 1", () => expect(sofa({ ...ok, pam: 65 }).detalhe).toContain("Cardiovascular: 1"));
  it("diurese reduz/agrava renal", () => { expect(sofa({ ...ok, diurese: 400 }).detalhe).toContain("Renal: 3"); expect(sofa({ ...ok, diurese: 100 }).detalhe).toContain("Renal: 4"); });
});
describe("CURB-65", () => {
  it("todos", () => expect(curb65({ confusao: true, ureia: 9, fr: 32, tas: 85, tad: 50, idade: 80 }).score).toBe(5));
  it("nenhum", () => expect(curb65({ confusao: false, ureia: 5, fr: 20, tas: 120, tad: 80, idade: 50 }).score).toBe(0));
  it("só idade e TAD", () => expect(curb65({ confusao: false, ureia: 5, fr: 20, tas: 120, tad: 60, idade: 65 }).score).toBe(2));
});
describe("Wells EP", () => {
  it("baixa", () => expect(wellsPE({}).nivel).toMatch(/baixa · EP improvável/));
  it("5 = moderada, EP provável (2 níveis)", () => { const r = wellsPE({ fc100: true, previo: true, hemoptise: true, neoplasia: true }); expect(r.score).toBe(5); expect(r.nivel).toMatch(/moderada · EP provável/); });
  it("alta >6", () => expect(wellsPE({ tvp: true, ep_provavel: true, fc100: true }).score).toBe(7.5));
});
describe("Glasgow", () => { it("3 e 15", () => { expect(glasgow({ ocular: 1, verbal: 1, motora: 1 }).score).toBe(3); expect(glasgow({ ocular: 4, verbal: 5, motora: 6 }).nivel).toBe("Ligeiro"); }); it("grave ≤8", () => expect(glasgow({ ocular: 2, verbal: 2, motora: 4 }).nivel).toBe("Grave")); });
describe("Braden", () => {
  it("23 sem risco", () => expect(braden({ perceção: 4, humidade: 4, atividade: 4, mobilidade: 4, nutricao: 4, friccao: 3 }).nivel).toBe("Sem risco"));
  it("6 risco muito elevado", () => expect(braden({ perceção: 1, humidade: 1, atividade: 1, mobilidade: 1, nutricao: 1, friccao: 1 })).toMatchObject({ score: 6, nivel: "Risco muito elevado" }));
  it("limite 18 baixo / 19 sem risco", () => { expect(braden({ perceção: 4, humidade: 4, atividade: 3, mobilidade: 4, nutricao: 3, friccao: 1 }).score).toBe(19); expect(braden({ perceção: 3, humidade: 4, atividade: 3, mobilidade: 4, nutricao: 3, friccao: 1 }).nivel).toBe("Risco baixo"); });
});
describe("Morse", () => {
  it("45 = alto", () => expect(morse({ historia: 25, diagnostico: 0, auxiliar: 0, iv: 20, marcha: 0, mental: 0 }).alerta).toBe("alto"));
  it("máximo 125", () => expect(morse({ historia: 25, diagnostico: 15, auxiliar: 30, iv: 20, marcha: 20, mental: 15 }).score).toBe(125));
  it("0", () => expect(morse({ historia: 0, diagnostico: 0, auxiliar: 0, iv: 0, marcha: 0, mental: 0 }).nivel).toBe("Sem risco"));
});
describe("Dor", () => { it("categorias", () => { expect(dor({ nrs: 2 }).nivel).toBe("Dor ligeira"); expect(dor({ nrs: 8 }).alerta).toBe("alto"); expect(dor({ nrs: 11 }).erro).toBeTruthy(); }); });
