import { describe, expect, it } from "vitest";
import { parseEcgJson } from "../ecgExtract";
describe("parseEcgJson", () => {
  it("lê JSON dentro de ``` e converte valores", () => {
    const r = parseEcgJson('```json\n{"fc":"72.4","regular":"regular","ondaP":"presente","pr_ms":160,"qrs_ms":90,"qt_ms":400,"eixo":"normal","st":"supra","observacoes":["ST elevado em V2-V4"],"ilegiveis":["qt"]}\n```')!;
    expect(r.campos).toMatchObject({ fc: "72", pr: "160", qrs: "90", qt: "400", st: "supra" }); expect(r.observacoes).toEqual(["ST elevado em V2-V4"]); expect(r.ilegiveis).toEqual(["qt"]);
  });
  it("null, negativos e valores inválidos ficam vazios; enums inválidos → defeito", () => {
    const r = parseEcgJson('{"fc":null,"pr_ms":-5,"qrs_ms":"abc","eixo":"estranho","st":"x"}')!; expect(r.campos.fc).toBe(""); expect(r.campos.pr).toBe(""); expect(r.campos.qrs).toBe(""); expect(r.campos.eixo).toBe("normal"); expect(r.campos.st).toBe("normal");
  });
  it("texto sem JSON → null", () => { expect(parseEcgJson("não consigo")).toBeNull(); expect(parseEcgJson("{inválido")).toBeNull(); });
});
