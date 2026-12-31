/** Banco local de modelos 3D: importa ficheiros, pastas e .zip; guarda tudo como .glb neste browser. */
import { Zip, ZipPassThrough, strFromU8, strToU8, unzipSync } from "fflate";
import { z } from "zod";
import { ItemMedia } from "./itens";
import { adicionar, apagarBlob, guardarBlob, lerBlob, listar } from "./store";
import { Resolver, eGlb, empacotarGltf } from "./gltf";

export const MB = 1024 * 1024;
export const MAX_MODELO = 400 * MB, MAX_ZIP = 1500 * MB;
const ORDEM = ["glb", "gltf", "obj", "ply", "stl"]; // o mesmo modelo em vários formatos: fica o mais completo
const MANIFESTO = "banco3d.json";

export type Mapa = Map<string, Blob>;
export interface Entrada { caminho: string; ext: string; ficheiros: Mapa; origem: string }
export interface Resultado { novos: ItemMedia[]; repetidos: string[]; erros: { nome: string; erro: string }[] }

export const extensao = (n: string) => n.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
const pasta = (c: string) => c.slice(0, c.lastIndexOf("/") + 1);
const base = (c: string) => c.slice(c.lastIndexOf("/") + 1);
const semExt = (c: string) => c.replace(/\.[^./]+$/, "");
export const fmtTam = (n: number) => n >= 1024 * MB ? `${(n / 1024 / MB).toFixed(1).replace(".", ",")} GB` : n >= MB ? `${(n / MB).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

/** Escolhe os ficheiros que são modelos; o resto (texturas, .bin, .mtl) são acompanhantes. */
export function modelosEm(f: Mapa, origem = ""): Entrada[] {
  const m = new Map<string, Entrada>();
  for (const caminho of f.keys()) {
    const ext = extensao(caminho); if (!ORDEM.includes(ext) || /(^|\/)(__MACOSX|\.)/.test(caminho)) continue;
    const k = semExt(caminho).toLowerCase(); const a = m.get(k);
    if (!a || ORDEM.indexOf(ext) < ORDEM.indexOf(a.ext)) m.set(k, { caminho, ext, ficheiros: f, origem });
  }
  return [...m.values()];
}

/** Procura um ficheiro referido por um modelo: caminho relativo, depois só pelo nome (se for único). */
export function resolverEm(f: Mapa, dePasta: string): Resolver {
  return async (uri) => {
    let u = uri; try { u = decodeURIComponent(uri); } catch { /* fica como está */ }
    const seg: string[] = [];
    for (const s of (dePasta + u.replace(/\\/g, "/")).split("/")) { if (s === "..") seg.pop(); else if (s && s !== ".") seg.push(s); }
    const alvo = seg.join("/").toLowerCase(); const nome = base(alvo);
    const chaves = [...f.keys()]; const porNome = chaves.filter((k) => base(k).toLowerCase() === nome);
    const k = chaves.find((x) => x.toLowerCase() === alvo) ?? (porNome.length === 1 ? porNome[0] : undefined);
    return k ? new Uint8Array(await f.get(k)!.arrayBuffer()) : null;
  };
}

/** license.txt que o Sketchfab junta aos modelos descarregados. */
export function lerLicenca(t: string): { titulo?: string; autor?: string; licenca?: string; url?: string } {
  const c = (n: string) => t.match(new RegExp(`^\\s*\\*\\s*${n}:\\s*(.+?)\\s*$`, "mi"))?.[1];
  const semUrl = (s?: string) => s?.replace(/\s*\(https?:[^)]*\)/, "").trim() || undefined;
  const autor = semUrl(c("author")), tipo = semUrl(c("license type")), url = c("source");
  return { titulo: c("title"), autor, licenca: [autor, tipo].filter(Boolean).join(", ") || undefined, url: url && /^https?:\/\//i.test(url) ? url : undefined };
}

export function nomeEEtiquetas(e: Pick<Entrada, "caminho" | "origem">): { titulo: string; etiquetas: string[] } {
  const limpar = (s: string) => s.replace(/[-_]nih3d$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  const n = limpar(semExt(base(e.caminho))); const pais = pasta(e.caminho).split("/").filter(Boolean).map(limpar);
  const generico = /^(scene|model|modelo|untitled|source)$/i.test(n);
  const uteis = pais.filter((p) => !/^(source|textures?|models?|gltf|glb|obj|stl)$/i.test(p));
  let titulo = n;
  if (generico) titulo = uteis.pop() ?? (limpar(semExt(base(e.origem))) || n);
  // a 1.ª pasta é a que o utilizador escolheu; as subpastas servem de etiqueta
  return { titulo: titulo.slice(0, 80), etiquetas: uteis.slice(1).map((x) => x.toLowerCase()).slice(-2) };
}

async function hashDe(b: Uint8Array): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", b as BufferSource);
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const blobGlb = (b: Uint8Array) => new Blob([b as BlobPart], { type: "model/gltf-binary" });

export async function paraGlb(e: Entrada): Promise<Uint8Array> {
  const f = e.ficheiros.get(e.caminho)!; if (f.size > MAX_MODELO) throw new Error(`demasiado grande (máx. ${fmtTam(MAX_MODELO)})`);
  const b = new Uint8Array(await f.arrayBuffer()); const res = resolverEm(e.ficheiros, pasta(e.caminho));
  if (e.ext === "glb") { if (!eGlb(b)) throw new Error("não é um ficheiro .glb válido (glTF 2.0)"); return b; }
  if (e.ext === "gltf") return empacotarGltf(strFromU8(b), res);
  return (await import("./converter")).converterParaGlb(e.ext, b, res);
}

const Manifesto = z.object({ app: z.literal("scc-banco3d"), itens: z.array(z.object({
  ficheiro: z.string(), titulo: z.string(), etiquetas: z.array(z.string()).default([]), notas: z.string().default(""), visto: z.boolean().default(false),
  licenca: z.string().optional(), autor: z.string().optional(), url: z.string().regex(/^https?:\/\//i).optional(), formato: z.string().optional(), mini: z.string().optional() })) });

export async function abrirZip(f: Blob): Promise<Mapa> {
  if (f.size > MAX_ZIP) throw new Error(`.zip demasiado grande (máx. ${fmtTam(MAX_ZIP)})`);
  let total = 0; let r: Record<string, Uint8Array>;
  try { r = unzipSync(new Uint8Array(await f.arrayBuffer()), { filter: (x) => { total += x.originalSize; if (total > MAX_ZIP) throw new Error("excesso"); return !x.name.endsWith("/"); } }); }
  catch { throw new Error(total > MAX_ZIP ? "o .zip ocupa demasiado depois de aberto" : "o .zip está danificado ou protegido por palavra-passe"); }
  return new Map(Object.entries(r).map(([k, v]) => [k, new Blob([v as BlobPart])]));
}

type Mini = (glb: Blob) => Promise<Blob | null>;
async function guardarModelo(b: Uint8Array, dados: Partial<ItemMedia> & { titulo: string }, r: Resultado, mini: Mini, miniPronta?: Blob) {
  const hash = await hashDe(b); const igual = listar().find((x) => x.hash === hash);
  if (igual) { r.repetidos.push(igual.titulo); return; }
  const glb = blobGlb(b); const img = miniPronta ?? await mini(glb).catch((e) => { if (e?.name === "ModeloInvalido") throw e; return null; });
  const ref = await guardarBlob(glb); let km: string | undefined;
  try { km = img ? await guardarBlob(img) : undefined; } catch (e) { await apagarBlob(ref).catch(() => {}); throw e; }
  r.novos.push(adicionar({ ...dados, tipo: "modelo", origem: "glb", ref, hash, tamanho: b.length, mini: km }));
}

/** Importa tudo o que for modelo numa lista de ficheiros (soltos, de uma pasta ou .zip, incluindo cópias do próprio banco). */
export async function importar(ficheiros: { caminho: string; blob: Blob }[], mini: Mini, progresso: (feitos: number, total: number, nome: string) => void = () => {}): Promise<Resultado> {
  const r: Resultado = { novos: [], repetidos: [], erros: [] }; const soltos: Mapa = new Map(); const fila: Entrada[] = [];
  const zips = ficheiros.filter((f) => extensao(f.caminho) === "zip");
  for (const f of ficheiros) if (extensao(f.caminho) !== "zip") soltos.set(f.caminho, f.blob);
  fila.push(...modelosEm(soltos));
  for (const f of zips) {
    progresso(0, 0, base(f.caminho));
    try {
      const m = await abrirZip(f.blob); const man = m.get(MANIFESTO);
      if (man) { await restaurar(m, await man.text(), r, mini, progresso); continue; }
      const l = modelosEm(m, f.caminho); if (!l.length) throw new Error("não tem nenhum modelo .glb, .gltf, .obj, .ply ou .stl");
      fila.push(...l);
    } catch (e: any) { r.erros.push({ nome: base(f.caminho), erro: e.message ?? String(e) }); }
  }
  for (let i = 0; i < fila.length; i++) {
    const e = fila[i]; const n = nomeEEtiquetas(e); progresso(i, fila.length, n.titulo);
    try {
      const lk = [...e.ficheiros.keys()].find((k) => pasta(k) === pasta(e.caminho) && /^licen[sc]e\.txt$/i.test(base(k)));
      const lic = lk ? lerLicenca(await e.ficheiros.get(lk)!.text()) : {};
      await guardarModelo(await paraGlb(e), { ...n, ...lic, titulo: (lic.titulo ?? n.titulo).slice(0, 80), formato: e.ext }, r, mini);
    } catch (x: any) { r.erros.push({ nome: base(e.caminho), erro: x.message ?? String(x) }); }
  }
  return r;
}

async function restaurar(m: Mapa, texto: string, r: Resultado, mini: Mini, progresso: (f: number, t: number, n: string) => void) {
  let d: z.infer<typeof Manifesto>; try { d = Manifesto.parse(JSON.parse(texto)); } catch { throw new Error("a cópia do banco está danificada"); }
  for (const [i, { ficheiro, mini: mk, ...x }] of d.itens.entries()) {
    progresso(i, d.itens.length, x.titulo);
    try {
      const f = m.get(ficheiro); if (!f) throw new Error("falta o ficheiro do modelo na cópia");
      const b = new Uint8Array(await f.arrayBuffer()); if (!eGlb(b)) throw new Error("ficheiro do modelo danificado");
      const mb = mk ? m.get(mk) : undefined;
      await guardarModelo(b, x, r, mini, mb && new Blob([mb], { type: "image/webp" }));
    } catch (e: any) { r.erros.push({ nome: x.titulo, erro: e.message ?? String(e) }); }
  }
}

export const nomeFicheiro = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 50) || "modelo";

/** Cópia do banco: .zip com os .glb (abrem em qualquer programa 3D) e um manifesto com títulos, notas e licenças. */
export async function exportar(itens: ItemMedia[]): Promise<{ zip: Blob; total: number; falhas: string[] }> {
  const l = itens.filter((x) => x.origem === "glb");
  if (l.reduce((a, x) => a + (x.tamanho ?? 0), 0) > MAX_ZIP * 0.95) throw new Error("os modelos ocupam demasiado para uma só cópia; filtre por etiqueta e guarde por partes");
  const partes: BlobPart[] = []; const falhas: string[] = []; const man: z.input<typeof Manifesto> = { app: "scc-banco3d", itens: [] };
  let erro: Error | null = null;
  const z1 = new Zip((e, b) => { if (e) erro = e; else partes.push(b as BlobPart); });
  const por = (nome: string, b: Uint8Array) => { const p = new ZipPassThrough(nome); z1.add(p); p.push(b, true); };
  for (const x of l) {
    const b = await lerBlob(x.ref); if (!b) { falhas.push(x.titulo); continue; }
    const f = `modelos/${nomeFicheiro(x.titulo)}-${x.id}.glb`; por(f, new Uint8Array(await b.arrayBuffer()));
    const mb = x.mini ? await lerBlob(x.mini) : null; const mk = mb ? `miniaturas/${x.id}.webp` : undefined;
    if (mb && mk) por(mk, new Uint8Array(await mb.arrayBuffer()));
    man.itens.push({ ficheiro: f, titulo: x.titulo, etiquetas: x.etiquetas, notas: x.notas, visto: x.visto, licenca: x.licenca, autor: x.autor, url: x.url && /^https?:\/\//i.test(x.url) ? x.url : undefined, formato: x.formato, mini: mk });
  }
  por(MANIFESTO, strToU8(JSON.stringify(man, null, 1))); z1.end();
  if (erro) throw erro;
  return { zip: new Blob(partes, { type: "application/zip" }), total: man.itens.length, falhas };
}
