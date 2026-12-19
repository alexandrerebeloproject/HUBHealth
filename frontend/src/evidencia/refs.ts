import { EvidenceKind, SourceItem } from "../sources/types";
import { gravar, ler, uid } from "./armazem";
import type { Ficha } from "./grade";

export type Estado = "por ler" | "a ler" | "lido" | "citado";
export const ESTADOS: Estado[] = ["por ler", "a ler", "lido", "citado"];
export interface Ref {
  id: string; titulo: string; autores: string[]; ano: number | null; revista: string | null;
  volume?: string; numero?: string; paginas?: string;
  doi: string | null; pmid: string | null; url: string | null; resumo: string; tipo: EvidenceKind | string;
  colecoes: string[]; estado: Estado; notas: string; criado: number; ficha?: Ficha;
}
const K = "scc.refs.v1";
export const listarRefs = (): Ref[] => ler<Ref[]>(K, []);
const chave = (r: Pick<Ref, "doi" | "pmid" | "titulo">) => (r.doi ? "doi:" + r.doi.toLowerCase() : r.pmid ? "pmid:" + r.pmid : "t:" + r.titulo.toLowerCase().replace(/[^a-z0-9]+/g, ""));
export function guardarRefs(novas: Partial<Ref>[]): { adicionadas: number; duplicadas: number } {
  const l = listarRefs(); const vistas = new Set(l.map(chave)); let a = 0, d = 0;
  for (const n of novas) {
    if (!n.titulo?.trim()) continue;
    const r: Ref = { id: uid(), autores: [], ano: null, revista: null, doi: null, pmid: null, url: null, resumo: "", tipo: "não classificado", colecoes: [], estado: "por ler", notas: "", criado: Date.now(), ...n, titulo: n.titulo.trim() } as Ref;
    r.resumo = (r.resumo ?? "").slice(0, 6000);
    const k = chave(r); if (vistas.has(k)) { d++; continue; } vistas.add(k); l.unshift(r); a++;
  }
  gravar(K, l); return { adicionadas: a, duplicadas: d };
}
export const atualizarRef = (id: string, p: Partial<Ref>) => gravar(K, listarRefs().map((r) => (r.id === id ? { ...r, ...p } : r)));
export const apagarRef = (id: string) => gravar(K, listarRefs().filter((r) => r.id !== id));
export const colecoes = (l = listarRefs()) => [...new Set(l.flatMap((r) => r.colecoes))].sort((a, b) => a.localeCompare(b, "pt"));

export const deItem = (i: SourceItem): Partial<Ref> => ({ titulo: i.title, autores: i.authors, ano: i.year, revista: i.venue, doi: i.doi, pmid: i.pmid, url: i.url, resumo: i.abstract, tipo: i.evidence });

// ---------- Importação BibTeX / RIS ----------
function campoBib(corpo: string): Record<string, string> {
  const o: Record<string, string> = {}; let i = 0;
  while (i < corpo.length) {
    const m = /\s*,?\s*([A-Za-z][\w-]*)\s*=\s*/y; m.lastIndex = i; const r = m.exec(corpo); if (!r) break;
    i = m.lastIndex; const k = r[1].toLowerCase(); let v = "";
    if (corpo[i] === "{") { let n = 0; const s = i; for (; i < corpo.length; i++) { if (corpo[i] === "{") n++; else if (corpo[i] === "}") { n--; if (!n) { i++; break; } } } v = corpo.slice(s + 1, i - 1); }
    else if (corpo[i] === '"') { const e = corpo.indexOf('"', i + 1); v = corpo.slice(i + 1, e < 0 ? corpo.length : e); i = e < 0 ? corpo.length : e + 1; }
    else { const r2 = /[^,}\s]+/y; r2.lastIndex = i; const x = r2.exec(corpo); v = x ? x[0] : ""; i = r2.lastIndex || i + 1; }
    o[k] = v.replace(/[{}]/g, "").replace(/\\(.)/g, "$1").replace(/\s+/g, " ").trim();
  }
  return o;
}
export function lerBibtex(t: string): Partial<Ref>[] {
  const out: Partial<Ref>[] = []; const re = /@(\w+)\s*\{\s*[^,]*,/g; let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    if (/^(comment|string|preamble)$/i.test(m[1])) continue;
    let n = 1, i = re.lastIndex; for (; i < t.length && n; i++) { if (t[i] === "{") n++; else if (t[i] === "}") n--; }
    const f = campoBib(t.slice(re.lastIndex, i - 1)); re.lastIndex = i;
    out.push({ titulo: f.title ?? "", autores: (f.author ?? "").split(/\s+and\s+/i).map((a) => a.trim()).filter(Boolean), ano: f.year ? parseInt(f.year) || null : null, revista: f.journal ?? f.booktitle ?? f.publisher ?? null, volume: f.volume, numero: f.number, paginas: f.pages?.replace(/-+/, "-"), doi: f.doi ?? null, pmid: f.pmid ?? null, url: f.url ?? null, resumo: f.abstract ?? "", tipo: "não classificado" });
  }
  return out;
}
export function lerRis(t: string): Partial<Ref>[] {
  const out: Partial<Ref>[] = []; let c: Record<string, string[]> = {};
  for (const linha of t.split(/\r?\n/)) {
    const m = /^([A-Z][A-Z0-9])  - ?(.*)$/.exec(linha); if (!m) continue;
    const [, k, v] = m;
    if (k === "ER") { out.push(deRis(c)); c = {}; continue; }
    (c[k] ??= []).push(v.trim());
  }
  if (Object.keys(c).length) out.push(deRis(c));
  return out;
}
function deRis(c: Record<string, string[]>): Partial<Ref> {
  const p = (k: string) => c[k]?.[0];
  const sp = p("SP"), ep = p("EP");
  return { titulo: p("TI") ?? p("T1") ?? "", autores: [...(c.AU ?? []), ...(c.A1 ?? [])], ano: parseInt(p("PY") ?? p("Y1") ?? "") || null, revista: p("JO") ?? p("T2") ?? p("JF") ?? null, volume: p("VL"), numero: p("IS"), paginas: sp ? (ep ? `${sp}-${ep}` : sp) : undefined, doi: p("DO") ?? null, pmid: null, url: p("UR") ?? null, resumo: p("AB") ?? p("N2") ?? "", tipo: "não classificado" };
}
export const importar = (t: string) => (/^\s*TY  -/m.test(t) ? lerRis(t) : lerBibtex(t));

// ---------- Formatação ----------
const partes = (a: string) => { const s = a.includes(",") ? a.split(",").map((x) => x.trim()) : [a.trim().split(/\s+/).slice(-1)[0], a.trim().split(/\s+/).slice(0, -1).join(" ")]; return { apelido: s[0] ?? "", nomes: (s[1] ?? "").split(/[\s.-]+/).filter(Boolean) }; };
const vanAutor = (a: string) => { const p = partes(a); return `${p.apelido} ${p.nomes.map((n) => n[0].toUpperCase()).join("")}`.trim(); };
const apaAutor = (a: string) => { const p = partes(a); return `${p.apelido}${p.nomes.length ? ", " + p.nomes.map((n) => n[0].toUpperCase() + ".").join(" ") : ""}`; };
const fim = (s: string) => (/[.?!]$/.test(s) ? s : s + ".");

export function vancouver(r: Ref): string {
  const au = r.autores.length > 6 ? r.autores.slice(0, 6).map(vanAutor).join(", ") + ", et al" : r.autores.map(vanAutor).join(", ");
  const vol = [r.volume && `${r.volume}`, r.numero && `(${r.numero})`].filter(Boolean).join("");
  const loc = [r.ano, vol ? `;${vol}` : "", r.paginas ? `:${r.paginas}` : ""].join("");
  return [au && fim(au), fim(r.titulo), r.revista ? `${r.revista}. ${loc}.` : r.ano ? `${r.ano}.` : "", r.doi ? `doi:${r.doi}` : r.url ?? ""].filter(Boolean).join(" ").replace(/\.\./g, ".").trim();
}
export function apa(r: Ref): string {
  const l = r.autores.map(apaAutor);
  const au = l.length <= 1 ? l.join("") : l.length <= 20 ? l.slice(0, -1).join(", ") + ", & " + l[l.length - 1] : l.slice(0, 19).join(", ") + ", … " + l[l.length - 1];
  const vol = r.volume ? `, ${r.volume}${r.numero ? `(${r.numero})` : ""}` : "";
  return [au && au + "", `(${r.ano ?? "s.d."}).`, fim(r.titulo), r.revista ? `${r.revista}${vol}${r.paginas ? `, ${r.paginas}` : ""}.` : "", r.doi ? `https://doi.org/${r.doi}` : r.url ?? ""].filter(Boolean).join(" ").trim();
}
export function bibtex(l: Ref[]): string {
  const usadas = new Set<string>();
  return l.map((r) => {
    let k = ((r.autores[0] ? partes(r.autores[0]).apelido : r.titulo.split(" ")[0]).normalize("NFD").replace(/[^A-Za-z]/g, "") || "ref") + (r.ano ?? ""); const b = k; let n = 1; while (usadas.has(k)) k = b + String.fromCharCode(96 + ++n); usadas.add(k);
    const c: [string, string | undefined | null][] = [["author", r.autores.join(" and ")], ["title", r.titulo], ["journal", r.revista], ["year", r.ano ? String(r.ano) : null], ["volume", r.volume], ["number", r.numero], ["pages", r.paginas], ["doi", r.doi], ["pmid", r.pmid], ["url", r.url]];
    return `@article{${k},\n${c.filter(([, v]) => v).map(([a, v]) => `  ${a} = {${String(v).replace(/[{}]/g, "")}}`).join(",\n")}\n}`;
  }).join("\n\n");
}
export function ris(l: Ref[]): string {
  return l.map((r) => ["TY  - JOUR", ...r.autores.map((a) => `AU  - ${a}`), `TI  - ${r.titulo}`, r.revista && `JO  - ${r.revista}`, r.ano && `PY  - ${r.ano}`, r.volume && `VL  - ${r.volume}`, r.numero && `IS  - ${r.numero}`, r.paginas && `SP  - ${r.paginas.split("-")[0]}`, r.paginas?.includes("-") && `EP  - ${r.paginas.split("-")[1]}`, r.doi && `DO  - ${r.doi}`, r.url && `UR  - ${r.url}`, r.resumo && `AB  - ${r.resumo.replace(/\s+/g, " ")}`, "ER  - "].filter(Boolean).join("\n")).join("\n\n");
}
