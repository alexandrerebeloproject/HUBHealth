// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { candidatos, loadVersao, repor, saveVersao, versaoPadrao } from "../versao";

const d = (title: string, year: number | null, o: object = {}) => ({ title, path: `${title}.pdf`, year, type: "guideline", status: "ok", ...o });
describe("versão das guidelines", () => {
  beforeEach(() => localStorage.clear());
  it("deteta documentos de reanimação e ordena do mais recente", () => {
    const l = candidatos([d("ERC Guidelines Adult ALS", 2021), d("Guidelines ESC FA", 2024), d("ERC 2025 Advanced Life Support", 2025), d("Protocolo SAV INEM", null), d("Cardiac arrest review", 2023, { enabled: false }), d("Texto ERC ilegível", 2025, { status: "erro" })]);
    expect(l.map((x) => x.title)).toEqual(["ERC 2025 Advanced Life Support", "ERC Guidelines Adult ALS", "Protocolo SAV INEM"]);
  });
  it("guarda, lê e repõe a versão", () => {
    expect(loadVersao()).toEqual(versaoPadrao()); saveVersao({ ...versaoPadrao(), nome: "ERC 2025" }); expect(loadVersao().nome).toBe("ERC 2025");
    repor(); expect(loadVersao().nome).toBe(versaoPadrao().nome);
  });
});
