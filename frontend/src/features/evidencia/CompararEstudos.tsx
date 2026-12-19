import { useState } from "react";
import { baixar } from "../../lib/baixar";
import { certeza, ROB_TXT, robGlobal } from "../../evidencia/grade";
import { colecoes, listarRefs, Ref } from "../../evidencia/refs";
import { useArmazem } from "./usar";
import { Icone } from "../../lib/Icone";

const COLS: { k: string; l: string; v: (r: Ref) => string }[] = [
  { k: "estudo", l: "Estudo", v: (r) => `${r.autores[0]?.split(",")[0] ?? r.titulo.slice(0, 40)}${r.autores.length > 1 ? " et al." : ""} ${r.ano ?? ""}`.trim() },
  { k: "desenho", l: "Desenho", v: (r) => r.ficha?.desenho ?? r.tipo },
  { k: "n", l: "n", v: (r) => r.ficha?.n ?? "" },
  { k: "P", l: "População", v: (r) => r.ficha?.P ?? "" },
  { k: "I", l: "Intervenção", v: (r) => r.ficha?.I ?? "" },
  { k: "C", l: "Comparador", v: (r) => r.ficha?.C ?? "" },
  { k: "O", l: "Resultado", v: (r) => r.ficha?.O ?? "" },
  { k: "res", l: "Efeito principal", v: (r) => r.ficha?.resultado ?? "" },
  { k: "rob", l: "Risco de viés", v: (r) => (r.ficha ? ROB_TXT[robGlobal(r.ficha)] : "") },
  { k: "grade", l: "GRADE", v: (r) => (r.ficha ? certeza(r.ficha) : "") },
];
const csvCel = (s: string) => `"${s.replace(/"/g, '""').replace(/\s+/g, " ")}"`;
export const tabelaCsv = (l: Ref[]) => "\ufeff" + [COLS.map((c) => csvCel(c.l)).join(";"), ...l.map((r) => COLS.map((c) => csvCel(c.v(r))).join(";"))].join("\r\n");
export const tabelaMd = (l: Ref[]) => [`| ${COLS.map((c) => c.l).join(" | ")} |`, `|${COLS.map(() => "---").join("|")}|`, ...l.map((r) => `| ${COLS.map((c) => c.v(r).replace(/\|/g, "/").replace(/\s+/g, " ") || "—").join(" | ")} |`)].join("\n");

export default function CompararEstudos({ abrirFicha }: { abrirFicha: (id: string) => void }) {
  const refs = useArmazem(listarRefs); const [col, setCol] = useState(""); const [so, setSo] = useState(true); const [msg, setMsg] = useState("");
  const l = refs.filter((r) => (!col || r.colecoes.includes(col)) && (!so || r.ficha));
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Tabela comparativa de estudos</h3>
      <p className="hint">Usa as fichas de leitura crítica. Escolha uma coleção para comparar os estudos de uma pergunta.</p>
      <div className="ev-barra">
        <select className="search" aria-label="Coleção" value={col} onChange={(e) => setCol(e.target.value)}><option value="">Todas as coleções</option>{colecoes(refs).map((c) => <option key={c}>{c}</option>)}</select>
        <label className="hint"><input type="checkbox" checked={so} onChange={(e) => setSo(e.target.checked)} /> só com ficha</label>
        <button className="btn" disabled={!l.length} onClick={() => baixar("tabela-estudos.csv", tabelaCsv(l), "text/csv")}><Icone n="descarregar" /> CSV (Excel)</button>
        <button className="btn" disabled={!l.length} onClick={() => { navigator.clipboard?.writeText(tabelaMd(l)); setMsg("Tabela copiada em Markdown ✓"); }}>Copiar (Markdown)</button>
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
      {!l.length ? <p className="hint">Sem estudos {so ? "com ficha " : ""}nesta seleção.</p> : (
        <div className="md-table"><table className="ev-tab"><thead><tr>{COLS.map((c) => <th key={c.k}>{c.l}</th>)}</tr></thead>
          <tbody>{l.map((r) => <tr key={r.id}>{COLS.map((c) => <td key={c.k} className={c.k === "grade" ? `grade g-${c.v(r).replace(" ", "-")}` : ""}>{c.k === "estudo" ? <button className="calc-nome" onClick={() => abrirFicha(r.id)} title={r.titulo}>{c.v(r)}</button> : c.v(r) || "—"}</td>)}</tr>)}</tbody></table></div>
      )}
    </div>
  );
}
