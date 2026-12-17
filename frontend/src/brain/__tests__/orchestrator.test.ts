import { describe, expect, it } from "vitest";
import { runCase, LLMFn } from "../orchestrator";
import { FINAL_PHRASE, HIDDEN_HEADING, SECTIONS, missingKeys, BlocoB, parseJsonLoose } from "../schema";
import { sanitizeNarrative, verifyBlocoB } from "../verify";
import { CASOS } from "./fixtures/casos";

const SRC = [1, 2, 3].map((n) => ({ n, title: `Fonte ${n}`, year: 2023, page: n, path: `f${n}.pdf`, doi: null, type: "guideline", origin: "local" as const }));
const blocks = SRC.map((s) => ({ ...s, text: "texto da fonte " + s.n }));
const item = (t: string, fontes: number[], tipo = "FACTO") => ({ texto: t, tipo, evidencia: "guideline", fontes });

function fullJson(over: Record<string, unknown> = {}) {
  const o: any = { debate: [{ papel: "Cardiologista", intervencao: "x" }], red_flags: [] };
  for (const s of SECTIONS) o[s.key] = [item("conteúdo " + s.key, [1])];
  Object.assign(o, {
    consultoria: { hipotese_principal: item("hipótese principal", [1, 2]), alternativas: [item("alt", [2], "HIPÓTESE")], apoia_contradiz: [], exames_em_falta: ["BNP"], vieses: ["ancoragem"] },
    enfermagem: { diagnosticos: ["Risco de..."] }, evidencia_para_este_doente: [item("para este doente", [1])],
    perguntas_socraticas: ["Porquê?"], oportunidades_investigacao: ["PICO"], passaria_despercebido: [item("ligação escondida", [3], "INFERÊNCIA")],
  });
  return JSON.stringify({ ...o, ...over });
}
const NARR_OK = `Reunião... [F1] [F2]\n\n${HIDDEN_HEADING}\nalgo [F3]\n\n${FINAL_PHRASE}`;

function mockLLM(opts: { synth?: () => string; narrative?: () => string } = {}): { llm: LLMFn; calls: string[] } {
  const calls: string[] = [];
  const llm: LLMFn = async (system, user, o) => {
    if (system.startsWith("Extrai os factos")) { calls.push("facts"); return JSON.stringify({ factos: ["f1"], dados_em_falta: ["d1"] }); }
    if (system.startsWith("Escreves a narrativa")) { calls.push("narr"); const t = (opts.narrative ?? (() => NARR_OK))(); o?.onToken?.(t); return t; }
    calls.push(user.includes("FALTAM ESTAS CHAVES") ? "synth-fix" : "synth");
    return (opts.synth ?? (() => fullJson()))();
  };
  return { llm, calls };
}
const deps = (llm: LLMFn) => ({ llm, retrieve: async () => ({ sources: SRC, blocks }) });

describe("5 casos-modelo", () => {
  for (const c of CASOS) it(`${c.nome}: esquema, 15 secções, citações reais e frase final`, async () => {
    const { llm } = mockLLM();
    const r = await runCase(c.texto, "perfil", deps(llm));
    expect(SECTIONS.every((s) => (r.blocoB[s.key] as any[]).length > 0)).toBe(true);
    expect(missingKeys(r.blocoB)).toEqual([]);
    expect(r.blocoB.consultoria.hipotese_principal.fontes.every((n) => n >= 1 && n <= SRC.length)).toBe(true);
    expect(r.blocoB.consultoria.hipotese_principal.fontes.length).toBeGreaterThan(0);
    expect(r.narrative.endsWith(FINAL_PHRASE)).toBe(true);
    expect(r.narrative).toContain(HIDDEN_HEADING);
    expect(r.verification.seccoesVazias).toEqual([]);
  });
});

describe("robustez", () => {
  it("secções em falta → reexecuta só o que falta", async () => {
    let n = 0; const full = JSON.parse(fullJson()); const part = { ...full, hipoteses: [], riscos_imediatos: [] };
    const { llm, calls } = mockLLM({ synth: () => (n++ === 0 ? JSON.stringify(part) : JSON.stringify({ hipoteses: [item("h", [1], "HIPÓTESE")], riscos_imediatos: [item("r", [1])] })) });
    const r = await runCase("caso", "p", deps(llm));
    expect(calls).toContain("synth-fix"); expect(r.verification.reexecucoes).toEqual(["hipoteses", "riscos_imediatos"]);
    expect(missingKeys(r.blocoB)).toEqual([]);
  });
  it("JSON inválido na 1.ª tentativa é repetido", async () => {
    let n = 0; const { llm } = mockLLM({ synth: () => (n++ === 0 ? "isto não é json" : fullJson()) });
    expect(missingKeys((await runCase("caso", "p", deps(llm))).blocoB)).toEqual([]);
  });
  it("narrativa sem secção final é refeita; sem frase final é acrescentada", async () => {
    let n = 0; const { llm, calls } = mockLLM({ narrative: () => (n++ === 0 ? "só prosa" : `prosa\n\n${HIDDEN_HEADING}\nx`) });
    const r = await runCase("caso", "p", deps(llm));
    expect(calls.filter((c) => c === "narr").length).toBe(2); expect(r.narrative.endsWith(FINAL_PHRASE)).toBe(true); expect(r.verification.fraseFinalAdicionada).toBe(true);
  });
  it("FACTO sem fonte é rebaixado; fontes inexistentes removidas; [Fn] inválido marcado", async () => {
    const { llm } = mockLLM({ synth: () => fullJson({ o_que_sabemos: [item("sem fonte", [], "FACTO"), item("fonte falsa", [9], "FACTO"), item("ok", [2], "FACTO"), item("geral (conhecimento geral)", [], "FACTO")] }), narrative: () => `ver [F1] e [F7]\n\n${HIDDEN_HEADING}\n\n${FINAL_PHRASE}` });
    const r = await runCase("caso", "p", deps(llm));
    const s: any[] = r.blocoB.o_que_sabemos;
    expect(s.map((i) => i.tipo)).toEqual(["INFERÊNCIA", "INFERÊNCIA", "FACTO", "FACTO"]);
    expect(s[1].fontes).toEqual([]); expect(r.verification.rebaixados).toBe(2); expect(r.verification.fontesRemovidas).toBe(1);
    expect(r.narrative).toContain("[F?]"); expect(r.verification.citacoesNarrativaInvalidas).toBe(1);
  });
});

describe("unidades", () => {
  it("parseJsonLoose com markdown", () => expect(parseJsonLoose('```json\n{"a":1}\n```')).toEqual({ a: 1 }));
  it("itens como string", () => expect((BlocoB.parse({ hipoteses: ["texto"] }) as any).hipoteses[0]).toMatchObject({ texto: "texto", tipo: "INFERÊNCIA", fontes: [] }));
  it("verify direto", () => { const b: any = BlocoB.parse(JSON.parse(fullJson())); expect(verifyBlocoB(b, 3).seccoesVazias).toEqual([]); expect(sanitizeNarrative("[F4]", 3).invalid).toBe(1); });
});
