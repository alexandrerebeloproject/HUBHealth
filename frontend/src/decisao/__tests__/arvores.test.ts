import { describe, expect, it } from "vitest";
import { ARVORES, percursoTexto } from "../arvores";

describe("árvores de decisão", () => {
  it("todos os nós são alcançáveis e as ligações existem", () => {
    for (const a of ARVORES) {
      expect(a.nos[a.inicio]).toBeTruthy();
      const vistos = new Set<string>(); const pilha = [a.inicio];
      while (pilha.length) {
        const id = pilha.pop()!; if (vistos.has(id)) continue; vistos.add(id); const n = a.nos[id];
        expect(n, `${a.id}:${id}`).toBeTruthy();
        expect(!!n.opcoes?.length || !!n.seguinte || !!n.fim, `${a.id}:${id} sem saída`).toBe(true);
        n.opcoes?.forEach((o) => pilha.push(o.vai)); if (n.seguinte) pilha.push(n.seguinte);
      }
      expect([...vistos].sort()).toEqual(Object.keys(a.nos).sort());
    }
  });
  it("percurso em texto inclui ações e referência", () => {
    const a = ARVORES[0]; const t = percursoTexto(a, [{ no: "k", escolha: "Paragem cardíaca" }, { no: "paragem" }]);
    expect(t).toContain("Paragem cardíaca"); expect(t).toContain("cloreto de cálcio"); expect(t).toContain("Ref.");
  });
});
