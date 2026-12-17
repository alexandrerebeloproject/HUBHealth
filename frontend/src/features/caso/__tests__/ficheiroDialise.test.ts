import { describe, expect, it } from "vitest";
import { promptFicheiro, TIPOS_DIALISE } from "../ficheiroCardio";
describe("prompts de ficheiros de diálise", () => it("todos os tipos têm instrução específica", () => TIPOS_DIALISE.forEach((t) => { const p = promptFicheiro(t, ""); expect(p).toMatch(/DESCREVE/); expect(p).toMatch(/Tipo:/); })));
