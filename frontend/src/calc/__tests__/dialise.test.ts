import { describe, expect, it } from "vitest";
import { acesso, calcioCorrigido, ckdepi, dosecrrt, kdigoAki, ktv, peritonite, potassio, ultrafiltracao } from "../dialise";

describe("Kt/V e URR", () => {
  it("Daugirdas II: R=0,3, 4 h, UF 2,4 L, 70 kg → 1,42; URR 70%", () => { const r = ktv({ pre: 100, pos: 30, horas: 4, uf: 2.4, peso: 70 }); expect(r.score).toBe(1.42); expect(r.detalhe![0]).toBe("URR 70%"); expect(r.alerta).toBe("baixo"); });
  it("dose insuficiente", () => { const r = ktv({ pre: 100, pos: 50, horas: 3, uf: 1, peso: 70 }); expect(r.score!).toBeLessThan(1.2); expect(r.alerta).toBe("alto"); });
  it("erros", () => { expect(ktv({ pre: 50, pos: 60, horas: 4, uf: 2, peso: 70 }).erro).toBeTruthy(); expect(ktv({}).erro).toBeTruthy(); });
});
describe("Ganho e taxa de UF", () => {
  it("3,5 kg em 70 kg = 5%; 12,5 mL/kg/h", () => { const r = ultrafiltracao({ seco: 70, pre: 73.5, horas: 4 }); expect(r.score).toBe(5); expect(r.detalhe!.join(" ")).toMatch(/12,5|12\.5/); expect(r.nivel).toBe("Ganho elevado"); });
  it("taxa >13 → alto", () => expect(ultrafiltracao({ seco: 70, pre: 73, uf: 3.5, horas: 3.5 }).alerta).toBe("alto"));
  it("normal", () => expect(ultrafiltracao({ seco: 70, pre: 71.5, horas: 4 }).alerta).toBe("baixo"));
});
describe("CRRT", () => {
  it("2100 mL/h, 70 kg = 30 mL/kg/h prescritos; 20 h → 25 entregues", () => { const r = dosecrrt({ peso: 70, efluente: 2100, horas: 20 }); expect(r.score).toBe(25); expect(r.alerta).toBe("baixo"); });
  it("abaixo de 20", () => expect(dosecrrt({ peso: 80, efluente: 1600, horas: 18 }).alerta).toBe("alto"));
});
describe("CKD-EPI 2021", () => {
  it("homem 50 anos, Cr 1,0 → 92", () => expect(ckdepi({ creat: 1, idade: 50, sexo: "M" }).score).toBe(92));
  it("mulher 40 anos, Cr 0,7 → 112", () => expect(ckdepi({ creat: 0.7, idade: 40, sexo: "F" }).score).toBe(112));
  it("TFG baixa → G5", () => expect(ckdepi({ creat: 6, idade: 70, sexo: "M" }).nivel).toMatch(/G5/));
});
describe("AKI KDIGO", () => {
  it("creatinina ×2,1 = estádio 2", () => expect(kdigoAki({ base: 1, atual: 2.1 }).score).toBe(2));
  it("×3 ou ≥4 = estádio 3", () => { expect(kdigoAki({ base: 1, atual: 3.2 }).score).toBe(3); expect(kdigoAki({ base: 3.5, atual: 4.2 }).score).toBe(3); });
  it("subida ≥0,3 em 48 h = estádio 1", () => expect(kdigoAki({ subida: 0.3 }).score).toBe(1));
  it("diurese: <0,5 por 12 h = 2; anúria 12 h = 3; TSR = 3", () => { expect(kdigoAki({ diurese: 0.4, horasDiurese: 12 }).score).toBe(2); expect(kdigoAki({ diurese: 0, horasDiurese: 12 }).score).toBe(3); expect(kdigoAki({ trs: true }).score).toBe(3); });
  it("sem critérios / sem dados", () => { expect(kdigoAki({ base: 1, atual: 1.1 }).nivel).toBe("Sem critérios KDIGO"); expect(kdigoAki({}).erro).toBeTruthy(); });
});
describe("Potássio", () => {
  it("classes", () => { expect(potassio({ k: 4.2 }).nivel).toBe("Normal"); expect(potassio({ k: 6.7 }).nivel).toBe("Hipercaliemia grave"); expect(potassio({ k: 2.3 }).alerta).toBe("alto"); expect(potassio({ k: 3.2 }).nivel).toBe("Hipocaliemia ligeira"); });
  it("alterações no ECG tornam alto mesmo com K 5,5", () => expect(potassio({ k: 5.5, ecg: true }).alerta).toBe("alto"));
});
describe("Cálcio corrigido", () => it("2,0 mmol/L com albumina 30 g/L → 2,2", () => expect(calcioCorrigido({ ca: 2, alb: 30 }).score).toBe(2.2)));
describe("Acesso e peritonite", () => {
  it("FAV sem frémito → alto; só hemostase → moderado; nada → baixo", () => { expect(acesso({ thrill: true }).alerta).toBe("alto"); expect(acesso({ hemostase: true }).alerta).toBe("moderado"); expect(acesso({}).alerta).toBe("baixo"); });
  it("peritonite com ≥2 critérios", () => { expect(peritonite({ sintomas: true, efluente: true }).alerta).toBe("alto"); expect(peritonite({ sintomas: true }).alerta).toBe("moderado"); });
});
