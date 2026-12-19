// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { alternarFavorito, favoritos, historico, registar } from "../historico";

describe("favoritos e histórico", () => {
  beforeEach(() => localStorage.clear());
  it("alterna favoritos", () => { alternarFavorito("news2"); expect(favoritos()).toEqual(["news2"]); alternarFavorito("news2"); expect(favoritos()).toEqual([]); });
  it("histórico sem repetidos seguidos e limitado", () => {
    registar({ id: "a", nome: "A", resumo: "A: 1" }); registar({ id: "a", nome: "A", resumo: "A: 1" });
    expect(historico()).toHaveLength(1);
    for (let i = 0; i < 40; i++) registar({ id: "a", nome: "A", resumo: `A: ${i + 2}` });
    expect(historico()).toHaveLength(25); expect(historico()[0].resumo).toBe("A: 41");
  });
});
