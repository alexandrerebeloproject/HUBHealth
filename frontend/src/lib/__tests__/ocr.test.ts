import { describe, expect, it } from "vitest";
import { limparOcr } from "../ocr";

describe("limpeza do OCR", () => {
  it("junta hífens e normaliza espaços", () => {
    expect(limparOcr("Insufi-\nciência   cardíaca \n\n\n\nFE 35 %  ")).toBe("Insuficiência cardíaca\n\nFE 35 %");
  });
});
