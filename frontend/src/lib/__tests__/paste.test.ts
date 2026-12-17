import { describe, expect, it } from "vitest";
import { filesFromTransfer } from "../paste";

const f = (name: string, type: string) => new File(["x"], name, { type });
const dt = (files: File[]) => ({ files: files as any, items: [] as any });
describe("colar / arrastar", () => {
  it("print do ecrã (image.png) é renomeado", () => {
    const [a] = filesFromTransfer(dt([f("image.png", "image/png")]), new Date(2026, 0, 1, 14, 5, 9));
    expect(a.name).toBe("captura-140509.png"); expect(a.type).toBe("image/png");
  });
  it("vários prints ficam numerados", () => expect(filesFromTransfer(dt([f("image.png", "image/png"), f("image.png", "image/png")]), new Date(2026, 0, 1, 1, 2, 3)).map((x) => x.name)).toEqual(["captura-010203-1.png", "captura-010203-2.png"]));
  it("ficheiros com nome próprio mantêm-no; PDF aceite; outros tipos ignorados", () => {
    expect(filesFromTransfer(dt([f("ecg.jpg", "image/jpeg"), f("r.pdf", "application/pdf"), f("a.zip", "application/zip")])).map((x) => x.name)).toEqual(["ecg.jpg", "r.pdf"]);
  });
  it("lê de items quando files vem vazio", () => {
    const file = f("image.png", "image/png"); const r = filesFromTransfer({ files: [] as any, items: [{ kind: "file", getAsFile: () => file }] as any }, new Date(2026, 0, 1, 0, 0, 1));
    expect(r.length).toBe(1); expect(r[0].name).toBe("captura-000001.png");
  });
  it("texto puro: nada", () => expect(filesFromTransfer({ files: [] as any, items: [{ kind: "string", getAsFile: () => null }] as any })).toEqual([]));
});
