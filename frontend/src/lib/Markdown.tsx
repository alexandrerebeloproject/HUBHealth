import { ReactNode } from "react";
import { Block, Inline, parseMd } from "./markdown";

const TAGCLS = { FACTO: "facto", "INFERÊNCIA": "inf", "HIPÓTESE": "hip" } as const;

function Il({ c, onCite }: { c: Inline[]; onCite?: (n: number) => void }): ReactNode {
  return <>{c.map((x, k) => {
    switch (x.t) {
      case "text": return x.v;
      case "b": return <strong key={k}><Il c={x.c} onCite={onCite} /></strong>;
      case "i": return <em key={k}><Il c={x.c} onCite={onCite} /></em>;
      case "code": return <code key={k}>{x.v}</code>;
      case "a": return <a key={k} href={x.href} target="_blank" rel="noreferrer noopener"><Il c={x.c} onCite={onCite} /></a>;
      case "cite": return onCite
        ? <button key={k} className="cite-chip" onClick={() => onCite(x.n)} title={`Abrir fonte F${x.n}`}>F{x.n}</button>
        : <span key={k} className="cite-chip">F{x.n}</span>;
      case "tag": return <span key={k}><span className={`md-tag ${TAGCLS[x.k]}`}>{x.k}</span> <strong><Il c={x.rest} onCite={onCite} /></strong></span>;
    }
  })}</>;
}

function Bl({ b, onCite }: { b: Block; onCite?: (n: number) => void }): ReactNode {
  switch (b.t) {
    case "h": { const H = (`h${b.n + 1}` as "h2" | "h3" | "h4" | "h5"); return <H className="md-h"><Il c={b.c} onCite={onCite} /></H>; }
    case "p": return <p><Il c={b.c} onCite={onCite} /></p>;
    case "hr": return <hr />;
    case "quote": return <blockquote>{b.c.map((x, k) => <Bl key={k} b={x} onCite={onCite} />)}</blockquote>;
    case "code": return <pre><code>{b.v}</code></pre>;
    case "ul": case "ol": {
      const L = b.t === "ul" ? "ul" : "ol";
      return <L start={b.t === "ol" ? b.start : undefined}>{b.items.map((it, k) => <li key={k}><Il c={it.c} onCite={onCite} />{it.filhos.map((f, j) => <Bl key={j} b={f} onCite={onCite} />)}</li>)}</L>;
    }
    case "table": return <div className="md-table"><table><thead><tr>{b.head.map((c, k) => <th key={k}><Il c={c} onCite={onCite} /></th>)}</tr></thead><tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}><Il c={c} onCite={onCite} /></td>)}</tr>)}</tbody></table></div>;
  }
}

/** Texto das respostas da IA, formatado. O conteúdo é o mesmo; só muda a apresentação (sem HTML cru). */
export default function Markdown({ text, onCite }: { text: string; onCite?: (n: number) => void }) {
  return <div className="md">{parseMd(text).map((b, k) => <Bl key={k} b={b} onCite={onCite} />)}</div>;
}
