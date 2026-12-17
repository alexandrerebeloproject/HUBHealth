import { useEffect, useState } from "react";
import { caseToMarkdown } from "../../caso/export";
import { Conversation, deleteConversation, listAllConversations } from "../../lib/store";
import CaseView from "../chat/CaseView";

export default function Casos() {
  const [list, setList] = useState<Conversation[]>([]); const [open, setOpen] = useState<Conversation | null>(null); const [q, setQ] = useState("");
  const load = () => listAllConversations().then((l) => setList(l.filter((c) => c.messages.some((m) => m.caso)))).catch(() => {});
  useEffect(() => { load(); }, []);
  const shown = list.filter((c) => !q || c.title.toLowerCase().includes(q.toLowerCase()));
  const caso = open?.messages.find((m) => m.caso)?.caso;
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Casos analisados</h3>
        <input className="search" style={{ width: "100%" }} placeholder="Filtrar por título…" value={q} onChange={(e) => setQ(e.target.value)} />
        {shown.length === 0 && <p className="hint">Ainda não há casos analisados. Use «Consulta Geral → Novo caso» ou o modo «Caso completo» no chat.</p>}
        {shown.map((c) => (
          <div key={c.id} className="hit">
            <button className="src" onClick={() => setOpen(c)}>{c.title}</button>
            <span className="hint">{new Date(c.updated).toLocaleString("pt-PT")} · {c.profile}</span>
            <button className="src" onClick={async () => { if (window.confirm("Apagar este caso?")) { await deleteConversation(c.id); if (open?.id === c.id) setOpen(null); load(); } }}>apagar</button>
          </div>
        ))}
      </div>
      {open && caso && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>{open.title}</h3>
          <details><summary className="hint">Texto do caso</summary><pre className="hint" style={{ whiteSpace: "pre-wrap" }}>{open.messages[0].content}</pre></details>
          <CaseView r={caso} />
          <button className="btn" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([caseToMarkdown(open.messages[0].content, caso, new Date(open.updated))], { type: "text/markdown" })); a.download = `caso-${new Date(open.updated).toISOString().slice(0, 10)}.md`; a.click(); }}>Exportar para Markdown</button>
        </div>
      )}
    </div>
  );
}
