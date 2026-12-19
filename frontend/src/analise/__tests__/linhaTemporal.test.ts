import { describe, expect, it } from "vitest";
import { alertas, lerTempo, lerTexto, serie } from "../linhaTemporal";

describe("linha temporal", () => {
  it("lê vários formatos de data", () => {
    expect(lerTempo("12/03 08:30 Cr 1.2", 2025, null)?.t).toBe(Date.UTC(2025, 2, 12, 8, 30));
    expect(lerTempo("2025-03-12 Cr 1", 2025, null)?.t).toBe(Date.UTC(2025, 2, 12));
    expect(lerTempo("D2 K 5", 2025, null)?.rotulo).toBe("D2");
    expect(lerTempo("Cr 1.2", 2025, null)).toBeNull();
  });
  it("extrai analitos com sinónimos e converte unidades", () => {
    const p = lerTexto("12/03 Creatinina 106 K+ 5,1 Hb 102\n13/03 cr: 2.0 hb 9.5", 2025);
    expect(serie(p, "cr").map((x) => x.v)).toEqual([1.2, 2]);
    expect(serie(p, "hb").map((x) => x.v)).toEqual([10.2, 9.5]);
    expect(serie(p, "k")[0].v).toBe(5.1);
  });
  it("KDIGO: subida ≥ 0,3 em 48 h e estádio por razão", () => {
    expect(alertas(lerTexto("01/01 Cr 1.0\n02/01 Cr 1.35", 2025))[0].texto).toContain("estádio 1");
    expect(alertas(lerTexto("01/01 Cr 1.0\n03/01 Cr 2.1", 2025)).find((a) => a.analito === "cr")?.texto).toContain("estádio 2");
    expect(alertas(lerTexto("01/01 Cr 1.0\n10/01 Cr 1.25", 2025)).filter((a) => a.analito === "cr")).toHaveLength(0);
  });
  it("sódio corrigido depressa, Hb a descer e troponina", () => {
    const a = alertas(lerTexto("01/01 08:00 Na 118 Hb 11 trop 10\n01/01 10:00 trop 40\n02/01 06:00 Na 130 Hb 8.6", 2025));
    const t = a.map((x) => x.texto).join("|");
    expect(t).toContain("correção demasiado rápida"); expect(t).toContain("excluir hemorragia"); expect(t).toContain("Troponina 10 → 40"); expect(t).toContain("disnatrémia grave");
  });
});
