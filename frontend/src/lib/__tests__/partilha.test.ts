// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { codificarPartilha, codigoDeHash, descodificarPartilha } from "../partilha";
import { primeiroCampo } from "../modelos";
describe("partilha por ligação", () => {
  it("ida e volta, com desidentificação", () => {
    const r = codificarPartilha({ title: "Caso", profile: "geral", messages: [{ role: "user", content: "Sr. João Silva, processo 123456, dor torácica" }, { role: "assistant", content: "Fazer ECG [F1].", sources: [{ n: 1, title: "ESC 2023", year: 2023 }] }] });
    const cod = codigoDeHash(new URL(r.url).hash)!; const p = descodificarPartilha(cod)!;
    expect(p.msgs[0].c).not.toMatch(/João|123456/); expect(p.msgs[1].f?.[0].t).toBe("ESC 2023"); expect(r.excede).toBe(false);
    expect(descodificarPartilha("lixo")).toBeNull();
  });
  it("modelos: encontra o primeiro campo", () => { expect(primeiroCampo("Doente de [idade] anos")).toEqual([10, 17]); expect(primeiroCampo("sem campos")).toBeNull(); });
});
