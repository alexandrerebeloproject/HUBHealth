/** Mini-parser de Markdown (sem HTML): devolve uma árvore simples que o React desenha com segurança. */
export type Inline =
  | { t: "text"; v: string } | { t: "b"; c: Inline[] } | { t: "i"; c: Inline[] } | { t: "code"; v: string }
  | { t: "a"; href: string; c: Inline[] } | { t: "cite"; n: number } | { t: "tag"; k: "FACTO" | "INFERÊNCIA" | "HIPÓTESE"; rest: Inline[] };
export interface Item { c: Inline[]; filhos: Block[] }
export type Block =
  | { t: "h"; n: number; c: Inline[] } | { t: "p"; c: Inline[] } | { t: "hr" } | { t: "quote"; c: Block[] }
  | { t: "ul"; items: Item[] } | { t: "ol"; start: number; items: Item[] } | { t: "code"; v: string }
  | { t: "table"; head: Inline[][]; rows: Inline[][][] };

const TAGS = ["FACTO", "INFERÊNCIA", "INFERENCIA", "HIPÓTESE", "HIPOTESE"];
const RE_SRC = /(`[^`\n]+`)|(\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\))|(\[F\d+(?:\s*[,;]\s*F?\d+)*\])|(\*\*([^*\n]+?)\*\*)|(__([^_\n]+?)__)|(\*(?![\s*])([^*\n]+?)\*)|(?<![\w])(_(?![\s_])([^_\n]+?)_)(?![\w])/;

export function parseInline(s: string): Inline[] {
  const RE = new RegExp(RE_SRC.source, "g"); // instância própria: a função é recursiva
  const out: Inline[] = []; let last = 0; let m: RegExpExecArray | null;
  const push = (v: string) => { if (v) out.push({ t: "text", v }); };
  while ((m = RE.exec(s))) {
    push(s.slice(last, m.index)); last = m.index + m[0].length;
    if (m[1]) out.push({ t: "code", v: m[1].slice(1, -1) });
    else if (m[2]) out.push({ t: "a", href: m[4], c: parseInline(m[3]) });
    else if (m[5]) for (const n of m[5].match(/\d+/g)!) out.push({ t: "cite", n: Number(n) });
    else if (m[6] || m[8]) {
      const inner = (m[7] ?? m[9]) as string;
      const tag = TAGS.find((x) => inner.toUpperCase().startsWith(x));
      if (tag) {
        const k = tag.startsWith("INF") ? "INFERÊNCIA" : tag.startsWith("HIP") ? "HIPÓTESE" : "FACTO";
        const rest = inner.slice(tag.length).replace(/^\s*[\/:\-–—]?\s*/, "");
        out.push({ t: "tag", k, rest: parseInline(rest) });
      } else out.push({ t: "b", c: parseInline(inner) });
    } else out.push({ t: "i", c: parseInline((m[11] ?? m[13]) as string) });
  }
  push(s.slice(last)); return out;
}

const LI = /^(\s*)([*\-•]|\d+[.)])\s+(.*)$/;
const isTableSep = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l) && l.includes("|");
const cells = (l: string) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());

export function parseMd(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n"); const out: Block[] = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const f = l.match(/^\s*```/);
    if (f) { const buf: string[] = []; i++; while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]); i++; out.push({ t: "code", v: buf.join("\n") }); continue; }
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) { out.push({ t: "h", n: Math.min(h[1].length, 4), c: parseInline(h[2].replace(/\s*#+\s*$/, "")) }); i++; continue; }
    if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(l)) { out.push({ t: "hr" }); i++; continue; }
    if (/^\s*>/.test(l)) { const buf: string[] = []; while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, "")); out.push({ t: "quote", c: parseMd(buf.join("\n")) }); continue; }
    if (l.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = cells(l).map(parseInline); i += 2; const rows: Inline[][][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(cells(lines[i++]).map(parseInline));
      out.push({ t: "table", head, rows }); continue;
    }
    if (LI.test(l)) { const r = lista(lines, i, 0); out.push(r.b); i = r.i; continue; }
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*```|\s*>)/.test(lines[i]) && !LI.test(lines[i]) && !(lines[i].includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))) buf.push(lines[i++].trim());
    out.push({ t: "p", c: parseInline(buf.join(" ")) });
  }
  return out;
}

/** Lista (com sub-listas por indentação). */
function lista(lines: string[], i: number, base: number): { b: Block; i: number } {
  const first = lines[i].match(LI)!; const ord = /\d/.test(first[2]);
  const items: Item[] = [];
  while (i < lines.length) {
    const m = lines[i].match(LI); if (!m) break;
    const ind = m[1].replace(/\t/g, "  ").length;
    if (ind < base) break;
    if (ind > base) { // sub-lista do último item
      const r = lista(lines, i, ind); if (items.length) items[items.length - 1].filhos.push(r.b); else items.push({ c: [], filhos: [r.b] }); i = r.i; continue;
    }
    if (/\d/.test(m[2]) !== ord) break;
    const item: Item = { c: [], filhos: [] }; let texto = m[3]; i++;
    while (i < lines.length && lines[i].trim() && !LI.test(lines[i]) && !/^\s*(#{1,6}\s|```|>)/.test(lines[i])) texto += " " + lines[i++].trim();
    item.c = parseInline(texto); items.push(item);
  }
  return { b: ord ? { t: "ol", start: parseInt(first[2], 10) || 1, items } : { t: "ul", items }, i };
}
