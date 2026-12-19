import { describe, expect, it } from "vitest";
import { fonteAntiga, frases, verificar } from "../verificar";
describe("verificação de afirmações", () => {
  it("parte em frases e ignora títulos/tabelas", () => {
    expect(frases("## Título\n- **Adrenalina** 1 mg a cada 3 a 5 minutos [F1]. Amiodarona após o terceiro choque [F2].\n| a | b |")).toHaveLength(2);
  });
  it("classifica suporte por sobreposição de termos", () => {
    const r = verificar("Adrenalina 1 mg a cada 3-5 minutos durante a reanimação [F1]. O magnésio cura a fibrilhação sempre [F1]. Frase longa sem qualquer citação para verificar aqui.", [{ n: 1, texto: "Administrar adrenalina 1 mg cada 3–5 minutos durante a reanimação cardiopulmonar." }]);
    expect(r[0].estado).toBe("suportada"); expect(r[1].estado).toBe("fraca"); expect(r[2].estado).toBe("sem citação");
  });
  it("selo de atualidade", () => { expect(fonteAntiga(2015, 2026)).toBe(true); expect(fonteAntiga(2022, 2026)).toBe(false); expect(fonteAntiga(null)).toBe(false); });
});
