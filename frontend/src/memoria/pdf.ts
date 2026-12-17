const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])_(.+?)_(?=[\s).,;:]|$)/g, "$1<em>$2</em>");

/** Conversor mínimo de Markdown (títulos, listas, negrito/itálico, blocos de código) para HTML imprimível. */
export function mdToHtml(md: string): string {
  const out: string[] = []; let lista = false, codigo = false;
  const fecha = () => { if (lista) { out.push("</ul>"); lista = false; } };
  for (const l of md.split("\n")) {
    if (l.startsWith("```")) { fecha(); out.push(codigo ? "</pre>" : "<pre>"); codigo = !codigo; continue; }
    if (codigo) { out.push(esc(l)); continue; }
    const h = l.match(/^(#{1,4})\s+(.*)$/); if (h) { fecha(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (/^\s*[-*]\s+/.test(l)) { if (!lista) { out.push("<ul>"); lista = true; } out.push(`<li>${inline(l.replace(/^\s*[-*]\s+/, ""))}</li>`); continue; }
    fecha(); if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  fecha(); if (codigo) out.push("</pre>"); return out.join("\n");
}
export const paginaImprimivel = (titulo: string, md: string) => `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>body{font:12pt/1.45 Georgia,serif;max-width:780px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:20pt}h2{font-size:15pt;border-bottom:1px solid #999}h3{font-size:12.5pt}pre{white-space:pre-wrap;background:#f3f3f3;padding:8px}li{margin:2px 0}@media print{body{margin:0}}</style></head><body>${mdToHtml(md)}</body></html>`;
export function imprimir(titulo: string, md: string) {
  const w = window.open("", "_blank"); if (!w) throw new Error("O navegador bloqueou a janela. Permita pop-ups para este site e tente de novo.");
  w.document.write(paginaImprimivel(titulo, md)); w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}
