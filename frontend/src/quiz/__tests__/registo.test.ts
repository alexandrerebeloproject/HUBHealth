// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { codificar, codigoResultado, descodificar, escolher, lerCodigos, mensagemResultado, corrigir, vista, ID_PROPRIAS } from "../gerar";
import { estatisticas, grupos, guardarPropria, proprias, registarCodigos, resultados } from "../registo";

describe("perguntas próprias e resultados", () => {
  beforeEach(() => localStorage.clear());
  it("perguntas próprias viajam na ligação", () => {
    const p = guardarPropria({ q: "Qual a dose de adrenalina no SAV adulto?", ok: "1 mg", erradas: ["0,1 mg", "10 mg", "5 mg"], e: "1 mg IV/IO a cada 3–5 min." });
    expect(p.id).toBe(ID_PROPRIAS); expect(proprias()).toHaveLength(1);
    const ids = [...escolher(5, ["SBV"], 1), ...escolher(5, ["OUT"], 1, proprias())];
    const c = descodificar(codificar({ titulo: "T", ids, seed: 3, mostrar: true, extra: proprias() }))!;
    const v = vista(c); expect(v).toHaveLength(6);
    const q = v.find((x) => x.id === p.id)!; expect(q.opcoes[q.certa]).toBe("1 mg");
  });
  it("código de resultado → registo → estatísticas", () => {
    const c = { titulo: "Equipa A", ids: [1, 2, 3, 4], seed: 9, mostrar: true };
    const v = vista(c);
    const cod1 = codigoResultado(c, "Ana", v, [v[0].certa, v[1].certa, v[2].certa, v[3].certa]);
    const cod2 = codigoResultado(c, "Rui", v, [v[0].certa, undefined, (v[2].certa + 1) % 4, v[3].certa]);
    const msg = mensagemResultado(c.titulo, "Ana", corrigir(v, []), cod1) + "\n---\n" + cod2 + "\nlixo HHQ1.%%%";
    const l = lerCodigos(msg); expect(l.map((x) => x.n)).toEqual(["Ana", "Rui"]);
    expect(registarCodigos(l)).toBe(2); expect(registarCodigos(l)).toBe(0);
    const g = grupos(resultados()); expect(g).toHaveLength(1);
    const e = estatisticas(g[0].regs); expect(e.media).toBe(75);
    expect(e.questoes[0].pct).toBe(50); expect(e.questoes.find((q) => q.id === 1)!.pct).toBe(100);
  });
});
