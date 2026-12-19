import { describe, expect, it } from "vitest";
import { conversaParaMd, ordenarFiltrar } from "../conversaMd";
import { Conversation } from "../store";

const c = (id: string, title: string, updated: number, pinned = false, txt = ""): Conversation => ({ id, profile: "geral", title, updated, pinned, messages: [{ role: "user", content: txt || title }] });

describe("conversas", () => {
  it("exporta para Markdown com fontes", () => {
    const md = conversaParaMd({ id: "1", profile: "geral", title: "Teste", updated: 0, messages: [{ role: "user", content: "P?" }, { role: "assistant", content: "R [F1]", sources: [{ n: 1, title: "Artigo", year: 2024, page: 3, path: "a.pdf", doi: "10.1/x", type: "artigo" }] }] }, "Consulta Geral");
    expect(md).toContain("# Teste"); expect(md).toContain("## Pergunta"); expect(md).toContain("[F1] Artigo (2024), p. 3 — doi:10.1/x");
  });
  it("fixadas primeiro e filtro sem acentos", () => {
    const l = [c("a", "Antiga", 1, true), c("b", "Recente", 5), c("c", "Hipercaliémia", 3)];
    expect(ordenarFiltrar(l, "").map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(ordenarFiltrar(l, "hipercaliemia").map((x) => x.id)).toEqual(["c"]);
  });
});
