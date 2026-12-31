// Imagens da pasta local: ficheiros de imagem (pelo nome e pela subpasta) e figuras dos PDFs (pela legenda). Nada sai do computador.
import { getLibraryHandle, libraryStatus } from "../lib/store";
import { tokenize } from "../rag/bm25";
import { CHUNK_CHARS } from "../rag/chunk";
import { ficheiroLocal } from "../rag/open";
import { excertosCom, searchLibrary } from "../rag/search";
import { Chaves, Termos, chaves, pontuar } from "./termos";

/** Zona da página, em frações da largura e da altura (0 a 1), a contar do canto superior esquerdo. */
export type Zona = [number, number, number, number];
export interface ImgLocal { tipo: "ficheiro" | "pdf"; path: string; titulo: string; legenda: string; page?: number; zona?: Zona }

const EXT = /\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i;
export async function estadoPasta(): Promise<"sem" | "renovar" | "ok"> { const s = await libraryStatus().catch(() => null); return !s ? "sem" : s.granted ? "ok" : "renovar"; }

async function listar(dir: any, pre = "", out: string[] = [], nivel = 0): Promise<string[]> {
  for await (const e of dir.values()) { if (out.length >= 5000) break; if (e.kind === "directory") { if (nivel < 6) await listar(e, pre + e.name + "/", out, nivel + 1); } else if (EXT.test(e.name)) out.push(pre + e.name); }
  return out;
}
export function escolherFicheiros(paths: string[], c: Chaves, max: number): ImgLocal[] {
  return paths.map((path) => ({ path, s: pontuar(c, path.replace(/\.[^.]+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_/.-]+/g, " "), tokenize) })).filter((x) => x.s >= 0.5).sort((a, b) => b.s - a.s || a.path.localeCompare(b.path)).slice(0, max)
    .map(({ path }) => ({ tipo: "ficheiro", path, titulo: path.split("/").pop()!.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "), legenda: path.includes("/") ? `Pasta ${path.slice(0, path.lastIndexOf("/"))}` : "" }));
}

const FIG = "\\b(?:Fig(?:ura|ure)?\\.?|FIG(?:URA|URE)?\\.?|Imagem|Image)\\s*(\\d{1,3}(?:[.\\-–]\\d{1,3})?[A-Za-z]?)\\b";
export interface Legenda { num: string; texto: string; pontos: number }
/** Legendas de figuras num excerto que falam do tema pedido. As frases que só remetem para a figura («ver Figura 2») ficam atrás. */
export function legendas(texto: string, c: Chaves): Legenda[] {
  const re = new RegExp(FIG, "g"); const ms = [...texto.matchAll(re)]; const out: Legenda[] = [];
  ms.forEach((m, i) => {
    const ini = m.index! + m[0].length; const fim = Math.min(ini + 600, ms[i + 1]?.index ?? texto.length); const t = texto.slice(ini, fim); // legendas longas, com painéis A, B, C…
    const s = Math.max(pontuar(c, t.slice(0, 260), tokenize), pontuar(c, t, tokenize) * 0.8); if (s < 0.5) return;
    const antes = texto.slice(Math.max(0, m.index! - 14), m.index!); const remete = /(\(|\b(ver|vide|see|na|da|in|e|and|from|of)\s+(a\s+)?)$/i.test(antes); const abre = /^\s*[.:|–—-]/.test(t) || /^\s+\p{Lu}/u.test(t);
    out.push({ num: m[1], texto: t.replace(/^[\s.:|–—-]+/, "").replace(/\s+/g, " ").trim().slice(0, 220), pontos: s + (abre ? 0.6 : 0) - (remete ? 0.8 : 0) });
  });
  return out.filter((x) => x.pontos > 0.4);
}

type M = [number, number, number, number, number, number];
const vezes = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
/** Retângulos (em pontos do PDF: x0, y0, x1, y1) das imagens e dos traços desenhados numa página, a partir da lista de operações. */
export function caixasImagens(fn: number[], args: any[], ops: { save: number; restore: number; transform: number; paintImageXObject: number; paintInlineImageXObject: number; paintFormXObjectBegin: number; paintFormXObjectEnd: number; constructPath: number; endPath: number }): Zona[] {
  let m: M = [1, 0, 0, 1, 0, 0]; const pilha: M[] = []; const out: Zona[] = [];
  const caixa = (a: number, b: number, c: number, d: number) => { const p = [[a, b], [c, b], [a, d], [c, d]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); out.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); };
  fn.forEach((f, i) => {
    if (f === ops.save) pilha.push(m); else if (f === ops.restore || f === ops.paintFormXObjectEnd) m = pilha.pop() ?? m;
    else if (f === ops.transform) m = vezes(m, Array.from(args[i]) as M);
    else if (f === ops.paintFormXObjectBegin) { pilha.push(m); if (args[i]?.[0]) m = vezes(m, Array.from(args[i][0]) as M); }
    else if (f === ops.constructPath) { const b = args[i]?.[2]; if (b && args[i][0] !== ops.endPath) caixa(b[0], b[1], b[2], b[3]); } // traço ou forma (endPath: só delimita)
    else if (f === ops.paintImageXObject || f === ops.paintInlineImageXObject) caixa(0, 0, 1, 1);
  });
  return out;
}
/** Junta num só retângulo o que está encostado: as centenas de linhas de um traçado de ECG passam a ser uma figura. */
export function agrupar(cx: Zona[], folga = 14): Zona[] {
  let g: Zona[] = [];
  for (const c of cx.slice(0, 20_000)) {
    if (!c.every(Number.isFinite)) continue; let n: Zona = [...c]; let mudou = true;
    while (mudou) { mudou = false; const fora: Zona[] = []; for (const o of g) if (o[0] <= n[2] + folga && o[2] >= n[0] - folga && o[1] <= n[3] + folga && o[3] >= n[1] - folga) { n = [Math.min(n[0], o[0]), Math.min(n[1], o[1]), Math.max(n[2], o[2]), Math.max(n[3], o[3])]; mudou = true; } else fora.push(o); g = fora; }
    g.push(n);
  }
  return g;
}
/** Escolhe a zona da figura: as imagens logo acima (ou abaixo) da legenda, mais a própria legenda. null = mostrar a página inteira. */
export function zonaFigura(cx: Zona[], leg: { x: number; y: number; fim?: number; dir?: number } | null, W: number, H: number): Zona | null {
  const uteis = cx.map(([a, b, c, d]): Zona => [Math.max(0, a), Math.max(0, b), Math.min(W, c), Math.min(H, d)]).filter(([a, b, c, d]) => c - a > W * 0.12 && d - b > H * 0.05 && (c - a) * (d - b) < W * H * 0.85);
  if (!uteis.length || !leg) return null;
  const dist = (z: Zona) => { const v = z[1] >= leg.y - 6 ? z[1] - leg.y : leg.y - z[3] >= -6 ? (leg.y - z[3]) * 1.5 + 12 : 0; const h = leg.x < z[0] - W * 0.12 || leg.x > z[2] + W * 0.05 ? W * 0.35 : 0; return Math.max(0, v) + h; };
  const p = [...uteis].sort((a, b) => dist(a) - dist(b))[0]; if (dist(p) > H * 0.4) return null;
  let z: Zona = [...p]; for (const o of uteis) { const lado = o[1] < z[3] && o[3] > z[1], cima = o[0] < z[2] && o[2] > z[0] && Math.min(Math.abs(o[1] - z[3]), Math.abs(z[1] - o[3])) < 24; if ((lado && Math.min(Math.abs(o[0] - z[2]), Math.abs(z[0] - o[2])) < 30) || cima) z = [Math.min(z[0], o[0]), Math.min(z[1], o[1]), Math.max(z[2], o[2]), Math.max(z[3], o[3])]; }
  const y0 = Math.min(z[1], Math.max(leg.fim ?? leg.y - 44, leg.y - 160)), y1 = Math.max(z[3], leg.y + 14); const x0 = Math.min(z[0], leg.x), x1 = Math.max(z[2], leg.dir ?? leg.x + W * 0.3);
  return [Math.max(0, (x0 - 10) / W), Math.max(0, (H - y1 - 8) / H), Math.min(1, (x1 + 10) / W), Math.min(1, (H - y0 + 6) / H)];
}

/** PDFs abertos há pouco: a pesquisa e as miniaturas da mesma figura reaproveitam o mesmo documento. */
const abertos = new Map<string, { p: Promise<any>; n: number; t?: ReturnType<typeof setTimeout> }>();
async function comPdf<T>(path: string, fn: (pdf: any) => Promise<T>): Promise<T> {
  let a = abertos.get(path); if (!a) { const p = (async () => (await import("../rag/extract")).abrirPdf(await ficheiroLocal(path)))(); a = { p, n: 0 }; abertos.set(path, a); p.catch(() => abertos.delete(path)); }
  const x = a; x.n++; clearTimeout(x.t);
  try { return await fn(await x.p); } finally { if (--x.n === 0) x.t = setTimeout(() => { if (abertos.get(path) === x) abertos.delete(path); x.p.then((d) => d.loadingTask.destroy()).catch(() => {}); }, 15_000); }
}

const nz = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
/** Zonas desenhadas de uma página (fotografias e traços), já agrupadas; sem fundos de página nem linhas de cabeçalho. */
async function figurasDa(pg: any): Promise<{ zonas: Zona[]; W: number; H: number; ox: number; oy: number }> {
  const { OPS } = await import("../rag/extract"); const v = pg.getViewport({ scale: 1, rotation: 0 }); const [ox, oy] = pg.view; const ol = await pg.getOperatorList();
  const cx = caixasImagens(ol.fnArray, ol.argsArray, OPS as any).map(([a, b, c, d]): Zona => [Math.max(0, a - ox), Math.max(0, b - oy), Math.min(v.width, c - ox), Math.min(v.height, d - oy)]).filter(([a, b, c, d]) => c >= a && d >= b && !((c - a) > v.width * 0.9 && (d - b) > v.height * 0.9) && !((c - a) > v.width * 0.8 && d - b < 4 && (b > v.height * 0.88 || b < v.height * 0.12)));
  return { zonas: agrupar(cx), W: v.width, H: v.height, ox, oy };
}
const cortar = (s: string, max: number) => (s.length <= max ? s : s.slice(0, max).replace(/\s+\S*$/, "") + "…");
export interface Troco { str: string; x: number; y: number; w: number; h: number }
/** Texto da legenda tal como está na página: para onde muda o tamanho da letra, o espaçamento ou a coluna. Assim o texto que vem a seguir não conta. */
export function blocoLegenda(it: Troco[], i0: number): { texto: string; fim: number; dir: number } {
  const p = it[i0]; let texto = p.str, y = p.y, fim = p.y, dir = p.x + p.w;
  for (let i = i0 + 1; i < it.length && texto.length < 1200; i++) {
    const x = it[i]; const desce = y - x.y; if (Math.abs(x.h - p.h) > p.h * 0.15 && Math.abs(desce) > p.h * 0.5) break; if (desce > p.h * 1.9 || desce < -p.h * 0.8) break;
    texto += " " + x.str; if (desce > p.h * 0.5) y = x.y; fim = Math.min(fim, x.y); dir = Math.max(dir, x.x + x.w);
  }
  return { texto: texto.replace(/\s+/g, " ").trim(), fim, dir };
}
/** Encontra a página exata da legenda (o excerto indexado pode ocupar várias), confirma que a legenda fala mesmo do tema e calcula a zona da figura. */
async function localizar(pdf: any, de: number, l: Legenda, c: Chaves): Promise<{ page: number; legenda: string; zona?: Zona } | null> {
  const alvo = nz(l.num + l.texto.slice(0, 34)); let lido = 0;
  for (let n = Math.max(1, de - 1); n <= Math.min(pdf.numPages, de + 20) && lido < CHUNK_CHARS * 1.5; n++) { // o excerto pode começar no fim da página anterior; em apresentações junta muitas páginas
    const pg = await pdf.getPage(n); const [ox, oy] = pg.view; const it: Troco[] = ((await pg.getTextContent()).items as any[]).filter((x) => x.str?.trim()).map((x) => ({ str: x.str, x: x.transform[4] - ox, y: x.transform[5] - oy, w: x.width ?? 0, h: Math.hypot(x.transform[2], x.transform[3]) || x.height || 10 }));
    let tudo = ""; const onde: number[] = []; it.forEach((x, i) => { const k = nz(x.str); for (let j = 0; j < k.length; j++) onde.push(i); tudo += k; if (n >= de) lido += x.str.length + 1; });
    const p = tudo.indexOf(alvo); if (p < 0) continue; const t = it[onde[p]]; const b = blocoLegenda(it, onde[p]); if (!pontuar(c, b.texto, tokenize)) return null;
    const m = new RegExp(FIG).exec(b.texto); const legenda = `Figura ${l.num}. ${cortar((m ? b.texto.slice(m.index + m[0].length) : l.texto).replace(/^[\s.:|–—-]+/, ""), 600)}`; if (pg.rotate) return { page: n, legenda };
    const f = await figurasDa(pg); const z = zonaFigura(f.zonas, { x: t.x, y: t.y, fim: b.fim, dir: b.dir }, f.W, f.H); return { page: n, legenda, ...(z ? { zona: z } : {}) };
  }
  return null;
}
/** Reserva (ex.: diapositivos sem «Figura N»): páginas que falam do tema e têm uma figura com tamanho razoável. */
async function paginasComFigura(t: Termos, c: Chaves, max: number, jaTem: Set<string>): Promise<ImgLocal[]> {
  const out: ImgLocal[] = []; const hits = [...new Map([...(await searchLibrary(t.pt, 4)), ...(await searchLibrary(t.en, 4))].filter((h) => /\.pdf$/i.test(h.doc.path)).map((h) => [`${h.doc.path}#${h.page}`, h])).values()].slice(0, 6);
  for (const h of hits) {
    if (out.length >= max) break;
    try {
      await comPdf(h.doc.path, async (pdf) => {
        let lido = 0;
        for (let n = h.page ?? 1; n <= Math.min(pdf.numPages, (h.page ?? 1) + 12) && lido < CHUNK_CHARS && out.length < max; n++) {
          const k = `${h.doc.path}#${n}`; const pg = await pdf.getPage(n); const txt = ((await pg.getTextContent()).items as any[]).map((x) => x.str ?? "").join(" "); lido += txt.length; if (jaTem.has(k) || pontuar(c, txt, tokenize) < 0.85) continue;
          const f = await figurasDa(pg); if (!f.zonas.some((z) => (z[2] - z[0]) * (z[3] - z[1]) > f.W * f.H * 0.08)) continue; jaTem.add(k);
          out.push({ tipo: "pdf", path: h.doc.path, titulo: tituloDoc(h.doc), legenda: `Página ${n}: fala do tema e tem uma figura (sem legenda identificada). ${cortar(txt.replace(/\s+/g, " ").trim(), 120)}`, page: n });
        }
      });
    } catch { /* passa ao seguinte */ }
  }
  return out;
}
const tituloDoc = (d: { title: string; year: string | number | null }) => `${d.title.slice(0, 110)}${d.year ? ` (${d.year})` : ""}`;

export async function procurarLocal(t: Termos, max = 8): Promise<ImgLocal[]> {
  const root: any = await getLibraryHandle(); if (!root) return []; const c = chaves(t, tokenize); if (!c.fortes.length) return [];
  const ficheiros = escolherFicheiros(await listar(root), c, max);
  const cand = (await excertosCom(new RegExp(FIG))).filter((x) => /\.pdf$/i.test(x.doc.path)).flatMap((x) => legendas(x.text, c).map((l) => ({ ...x, l }))).sort((a, b) => b.l.pontos - a.l.pontos);
  const out: ImgLocal[] = []; const vistos = new Set<string>(); const docs = new Set<string>();
  for (const x of cand.slice(0, 24)) {
    if (ficheiros.length + out.length >= max) break; const k = `${x.doc.path}#${x.l.num}`; if (vistos.has(k) || (!docs.has(x.doc.path) && docs.size >= 5)) continue; docs.add(x.doc.path);
    try {
      const r = await comPdf(x.doc.path, (pdf) => localizar(pdf, x.page ?? 1, x.l, c)); if (!r) continue; vistos.add(k);
      out.push({ tipo: "pdf", path: x.doc.path, titulo: tituloDoc(x.doc), ...r });
    } catch { /* PDF ilegível ou removido: passa ao seguinte */ }
  }
  if (ficheiros.length + out.length < 3) out.push(...(await paginasComFigura(t, c, 3, new Set(out.map((x) => `${x.path}#${x.page}`))).catch(() => [])));
  return [...ficheiros, ...out];
}

/** Desenha a imagem local e devolve um URL temporário (quem chama deve libertá-lo). `inteira` mostra a página toda em vez da figura recortada. */
export async function desenharLocal(i: ImgLocal, largura: number, inteira = false): Promise<string> {
  if (i.tipo === "ficheiro") { const f = await ficheiroLocal(i.path); return URL.createObjectURL(f.type ? f : new Blob([f], { type: /\.svg$/i.test(i.path) ? "image/svg+xml" : "image/png" })); }
  return comPdf(i.path, async (pdf) => {
    const pg = await pdf.getPage(i.page ?? 1); const b = pg.getViewport({ scale: 1 }); const z = (!inteira && i.zona) || [0, 0, 1, 1]; const w = (z[2] - z[0]) * b.width, h = (z[3] - z[1]) * b.height; const e = Math.min(4, largura / w);
    const canvas = document.createElement("canvas"); canvas.width = Math.round(w * e); canvas.height = Math.round(h * e);
    await pg.render({ canvas, viewport: pg.getViewport({ scale: e, offsetX: -z[0] * b.width * e, offsetY: -z[1] * b.height * e }) }).promise;
    return URL.createObjectURL(await new Promise<Blob>((r, j) => canvas.toBlob((x) => (x ? r(x) : j(new Error("não foi possível desenhar a página"))), "image/png")));
  });
}
