import { useEffect, useRef, useState } from "react";
import Markdown from "../../lib/Markdown";
import { addNota } from "../../memoria/store";
import { allDocs, DocRec } from "../../rag/db";
import { openCitation } from "../../rag/open";
import { compararGuidelines, Excerto, excertosPorDoc } from "../../evidencia/ia";
import { Icone } from "../../lib/Icone";

export default function Guidelines() {
  const [docs, setDocs] = useState<DocRec[]>([]); const [sel, setSel] = useState<number[]>([]); const [tema, setTema] = useState("");
  const [ex, setEx] = useState<Excerto[]>([]); const [txt, setTxt] = useState(""); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [todos, setTodos] = useState(false);
  const ac = useRef<AbortController | null>(null);
  useEffect(() => { allDocs().then((d) => setDocs(d.filter((x) => x.status === "ok").sort((a, b) => a.title.localeCompare(b.title, "pt")))).catch(() => setDocs([])); }, []);
  const vis = docs.filter((d) => todos || d.type === "guideline" || d.type === "protocolo" || sel.includes(d.id!));
  const alterna = (id: number) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : sel.length < 4 ? [...sel, id] : sel);
  const comparar = async () => {
    setBusy(true); setTxt(""); setMsg(""); ac.current = new AbortController();
    try {
      const e = await excertosPorDoc(sel, tema); setEx(e);
      if (!e.length) { setMsg("Sem texto nesses documentos."); return; }
      const r = await compararGuidelines(tema, e, (t) => setTxt((x) => x + t), ac.current.signal); setTxt(r);
    } catch (e: any) { setMsg(e?.message ?? "Erro"); } finally { setBusy(false); }
  };
  const rot = [...new Map(ex.map((e) => [e.rotulo, e.doc])).entries()];
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Comparador de guidelines</h3>
      <p className="hint">Escolha 2 a 4 documentos da sua pasta local (ex.: ERC vs AHA, KDIGO vs protocolo do serviço) e um tema. A IA compara só os excertos encontrados, com citação da página. Os excertos são enviados ao modelo escolhido nas Definições.</p>
      {!docs.length && <p className="hint">Sem documentos indexados. Indexe a pasta em «Fontes &amp; Pasta Local».</p>}
      <label className="hint"><input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} /> mostrar todos os documentos (não só guidelines/protocolos)</label>
      <div className="ev-docs">{vis.map((d) => <label key={d.id} className={`calc-chip ${sel.includes(d.id!) ? "active" : ""}`}><input type="checkbox" checked={sel.includes(d.id!)} onChange={() => alterna(d.id!)} /> <span className="calc-nome">{d.title.slice(0, 70)}{d.year ? ` (${d.year})` : ""}</span></label>)}</div>
      <form className="ev-barra" onSubmit={(e) => { e.preventDefault(); comparar(); }}>
        <input className="search" style={{ flex: 1 }} aria-label="Tema a comparar" placeholder="ex.: dose de adrenalina e intervalo; alvo de potássio; anticoagulação" value={tema} onChange={(e) => setTema(e.target.value)} />
        <button className="btn primary" disabled={busy || sel.length < 2 || !tema.trim()}>{busy ? "A comparar…" : "Comparar"}</button>
        {busy && <button type="button" className="btn" onClick={() => ac.current?.abort()}>Parar</button>}
      </form>
      {rot.length > 0 && <p className="hint">{rot.map(([r, d]) => `${r} = ${d.title}`).join(" · ")}</p>}
      {msg && <p className="msg err">{msg}</p>}
      {txt && <div className="md ev-resp"><Markdown text={txt} /></div>}
      {ex.length > 0 && <details><summary className="hint">Excertos usados ({ex.length})</summary>{ex.map((e, i) => <div key={i} className="hit"><button className="ci-btn" onClick={() => openCitation(e.doc.path, e.page).catch((x) => setMsg(x.message))}>{e.rotulo}{e.page ? ` p.${e.page}` : ""} <Icone n="externo" /></button><span className="hint">{e.texto.slice(0, 300)}…</span></div>)}</details>}
      {txt && !busy && <button className="btn" onClick={() => { addNota({ escopo: "global", texto: `Comparação de guidelines — ${tema}\n${rot.map(([r, d]) => `${r} = ${d.title}`).join("; ")}\n\n${txt}`, tags: ["guidelines"] }); setMsg(""); setTxt((t) => t); window.alert("Guardado na Memória."); }}>Guardar na Memória</button>}
    </div>
  );
}
