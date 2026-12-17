// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { casosDe } from "../casos";
import { toBibtex, toRis, unicas } from "../citacoes";
import { construirGrafo, layout } from "../grafo";
import { parseInvestigacao, picoTexto } from "../investigacao";
import { mdToHtml, paginaImprimivel } from "../pdf";
import { memoriaBloco, notasRelevantes, semelhantes } from "../similar";
import { addIdeia, addNota, delNota, listIdeias, listNotas, parseTags, setIdeia } from "../store";
import { Conversation, SourceRef } from "../../lib/store";

const src = (n: number, title: string, doi: string | null = null, year: number | null = 2022, type = "guideline"): SourceRef => ({ n, title, year, page: null, path: "", doi, type });
const conv = (id: string, titulo: string, texto: string, hip: string, fontes: SourceRef[], op: string[] = []): Conversation => ({ id, profile: "geral", title: titulo, updated: 1700000000000 + Number(id.replace(/\D/g, "")), messages: [{ role: "user", content: texto },
  { role: "assistant", content: "x", caso: { sources: fontes, blocoB: { consultoria: { hipotese_principal: { texto: hip }, alternativas: [{ texto: "Pericardite" }] }, oportunidades_investigacao: op, passaria_despercebido: [{ texto: "Hipocaliemia" }] } } }] });
const A = conv("1", "Dor torácica e supra ST", "Homem 58 anos com dor torácica opressiva, supradesnivelamento do ST em V2-V4 e troponina elevada", "Enfarte agudo do miocárdio com supra de ST", [src(1, "ESC STEMI guidelines", "10.1/stemi"), src(2, "Reperfusion timing", "10.1/reperf")], ["Tempo porta-balão e outcomes"]);
const B = conv("2", "STEMI anterior", "Mulher 61 anos com dor torácica, supra de ST anterior e troponina elevada, ICP primária", "Enfarte agudo do miocárdio com supra de ST", [src(1, "ESC STEMI guidelines", "10.1/stemi")]);
const C = conv("3", "Doente em hemodiálise com hipercaliemia", "Doente renal crónico em hemodiálise com potássio 7,1 e QRS largo, fraqueza muscular", "Hipercaliemia grave", [src(1, "KDIGO potassium", "10.1/k")]);
const D = conv("4", "Conversa sem caso", "olá", "", []); D.messages = [{ role: "user", content: "olá" }];

describe("casos e semelhança", () => {
  const casos = casosDe([A, B, C, D]);
  it("só conversas com análise de caso", () => { expect(casos.map((c) => c.id)).toEqual(["1", "2", "3"]); expect(casos[0].hipotese).toMatch(/Enfarte/); expect(casos[0].oportunidades).toEqual(["Tempo porta-balão e outcomes"]); });
  it("o caso mais semelhante ao STEMI A é o STEMI B, não o da hipercaliemia", () => {
    const s = semelhantes(casos[0], casos, 5); expect(s[0].caso.id).toBe("2"); expect(s[0].partilhados).toEqual(expect.arrayContaining(["troponina"])); expect(s[0].rel).toBeGreaterThan(0.3); expect(s.every((x) => x.caso.id !== "1")).toBe(true);
  });
  it("sem outros casos → vazio", () => expect(semelhantes(casos[0], [casos[0]], 5)).toEqual([]));
});
describe("grafo", () => {
  const casos = casosDe([A, B, C]);
  it("diagnóstico comum liga os casos; fonte partilhada aparece; fonte única fica de fora", () => {
    const g = construirGrafo(casos);
    expect(g.nos.filter((n) => n.tipo === "diagnostico").length).toBe(2); const stemi = g.nos.find((n) => n.tipo === "diagnostico" && /Enfarte/.test(n.label))!;
    expect(g.arestas.filter((e) => e.b === stemi.id).length).toBe(2); expect(g.nos.filter((n) => n.tipo === "fonte").map((n) => n.label)).toEqual(["ESC STEMI guidelines"]);
    expect(g.arestas.some((e) => e.tipo === "semelhante")).toBe(true); expect(construirGrafo(casos, { todasFontes: true }).nos.filter((n) => n.tipo === "fonte").length).toBe(3);
  });
  it("layout determinístico e dentro dos limites", () => {
    const a = construirGrafo(casos), b = construirGrafo(casos); expect(a.nos.map((n) => [n.x, n.y])).toEqual(b.nos.map((n) => [n.x, n.y]));
    a.nos.forEach((n) => { expect(n.x).toBeGreaterThanOrEqual(30); expect(n.x).toBeLessThanOrEqual(770); expect(n.y).toBeGreaterThanOrEqual(30); expect(n.y).toBeLessThanOrEqual(490); });
    expect(layout({ nos: [], arestas: [] }).nos).toEqual([]);
  });
});
describe("citações", () => {
  const refs = [src(1, "ESC STEMI guidelines {2023}", "10.1/stemi", 2023), src(2, "Outro artigo", null, 2020, "RCT"), src(3, "ESC STEMI guidelines {2023}", "10.1/STEMI", 2023)];
  it("únicas por DOI (sem distinguir maiúsculas)", () => expect(unicas(refs).length).toBe(2));
  it("BibTeX: tipo, campos, chaves únicas e escape", () => { const b = toBibtex(refs); expect(b).toMatch(/@misc\{/); expect(b).toMatch(/@article\{/); expect(b).toContain("doi = {10.1/stemi}"); expect(b).toContain("\\{2023\\}"); expect((b.match(/@\w+\{(\w+),/g) ?? []).length).toBe(2); });
  it("RIS: campos obrigatórios", () => { const r = toRis(refs); expect(r.split("ER  - ").length - 1).toBe(2); expect(r).toContain("TY  - JOUR"); expect(r).toContain("DO  - 10.1/stemi"); });
});
describe("PDF/markdown", () => {
  it("converte títulos, listas, negrito, itálico e escapa HTML", () => {
    const h = mdToHtml("# Título\n- **a** <b>\n- _b_\n```\ncódigo <x>\n```\ntexto"); expect(h).toContain("<h1>Título</h1>"); expect(h).toContain("<strong>a</strong> &lt;b&gt;"); expect(h).toContain("<em>b</em>"); expect(h).toContain("<pre>"); expect(h).toContain("código &lt;x&gt;"); expect(h).toContain("<p>texto</p>");
    expect(paginaImprimivel("T <1>", "# x")).toContain("<title>T &lt;1&gt;</title>");
  });
});
describe("investigação", () => {
  it("lê JSON dentro de bloco de código e filtra vazios", () => {
    const r = parseInvestigacao('```json\n{"picos":[{"titulo":"t","pergunta":"q","P":"adultos","I":"x","C":"y","O":"z","desenho":"coorte","justificacao":"j"},{"titulo":""}],"lacunas":["l1",""],"desenhos":[{"desenho":"ECR","porque":"p","limitacoes":"l"}],"palavras_chave":"stemi AND door-to-balloon"}\n```')!;
    expect(r.picos.length).toBe(1); expect(r.lacunas).toEqual(["l1"]); expect(r.desenhos[0].desenho).toBe("ECR"); expect(r.palavrasChave).toMatch(/stemi/);
  });
  it("resposta inválida → null; PICO textual", () => { expect(parseInvestigacao("não sei")).toBeNull(); expect(parseInvestigacao("{}")).toBeNull(); expect(picoTexto({ P: "adultos", I: "A", C: "B", O: "mortalidade" })).toBe("Em adultos, a A comparada com B resulta em mortalidade?"); });
});
describe("memória pessoal", () => {
  beforeEach(() => localStorage.clear());
  it("notas e ideias: criar, editar, apagar", () => {
    const n = addNota({ escopo: "global", texto: "Pérola: em hipercaliemia com QRS largo dar cálcio primeiro", tags: parseTags("#Cardio, hipercaliemia #cardio") }); expect(n.tags).toEqual(["cardio", "hipercaliemia"]); expect(listNotas().length).toBe(1); delNota(n.id); expect(listNotas()).toEqual([]);
    const i = addIdeia({ titulo: "t", pergunta: "q", P: "", I: "", C: "", O: "", desenho: "", notas: "" }); expect(i.estado).toBe("ideia"); setIdeia(i.id, { estado: "a estudar" }); expect(listIdeias()[0].estado).toBe("a estudar");
  });
  it("notas relevantes por pergunta e bloco de prompt marca-as como não-fontes", () => {
    const notas = [{ id: "a", escopo: "global", texto: "Hipercaliemia com QRS largo: cálcio EV primeiro", tags: ["renal"], criado: 1 }, { id: "b", escopo: "global", texto: "Receita de bolo de chocolate", tags: [], criado: 2 }];
    const r = notasRelevantes("doente com hipercaliemia e QRS largo", notas); expect(r.map((x) => x.id)).toEqual(["a"]); expect(memoriaBloco(r)).toMatch(/NÃO são fontes/); expect(memoriaBloco([])).toBe(""); expect(notasRelevantes("", notas)).toEqual([]);
  });
});
