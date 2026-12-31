// @ts-ignore -- o projeto não instala os tipos do Node; só os testes leem ficheiros
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAMADAS, ESTRUTURAS, LINHAS, VALVULAS, porId } from "../estruturas";
import { PROCEDIMENTOS, anel } from "../procedimentos";
import { FASES, TEMAS_FISIO, curva, duracoes, estado, inicios } from "../ciclo";
import { CORTES, VISTAS, deforma, dot, naLinha, norma, pontosDe, soma } from "../geometria";
import { TRAJETOS, avancar, criarGotas, lugar } from "../sangue";

const glb = readFileSync(new URL("../../../public/modelos/coracao.glb", import.meta.url));
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8"));
const nomes = new Set<string>(json.nodes.filter((n: any) => n.mesh !== undefined).map((n: any) => n.name));

describe("estruturas", () => {
  it("cada malha referida existe no modelo e nenhuma malha do modelo fica sem ficha", () => {
    const usadas = ESTRUTURAS.flatMap((e) => e.malhas); expect(usadas.filter((m) => !nomes.has(m))).toEqual([]); expect(new Set(usadas).size).toBe(usadas.length); expect([...nomes].filter((n) => !usadas.includes(n))).toEqual([]);
  });
  it("ids únicos, camada conhecida e texto completo", () => {
    expect(porId.size).toBe(ESTRUTURAS.length); const cam = new Set(CAMADAS.map((c) => c.id));
    for (const e of ESTRUTURAS) { expect(cam.has(e.camada), e.id).toBe(true); for (const t of [e.nome, e.desc, e.funcao, e.clinica]) expect(t.length, e.id).toBeGreaterThan(3); expect(e.malhas.length > 0 || !!e.linha || !!e.ancora || e.id === "cordas", e.id).toBe(true); }
  });
  it("o modelo é leve e só traz geometria (sem imagens externas)", () => { expect(glb.length).toBeLessThan(600_000); expect(json.images ?? []).toHaveLength(0); });
});

describe("procedimentos", () => {
  it("cobre cateterismos, trombectomias, ablações e dispositivos", () => { for (const id of ["coronariografia", "icp", "cat_direito", "trombo_cor", "trombo_pulm", "eef", "abl_fa", "abl_flutter", "abl_trnav", "tavi", "pacemaker", "aae", "bia"]) expect(PROCEDIMENTOS.some((p) => p.id === id), id).toBe(true); });
  it("todas as referências a estruturas, linhas, cateteres e vistas existem", () => {
    for (const p of PROCEDIMENTOS) {
      for (const x of [...p.opacas, ...(p.ocultas ?? []), ...p.passos.flatMap((s) => s.destaque ?? [])]) expect(porId.has(x), `${p.id}: ${x}`).toBe(true);
      const cats = new Set(p.cateteres.map((c) => c.id)); for (const c of p.cateteres) for (const t of c.caminho) if (!Array.isArray(t)) expect(LINHAS[t.l], `${p.id}: ${t.l}`).toBeTruthy();
      expect(p.passos.length).toBeGreaterThan(1); for (const t of [p.acesso, p.indicacoes, p.complicacoes, p.vigilancia]) expect(t.length).toBeGreaterThan(10);
      for (const s of p.passos) { expect(VISTAS[s.vista]).toBeTruthy(); for (const [k, [a, b]] of Object.entries(s.cat ?? {})) { expect(cats.has(k), `${p.id}: ${k}`).toBe(true); expect(a >= 0 && a <= 1 && b >= 0 && b <= 1).toBe(true); } for (const e of s.efeitos ?? []) { if ("l" in e) expect(LINHAS[e.l]).toBeTruthy(); if (e.t === "contraste") e.linhas.forEach((l) => expect(LINHAS[l]).toBeTruthy()); if (e.t === "aspirar") expect(cats.has(e.cateter)).toBe(true); } }
    }
  });
  it("cada cateter avança de forma contínua entre passos", () => { for (const p of PROCEDIMENTOS) for (const c of p.cateteres) { let fim: number | null = null; for (const s of p.passos) { const x = s.cat?.[c.id]; if (x && fim !== null) expect(Math.abs(x[0] - fim), `${p.id}/${c.id}: ${s.titulo}`).toBeLessThan(0.31); fim = x ? x[1] : null; } } });
  it("os trajetos não dão saltos nem saem do tórax", () => { for (const p of PROCEDIMENTOS) for (const c of p.cateteres) { const q = pontosDe(c.caminho); for (let i = 1; i < q.length; i++) expect(norma(soma(q[i], q[i - 1], -1)), `${p.id}/${c.id} ponto ${i}`).toBeLessThan(5); q.forEach((x) => expect(norma(x)).toBeLessThan(18)); } });
  it("anel devolve pontos no plano e à distância pedida", () => { const { c, n } = VALVULAS.mitral; for (const x of anel(c, n, 1.5, 12)) { const d = soma(x, c, -1); expect(norma(d)).toBeCloseTo(1.5, 3); expect(Math.abs(dot(d, n))).toBeLessThan(0.02); } });
});

describe("ciclo cardíaco", () => {
  it("as fases somam o ciclo e a diástole paga a taquicardia", () => { for (const b of [40, 70, 75, 120, 180]) { const d = duracoes(b); expect(d.reduce((a, x) => a + x, 0)).toBeCloseTo(60 / b, 5); expect(d.every((x) => x >= 0)).toBe(true); } const sis = (b: number) => { const d = duracoes(b); return (d[1] + d[2] + d[3]) / (60 / b); }; expect(sis(75)).toBeCloseTo(0.375, 2); expect(sis(140)).toBeGreaterThan(sis(75)); });
  it("nunca há válvulas auriculoventriculares e semilunares abertas ao mesmo tempo", () => { for (const b of [50, 75, 150]) for (const e of curva(b)) expect(e.av > 0.01 && e.semi > 0.01, `${b}/${e.fase.id}`).toBe(false); });
  it("volume constante nas fases isovolumétricas; 120 → 50 ml", () => { const c = curva(75); const v = (id: string) => c.filter((e) => e.fase.id === id).map((e) => e.vol); for (const id of ["isoC", "isoR"]) expect(Math.max(...v(id)) - Math.min(...v(id))).toBeLessThan(0.5); expect(Math.max(...c.map((e) => e.vol))).toBeCloseTo(120, 0); expect(Math.min(...c.map((e) => e.vol))).toBeCloseTo(50, 0); });
  it("as pressões respeitam as válvulas", () => { for (const e of curva(75)) { if (e.fase.id === "ejR") expect(e.pVE).toBeGreaterThanOrEqual(e.pAo - 0.01); if (["enchR", "diastase", "auricular"].includes(e.fase.id)) expect(e.pVE).toBeLessThan(e.pAo); } });
  it("as curvas ligam entre fases sem degraus", () => { const c = curva(75, 1200); for (let i = 1; i < c.length; i++) { expect(Math.abs(c[i].vol - c[i - 1].vol)).toBeLessThan(2); expect(Math.abs(c[i].pVE - c[i - 1].pVE)).toBeLessThan(5); expect(Math.abs(c[i].pAE - c[i - 1].pAE)).toBeLessThan(1.5); } });
  it("o QRS vem mesmo antes da contração isovolumétrica e a onda P antes da sístole auricular", () => { const c = curva(75, 1000); const max = c.reduce((m, e, i) => (e.ecg > c[m].ecg ? i : m), 0) / 1000; const isoC = inicios(75)[1]; expect(max).toBeLessThan(isoC); expect(isoC - max).toBeLessThan(0.05); expect(estado(0.955, 75).ecg).toBeGreaterThan(0.08); });
  it("há texto para cada fase e tema", () => { expect(FASES).toHaveLength(7); expect(TEMAS_FISIO.map((t) => t.id)).toEqual(["ciclo", "fluxo", "eletrica", "coronaria"]); });
});

describe("geometria e sangue", () => {
  it("em repouso nada se deforma; em sístole a parede aproxima-se do eixo", () => { const p: [number, number, number] = [5, -1, 1]; expect(norma(soma(deforma(p, 0, 0), p, -1))).toBeLessThan(1e-9); expect(norma(soma(deforma(p, 1, 0), p, -1))).toBeGreaterThan(0.3); });
  it("os cortes têm normais unitárias e o de quatro câmaras passa pelas válvulas AV", () => { for (const c of Object.values(CORTES)) expect(norma(c.n)).toBeCloseTo(1, 6); for (const v of ["mitral", "tricuspide"] as const) expect(Math.abs(dot(CORTES.quatro.n, VALVULAS[v].c) + CORTES.quatro.d)).toBeLessThan(1e-6); });
  it("percorre uma linha do início ao fim", () => { expect(naLinha(LINHAS.da, 0)).toEqual(LINHAS.da[0]); expect(norma(soma(naLinha(LINHAS.da, 1), LINHAS.da[LINHAS.da.length - 1], -1))).toBeLessThan(0.01); });
  it("o sangue não atravessa válvulas fechadas", () => {
    let s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647; const g = criarGotas(200, al);
    for (const x of g) { const t = TRAJETOS[x.t]; const lado = x.s < t.av ? 0 : x.s < t.semi ? 1 : 2; for (let i = 0; i < 60; i++) avancar(x, { av: 0, semi: 0 }, 0.05); if (lado === 0) expect(x.s).toBeLessThan(t.av); if (lado === 1) expect(x.s).toBeLessThan(t.semi); expect(lugar(x).every(Number.isFinite)).toBe(true); }
  });
  it("com as válvulas abertas o sangue circula e volta ao início", () => { const g = criarGotas(12, () => 0.3); const ini = g.map((x) => x.s); for (let i = 0; i < 40; i++) g.forEach((x) => avancar(x, { av: i % 2, semi: 1 - (i % 2) }, 0.05)); expect(g.every((x, i) => x.s !== ini[i])).toBe(true); });
});
