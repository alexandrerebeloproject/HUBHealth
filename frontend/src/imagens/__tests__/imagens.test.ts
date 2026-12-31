import { describe, expect, it } from "vitest";
import { tokenize } from "../../rag/bm25";
import { agrupar, blocoLegenda, caixasImagens, escolherFicheiros, legendas, zonaFigura } from "../local";
import { chaves, doDicionario, limparTermo, pedeImagem, pontuar, separarMarcador, sugerirTermos, termosDe } from "../termos";
import { lerCommons, mensagemWeb, procurarWeb, semHtml, urlCommons, validarCommons } from "../web";

const TV = { en: "ventricular tachycardia ECG", pt: "taquicardia ventricular ECG" };
describe("marcador da IA", () => {
  it("retira o marcador do texto e lê os termos nas duas línguas", () => { const r = separarMarcador("Repare no QRS largo.\n\n[[IMAGENS: ventricular tachycardia ECG | taquicardia ventricular ECG]]"); expect(r).toEqual({ texto: "Repare no QRS largo.", termos: TV }); });
  it("aceita só uma língua e esconde o marcador incompleto durante a escrita", () => {
    expect(separarMarcador("a [[IMAGEM: pneumothorax X-ray]]").termos).toEqual({ en: "pneumothorax X-ray", pt: "pneumothorax X-ray" });
    for (const p of ["[", "[[", "[[IMAG", "[[IMAGENS: atrial", "[[IMAGENS: a | b]"]) expect(separarMarcador("Texto.\n" + p, true).texto).toBe("Texto.");
    expect(separarMarcador("Dose segundo a fonte [F1]", true).texto).toBe("Dose segundo a fonte [F1]"); expect(separarMarcador("Fim [[IMAGENS: atrial fib").texto).toBe("Fim");
  });
  it("os termos que saem para a Web não levam números longos nem símbolos", () => { expect(limparTermo("ECG de João, processo 1234567; \"TV\" <b>")).toBe("ECG de João processo TV b"); });
});
describe("pedido e dicionário", () => {
  it("reconhece pedidos para ver imagens", () => { for (const t of ["mostre exemplo como imagem", "Mostra-me um ECG de TV", "quero ver uma radiografia com pneumotórax", "tens imagens de flutter?", "imagem de tamponamento"]) expect(pedeImagem(t), t).toBe(true); });
  it("não confunde com análise de anexos nem com perguntas normais", () => { for (const t of ["analisa esta imagem", "interpreta o ECG anexado", "Qual a dose de amiodarona na TV?", "O que é fibromialgia?"]) expect(pedeImagem(t), t).toBe(false); });
  it("sugere termos a partir da conversa, sem copiar o texto do utilizador", () => { expect(sugerirTermos(["taquicardia ventricular no Sr. António, 72 anos", "mostre exemplo como imagem"])).toEqual(TV); expect(sugerirTermos(["olá", "mostra uma imagem"])).toBeNull(); });
  it("traduz siglas e exames", () => { expect(termosDe("TV")).toEqual(TV); expect(doDicionario("pneumotórax radiografia")!.en).toBe("pneumothorax chest X-ray"); expect(termosDe("tetralogia de Fallot").en).toBe("tetralogia de Fallot"); });
});
describe("pasta local", () => {
  const c = chaves(TV, tokenize);
  it("escolhe ficheiros pelo nome ou pela subpasta, em PT ou EN", () => {
    const r = escolherFicheiros(["ECG/taquicardia-ventricular_01.png", "Ritmos/VentricularTachycardia.jpg", "ECG/flutter.png", "ferias.jpg", "taquicardia ventricular/a.png"], c, 8).map((x) => x.path);
    expect(r).toHaveLength(3); expect(r).not.toContain("ECG/flutter.png"); expect(r[0]).toMatch(/^ECG/);
  });
  it("prefere a legenda da figura à frase que só remete para ela", () => {
    const l = legendas("Como se vê na Figura 2 a taquicardia ventricular é regular. Figura 2. Taquicardia ventricular monomórfica: ECG com QRS largo. Figure 3. Atrial fibrillation on ECG.", c).sort((a, b) => b.pontos - a.pontos);
    expect(l[0]).toMatchObject({ num: "2" }); expect(l[0].texto).toMatch(/^Taquicardia ventricular monomórfica/); expect(l.some((x) => x.num === "3")).toBe(false);
  });
  it("pontua pela ideia completa", () => { expect(pontuar(c, "ventricular tachycardia", tokenize)).toBeGreaterThan(0.8); expect(pontuar(c, "ECG normal", tokenize)).toBe(0); });
  it("calcula a posição das imagens e recorta figura mais legenda", () => {
    const o = { save: 1, restore: 2, transform: 3, paintImageXObject: 4, paintInlineImageXObject: 5, paintFormXObjectBegin: 6, paintFormXObjectEnd: 7, constructPath: 8, endPath: 9 };
    const cx = caixasImagens([1, 3, 4, 2, 6, 3, 4, 7], [null, [375, 0, 0, 125, 110, 520], ["a"], null, [[1, 0, 0, 1, 10, 20], null], [50, 0, 0, 50, 0, 0], ["b"], null], o); expect(cx).toEqual([[110, 520, 485, 645], [10, 20, 60, 70]]);
    const z = zonaFigura(cx, { x: 110, y: 500 }, 595, 842)!; expect(z[0]).toBeCloseTo(100 / 595, 2); expect(z[1]).toBeCloseTo((842 - 653) / 842, 2); expect(z[3]).toBeGreaterThan((842 - 500) / 842); expect(z[3]).toBeLessThan(0.5);
    expect(zonaFigura([[0, 0, 595, 842]], { x: 50, y: 50 }, 595, 842)).toBeNull(); expect(zonaFigura([], { x: 1, y: 1 }, 595, 842)).toBeNull();
  });
});
describe("não troca diagnósticos parecidos", () => {
  const PARES: [string, string[], string[]][] = [
    ["taquicardia supraventricular", ["Supraventricular tachycardia with narrow QRS", "TSV a 180/min", "SVT"], ["Taquicardia ventricular monomórfica", "Ventricular tachycardia", "Taquicardia sinusal"]],
    ["taquicardia ventricular", ["Sustained ventricular tachycardia", "TV monomórfica", "Taquicardias ventriculares"], ["Supraventricular tachycardia", "Taquicardia supraventricular", "Fibrilhação ventricular"]],
    ["fibrilhação auricular", ["Atrial fibrillation", "Fibrilação atrial", "FA com resposta rápida"], ["Fibrilhação ventricular", "Ventricular fibrillation", "Atrial flutter"]],
    ["fibrilhação ventricular", ["Ventricular fibrillation, coarse", "FV grosseira"], ["Atrial fibrillation", "Fibrilhação auricular"]],
    ["bloqueio de ramo esquerdo", ["Left bundle branch block", "BRE com QRS de 160 ms"], ["Right bundle branch block", "Bloqueio de ramo direito"]],
    ["hipercaliemia", ["Hyperkalemia with peaked T waves", "Hiperpotassemia grave"], ["Hypokalemia", "Hipocaliemia com ondas U"]],
    ["bloqueio AV completo", ["Third-degree AV block", "Bloqueio auriculoventricular completo"], ["Bloqueio de ramo esquerdo", "Second-degree AV block, Mobitz I"]],
    ["derrame pericárdico", ["Pericardial effusion"], ["Pleural effusion", "Derrame pleural"]],
  ];
  for (const [pedido, sim, nao] of PARES) it(pedido, () => { const c = chaves(termosDe(pedido), tokenize); for (const x of sim) expect(pontuar(c, x, tokenize), x).toBeGreaterThan(0.8); for (const x of nao) expect(pontuar(c, x, tokenize), x).toBe(0); });
  it("o dicionário distingue as siglas e as formas em inglês", () => { for (const [a, b] of [["supraventricular tachycardia", "supraventricular tachycardia ECG"], ["ECG com TSV", "supraventricular tachycardia ECG"], ["VF", "ventricular fibrillation ECG"], ["AF", "atrial fibrillation ECG"], ["right bundle branch block", "right bundle branch block ECG"], ["hipocaliemia", "hypokalemia ECG"]]) expect(doDicionario(a)?.en, a).toBe(b); });
});
describe("figuras desenhadas em linhas", () => {
  const o = { save: 1, restore: 2, transform: 3, paintImageXObject: 4, paintInlineImageXObject: 5, paintFormXObjectBegin: 6, paintFormXObjectEnd: 7, constructPath: 8, endPath: 9 };
  it("junta os traços encostados e ignora os que só delimitam", () => {
    const cx = caixasImagens([3, 8, 8, 8, 8], [[1, 0, 0, 1, 100, 400], [0, [null], [0, 0, 400, 0]], [0, [null], [0, 10, 400, 60]], [9, [null], [0, 0, 5000, 5000]], [0, [null], [0, 300, 400, 300]]], o); expect(cx).toHaveLength(3); expect(agrupar(cx)).toEqual([[100, 400, 500, 460], [100, 700, 500, 700]]);
  });
  it("a legenda acaba onde muda o espaçamento, a letra ou a coluna", () => {
    const t = (str: string, y: number, h = 9, x = 90) => ({ str, x, y, w: 200, h }); const f = (...l: ReturnType<typeof t>[]) => blocoLegenda(l, 0);
    expect(f(t("Figure 1. A", 400), t("tracing.", 388), t("Body text", 340))).toEqual({ texto: "Figure 1. A tracing.", fim: 388, dir: 290 }); expect(f(t("Figure 1. A", 400), t("Body", 386, 11)).texto).toBe("Figure 1. A"); expect(f(t("Figure 1. A", 400), t("outra coluna", 700, 9, 320)).texto).toBe("Figure 1. A");
  });
  it("encontra o tema numa legenda longa com painéis A, B, C", () => {
    const l = legendas(`FIGURE 12–3 A, Narrow complex rhythm. ${"B, texto do painel seguinte com mais detalhes sobre o registo. ".repeat(5)}C, supraventricular tachycardia.`, chaves({ en: "supraventricular tachycardia ECG", pt: "taquicardia supraventricular ECG" }, tokenize)); expect(l).toHaveLength(1); expect(l[0].num).toBe("12–3");
  });
});
const pagina = (id: number, extra: object = {}, meta: object = {}) => ({ pageid: id, index: id, title: `File:TV ${id}.jpg`, imageinfo: [{ mime: "image/jpeg", width: 2000, thumburl: `https://upload.wikimedia.org/x/500px-TV${id}.jpg`, url: `https://upload.wikimedia.org/x/TV${id}.jpg`, descriptionurl: `https://commons.wikimedia.org/wiki/File:TV_${id}.jpg`, extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" }, Artist: { value: '<a href="x">Ana &amp; Rui</a>' }, ImageDescription: { value: "<p>ECG <script>x()</script>com TV</p>" }, ...meta }, ...extra }] });
describe("Wikimedia Commons", () => {
  it("lê autor, licença e descrição sem HTML e escolhe um tamanho grande", () => { const [i] = lerCommons({ query: { pages: [pagina(1)] } }); expect(i).toMatchObject({ autor: "Ana & Rui", licenca: "CC BY-SA 4.0", desc: "ECG com TV", grande: "https://upload.wikimedia.org/x/1280px-TV1.jpg" }); });
  it("ignora o que não é imagem, não tem licença ou vem de outro servidor", () => { expect(lerCommons({ query: { pages: [pagina(1, { mime: "application/pdf" }), pagina(2, {}, { LicenseShortName: undefined }), pagina(3, { thumburl: "https://mau.example/x.jpg" }), pagina(4, { thumburl: "javascript:alert(1)" })] } })).toEqual([]); expect(lerCommons({})).toEqual([]); });
  it("só envia os termos e alarga a pesquisa quando há poucos resultados", async () => {
    const urls: string[] = []; const r = await procurarWeb(TV, 8, async (u) => { urls.push(u); return { query: { pages: [pagina(urls.length)] } }; }); expect(r.enviados).toEqual(["ventricular tachycardia ECG", "taquicardia ventricular ECG", "ventricular tachycardia"]); expect(r.imagens).toHaveLength(3);
    expect(new URL(urls[0]).searchParams.get("gsrsearch")).toBe("ventricular tachycardia ECG filetype:bitmap|drawing"); expect(new URL(urlCommons("a", 1)).searchParams.get("origin")).toBe("*");
  });
  it("um «200» com erro lá dentro é um erro, não «sem resultados»", () => {
    let e: unknown; try { validarCommons('{"error":{"code":"cirrussearch-too-busy-error"}}'); } catch (x) { e = x; } expect(mensagemWeb(e)).toMatch(/muitos pedidos/); expect(() => validarCommons("<html>")).toThrow(); expect(() => validarCommons('{"batchcomplete":true}')).not.toThrow();
  });
  it("uma falha a meio não apaga o que já foi encontrado; falha logo na primeira avisa", async () => {
    let n = 0; const r = await procurarWeb(TV, 8, async () => { if (n++) throw new Error("x"); return { query: { pages: [pagina(1)] } }; }); expect(r.imagens).toHaveLength(1); await expect(procurarWeb(TV, 8, async () => { throw new Error("x"); })).rejects.toThrow();
  });
  it("descodifica entidades", () => { expect(semHtml("a&nbsp;&#233;<br>b")).toBe("a é b"); });
});
