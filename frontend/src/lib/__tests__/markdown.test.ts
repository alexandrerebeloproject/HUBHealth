import { describe, it, expect } from "vitest";
import { parseMd, parseInline } from "../markdown";

describe("markdown", () => {
  it("negrito, itálico, código e links seguros", () => {
    const r = parseInline("**forte** e *itálico* e `cod` e [site](https://a.pt/x) e [mau](javascript:alert(1))");
    expect(r.map((x) => x.t)).toEqual(["b", "text", "i", "text", "code", "text", "a", "text"]);
    expect(JSON.stringify(r)).not.toContain('"href":"javascript');
  });
  it("citações [F9, F11, F12] viram chips", () => {
    expect(parseInline("texto [F9, F11, F12].").filter((x) => x.t === "cite").map((x: any) => x.n)).toEqual([9, 11, 12]);
    expect(parseInline("[F3]").length).toBe(1);
  });
  it("etiquetas FACTO/INFERÊNCIA/HIPÓTESE", () => {
    const r = parseInline("**FACTO / Definição clínica:** texto") as any[];
    expect(r[0].t).toBe("tag"); expect(r[0].k).toBe("FACTO");
    expect((parseInline("**HIPÓTESE / Fisiopatologia:**")[0] as any).k).toBe("HIPÓTESE");
  });
  it("o exemplo do print: lista com asteriscos", () => {
    const b = parseMd("Com base na literatura:\n\n*   **FACTO / Definição:** é uma síndrome [F11].\n*   **HIPÓTESE / Fisio:** central.\n* **FACTO / Diagnóstico:** clínico.");
    expect(b[0].t).toBe("p"); expect(b[1].t).toBe("ul"); expect((b[1] as any).items).toHaveLength(3);
    expect(JSON.stringify(b)).not.toContain("**");
  });
  it("títulos, listas numeradas, aninhadas, citação, tabela e código", () => {
    const b = parseMd("# Título\n\n1. um\n2. dois\n   - sub a\n   - sub b\n3. três\n\n> nota\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n```\ncódigo **não** formatar\n```");
    expect(b.map((x) => x.t)).toEqual(["h", "ol", "quote", "table", "code"]);
    const ol = b[1] as any; expect(ol.items).toHaveLength(3); expect(ol.items[1].filhos[0].items).toHaveLength(2);
    expect((b[3] as any).rows[0]).toHaveLength(2); expect((b[4] as any).v).toContain("**não**");
  });
  it("texto incompleto (streaming) não rebenta", () => {
    expect(() => parseMd("**FACTO / abc\n* item `aberto\n| a | b")).not.toThrow();
  });
  it("HTML cru fica como texto", () => {
    expect(JSON.stringify(parseInline("<img src=x onerror=alert(1)>"))).toContain("<img");
    expect(parseInline("<b>x</b>").every((x) => x.t === "text")).toBe(true);
  });
});
