import { useState } from "react";
import { baixar } from "../../lib/baixar";
import { auditoriaCsv, limparAuditoria, listarAuditoria } from "../../lib/auditoria";
import { Icone } from "../../lib/Icone";

/** Registo de auditoria: que pedidos saíram para a IA (metadados apenas). */
export default function Auditoria() {
  const [l, setL] = useState(listarAuditoria); const [n, setN] = useState(30);
  const ext = l.filter((e) => e.provider === "gemini");
  return (
    <div className="card audit" style={{ marginTop: 14 }}>
      <h3 style={{ marginTop: 0 }}>Registo de auditoria</h3>
      <p className="hint">Cada pedido a um modelo de IA fica aqui registado: quando, que fornecedor e modelo, para quê e quantos caracteres foram enviados. <strong>O conteúdo nunca é guardado.</strong> Fica só neste computador. {l.length} pedidos · {ext.length} enviados para fora do computador (Gemini) · {l.length - ext.length} locais (Ollama).</p>
      <div className="ev-barra">
        <button className="btn" disabled={!l.length} onClick={() => baixar("auditoria-ia.csv", auditoriaCsv(l), "text/csv")}><Icone n="descarregar" /> CSV</button>
        <button className="btn" disabled={!l.length} onClick={() => { if (window.confirm("Apagar o registo de auditoria?")) { limparAuditoria(); setL([]); } }}>Limpar</button>
        <button className="btn" onClick={() => setL(listarAuditoria())}>Atualizar</button>
      </div>
      {l.length > 0 && <div className="md-table"><table><thead><tr><th>Data</th><th>Fornecedor</th><th>Modelo</th><th>Finalidade</th><th>Caracteres</th><th>Anexos</th><th>Resultado</th></tr></thead>
        <tbody>{l.slice(0, n).map((e, i) => <tr key={i}><td>{new Date(e.t).toLocaleString("pt-PT")}</td><td>{e.provider === "gemini" ? <><Icone n="globo" /> Gemini (externo)</> : <><Icone n="portatil" /> Ollama (local)</>}</td><td>{e.modelo}</td><td>{e.fim}</td><td>{e.chars.toLocaleString("pt-PT")}</td><td>{e.anexos || ""}</td><td>{e.ok ? "ok" : `erro: ${e.erro}`}</td></tr>)}</tbody></table></div>}
      {l.length > n && <button className="ci-btn" onClick={() => setN(n + 100)}>ver mais</button>}
    </div>
  );
}
