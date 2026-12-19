import { describe, expect, it } from "vitest";
import { certeza, fichaDeIA, fichaMd, fichaVazia, robGlobal } from "../grade";

describe("leitura crítica", () => {
  it("RoB global segue a regra do pior domínio", () => {
    const f = fichaVazia("RCT");
    expect(robGlobal(f)).toBe("");
    f.rob = { rand: "baixo", desvios: "baixo", perdas: "baixo", medicao: "baixo", selecao: "baixo" }; expect(robGlobal(f)).toBe("baixo");
    f.rob.perdas = "algumas"; expect(robGlobal(f)).toBe("algumas");
    f.rob.medicao = "alto"; expect(robGlobal(f)).toBe("alto");
  });
  it("GRADE: RCT desce, observacional pode subir, limites", () => {
    const r = fichaVazia("RCT"); expect(certeza(r)).toBe("alta");
    r.desce = { vies: 1, imprecisao: 1 }; expect(certeza(r)).toBe("baixa");
    r.desce = { vies: 2, imprecisao: 2 }; expect(certeza(r)).toBe("muito baixa");
    const o = fichaVazia("observacional"); expect(certeza(o)).toBe("baixa");
    o.sobe = { efeito: 2 }; expect(certeza(o)).toBe("alta");
    r.sobe = { efeito: 2 }; r.desce = {}; expect(certeza(r)).toBe("alta");
  });
  it("aceita a extração da IA com validação", () => {
    const f = fichaDeIA({ desenho: "observacional", P: "Adultos em HD", n: 120, lixo: 1 }, fichaVazia());
    expect(f).toMatchObject({ desenho: "observacional", P: "Adultos em HD", n: "120", ia: true });
    expect(fichaDeIA({ desenho: "xpto" }, fichaVazia("RCT")).desenho).toBe("RCT");
    expect(fichaMd("T", f)).toContain("confirmar no texto integral");
  });
});
