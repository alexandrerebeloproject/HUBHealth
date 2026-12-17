import { describe, expect, it } from "vitest";
import { geminiParts } from "../gemini";
import { hasImages, hasPdf, ollamaMessages } from "../ollama";

const img = { name: "ecg.png", mime: "image/png", data: "AAA" }, pdf = { name: "r.pdf", mime: "application/pdf", data: "BBB" };
describe("anexos", () => {
  it("gemini: texto + inlineData (imagem e PDF)", () => expect(geminiParts({ role: "user", content: "x", attachments: [img, pdf] })).toEqual([{ text: "x" }, { inlineData: { mimeType: "image/png", data: "AAA" } }, { inlineData: { mimeType: "application/pdf", data: "BBB" } }]));
  it("ollama: só imagens em base64", () => expect(ollamaMessages("sys", [{ role: "user", content: "x", attachments: [img, pdf] }])[1]).toEqual({ role: "user", content: "x", images: ["AAA"] }));
  it("deteta imagens e PDF", () => { expect(hasImages([{ role: "user", content: "", attachments: [img] }])).toBe(true); expect(hasPdf([{ role: "user", content: "", attachments: [img] }])).toBe(false); expect(hasPdf([{ role: "user", content: "", attachments: [pdf] }])).toBe(true); });
});
