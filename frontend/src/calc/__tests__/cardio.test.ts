import { describe, expect, it } from "vitest";
import { brugada, cha2ds2vasc, contraste, ecgLeitura, fick, hasBled, heart, hemodinamica, qtc, scai, tisdale } from "../cardio";

describe("CHA₂DS₂-VASc", () => {
  it("mulher de 80 com HTA e DM = 5 (VA 4)", () => { const r = cha2ds2vasc({ idade: 80, sexo: "F", has: true, dm: true }); expect(r.score).toBe(5); expect(r.interpretacao).toMatch(/sem sexo: 4/); });
  it("homem de 50 saudável = 0", () => { const r = cha2ds2vasc({ idade: 50, sexo: "M" }); expect(r.score).toBe(0); expect(r.alerta).toBe("baixo"); });
  it("AVC vale 2 e idade 65–74 vale 1", () => expect(cha2ds2vasc({ idade: 70, sexo: "M", avc: true }).score).toBe(3));
  it("sem idade", () => expect(cha2ds2vasc({}).erro).toBeTruthy());
});
describe("HAS-BLED", () => {
  it("conta fatores e idade >65", () => expect(hasBled({ idade: 70, has: true, farmacos: true }).score).toBe(3));
  it("≥3 alto", () => expect(hasBled({ idade: 70, has: true, farmacos: true }).alerta).toBe("alto"));
});
describe("QTc", () => {
  it("FC 60 → todos iguais ao QT", () => { const r = qtc({ qt: 400, fc: 60, sexo: "M" }); expect(r.score).toBe(400); expect(r.nivel).toBe("QTc normal"); });
  it("FC 75, QT 400: Bazett 447, Fridericia 431", () => { const r = qtc({ qt: 400, fc: 75, sexo: "M" }); expect(r.score).toBe(431); expect(r.detalhe).toContain("Bazett 447 ms"); });
  it("limiar por sexo", () => { expect(qtc({ qt: 455, fc: 60, sexo: "F" }).nivel).toBe("QTc normal"); expect(qtc({ qt: 455, fc: 60, sexo: "M" }).nivel).toBe("QTc prolongado"); });
  it("≥500 alto", () => expect(qtc({ qt: 510, fc: 60, sexo: "M" }).alerta).toBe("alto"));
});
describe("Tisdale", () => { it("soma e classifica", () => { const r = tisdale({ k: true, sepsis: true, ic: true, um: true, fem: true }); expect(r.score).toBe(2 + 3 + 3 + 3 + 1); expect(r.nivel).toBe("Risco alto"); }); it("vazio = baixo", () => expect(tisdale({}).nivel).toBe("Risco baixo")); });
describe("HEART", () => { it("soma", () => expect(heart({ historia: 2, ecg: 1, idade: 2, fatores: 1, troponina: 0 }).score).toBe(6)); it("incompleto", () => expect(heart({ historia: 1 }).erro).toBeTruthy()); it("baixo ≤3", () => expect(heart({ historia: 0, ecg: 0, idade: 1, fatores: 1, troponina: 0 }).alerta).toBe("baixo")); });
describe("Contraste", () => {
  it("MACD 5×peso/creat com teto 300", () => { expect(contraste({ idade: 70, peso: 70, creat: 1.5, sexo: "M" }).score).toBe(233); expect(contraste({ idade: 50, peso: 90, creat: 0.8, sexo: "M" }).score).toBe(300); });
  it("Cockcroft-Gault e razão", () => { const r = contraste({ idade: 70, peso: 70, creat: 1.5, sexo: "M", usado: 200 }); expect(r.detalhe![0]).toBe("ClCr (C-G) 45 mL/min"); expect(r.alerta).toBe("alto"); });
});
describe("Fick e hemodinâmica", () => {
  it("DC por Fick plausível (~5 L/min)", () => { const r = fick({ hb: 14, sa: 98, sv: 70, altura: 175, peso: 75 }); expect(r.score).toBeGreaterThan(4); expect(r.score).toBeLessThan(6); });
  it("SvO₂ ≥ SaO₂ dá erro", () => expect(fick({ hb: 14, sa: 70, sv: 80, altura: 175, peso: 75 }).erro).toBeTruthy());
  it("RVS = 80×(PAM−PVC)/DC; RVP em UW", () => {
    const r = hemodinamica({ pam: 90, pvc: 10, dc: 5, fc: 80, altura: 170, peso: 70, papm: 35, pcp: 15 });
    expect(r.detalhe).toContain("RVS 1280 dyn·s·cm⁻⁵"); expect(r.detalhe!.some((d) => d.startsWith("RVP 4 UW"))).toBe(true); expect(r.detalhe).toContain("Volume sistólico 63 mL (índice 34 mL/m²)");
  });
  it("choque: IC baixo + PAM baixa", () => expect(hemodinamica({ pam: 55, pvc: 12, dc: 2.5, fc: 100, altura: 170, peso: 70 }).alerta).toBe("alto"));
});
describe("SCAI", () => {
  it("precedência E > D > C > B > A", () => { expect(scai({ risco: true }).nivel).toBe("SCAI estádio A"); expect(scai({ risco: true, hipoperfusao: true }).nivel).toBe("SCAI estádio C"); expect(scai({ hipoperfusao: true, refratario: true }).nivel).toBe("SCAI estádio D"); expect(scai({ refratario: true, paragem: true }).nivel).toBe("SCAI estádio E"); });
  it("nada assinalado", () => expect(scai({}).erro).toBeTruthy());
});
describe("ECG sistemático", () => {
  it("FC>100 e QRS largo → TV até prova em contrário", () => { const r = ecgLeitura({ fc: 170, qrs: 150 }); expect(r.nivel).toBe("Taquicardia de QRS largo"); expect(r.alerta).toBe("alto"); });
  it("QRS estreito irregular sem P → FA", () => { const r = ecgLeitura({ fc: 130, qrs: 90, regular: "irregular", ondaP: "ausente" }); expect(r.detalhe!.join(" ")).toMatch(/FA/); });
  it("PR longo e QTc", () => { const r = ecgLeitura({ fc: 60, qrs: 90, pr: 240, qt: 520 }); expect(r.detalhe!.join(" ")).toMatch(/BAV de 1.º grau/); expect(r.alerta).toBe("alto"); });
  it("supra ST alerta", () => expect(ecgLeitura({ fc: 80, qrs: 90, st: "supra" }).alerta).toBe("alto"));
  it("incompleto", () => expect(ecgLeitura({ fc: 80 }).erro).toBeTruthy());
});
describe("Brugada/Vereckei", () => {
  it("qualquer critério → TV", () => { expect(brugada({ p3: true }).nivel).toBe("Favorece TV"); expect(brugada({ v2: true }).nivel).toBe("Favorece TV"); });
  it("nenhum → TSV possível", () => expect(brugada({}).nivel).toMatch(/TSV/));
});
