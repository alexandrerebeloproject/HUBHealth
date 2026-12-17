import { SourceRef } from "../lib/store";

const esc = (s: string) => s.replace(/[{}\\]/g, (c) => `\\${c}`).replace(/\s+/g, " ").trim();
const chave = (r: SourceRef, i: number, usadas: Set<string>) => { const base = ((r.doi ?? "").replace(/[^a-z0-9]+/gi, "").slice(-14) || r.title.normalize("NFD").replace(/[^a-z0-9]+/gi, "").slice(0, 10) || "ref") + (r.year ?? ""); let k = base || `ref${i}`; let n = 1; while (usadas.has(k)) k = `${base}${String.fromCharCode(96 + ++n)}`; usadas.add(k); return k; };
const tipoBib = (r: SourceRef) => (/guideline|diretriz|protocolo|livro|book/i.test(r.type) ? "misc" : "article");

/** Referências únicas (por DOI ou título), preservando a ordem. */
export function unicas(refs: SourceRef[]): SourceRef[] {
  const v = new Set<string>(); return refs.filter((r) => { const k = (r.doi ?? "").toLowerCase() || r.title.toLowerCase().trim(); if (!k || v.has(k)) return false; v.add(k); return true; });
}
export function toBibtex(refs: SourceRef[]): string {
  const usadas = new Set<string>();
  return unicas(refs).map((r, i) => {
    const campos = [["title", `{${esc(r.title)}}`], r.year ? ["year", `{${r.year}}`] : null, r.doi ? ["doi", `{${esc(r.doi)}}`] : null, r.url ? ["url", `{${esc(r.url)}}`] : null, ["note", `{Tipo: ${esc(r.type)}${r.origin === "local" ? "; documento da biblioteca local" : ""}}`]].filter(Boolean) as string[][];
    return `@${tipoBib(r)}{${chave(r, i, usadas)},\n${campos.map(([k, v]) => `  ${k} = ${v}`).join(",\n")}\n}`;
  }).join("\n\n");
}
export function toRis(refs: SourceRef[]): string {
  return unicas(refs).map((r) => ["TY  - " + (tipoBib(r) === "article" ? "JOUR" : "GEN"), `TI  - ${r.title.replace(/\s+/g, " ").trim()}`, r.year ? `PY  - ${r.year}` : "", r.doi ? `DO  - ${r.doi}` : "", r.url ? `UR  - ${r.url}` : "", `N1  - Tipo: ${r.type}`, "ER  - "].filter(Boolean).join("\n")).join("\n\n");
}
