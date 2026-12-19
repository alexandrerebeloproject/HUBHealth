import { describe, expect, it } from "vitest";
import { fazerRota, lerRota, rotaDoPerfil } from "../rota";

describe("rotas", () => {
  it("lê e escreve", () => {
    expect(lerRota("#/cardio/2")).toEqual({ section: "cardio", sub: 2 });
    expect(lerRota("#/biblioteca")).toEqual({ section: "biblioteca", sub: 0 });
    expect(lerRota("")).toEqual({ section: "home", sub: 0 });
    expect(lerRota("#/xpto/3")).toEqual({ section: "home", sub: 0 });
    expect(lerRota("#/quiz/abc")).toEqual({ section: "home", sub: 0 });
    expect(fazerRota({ section: "geral", sub: 0 })).toBe("#/geral");
    expect(fazerRota({ section: "cardio", sub: 3 })).toBe("#/cardio/3");
    expect(lerRota(fazerRota({ section: "memoria", sub: 1 }))).toEqual({ section: "memoria", sub: 1 });
  });
  it("perfil → rota", () => {
    expect(rotaDoPerfil("cardio-1")).toEqual({ section: "cardio", sub: 1 });
    expect(rotaDoPerfil("dialise")).toEqual({ section: "dialise", sub: 0 });
  });
});
