import { useEffect, useMemo, useState } from "react";
import { baixar } from "../../lib/baixar";
import { addNota } from "../../memoria/store";
import { allChunks, allDocs, ChunkRec, DocRec } from "../../rag/db";
import { openCitation } from "../../rag/open";
import { addDestaque, Cor, delDestaque, Destaque, destaquesMd, listarDestaques, segmentos, setDestaque } from "../../evidencia/destaques";
import { useArmazem } from "./usar";
import { Icone } from "../../lib/Icone";

const CORES: Cor[] = ["amarelo", "verde", "rosa", "azul"];

export default function Leitor() {
  const [docs, setDocs] = useState<DocRec[]>([]); const [docId, setDocId] = useState<number | null>(null); const [chunks, setChunks] = useState<ChunkRec[]>([]);
  const [q, setQ] = useState(""); const [cor, setCor] = useState<Cor>("amarelo"); const [msg, setMsg] = useState(""); const [selTxt, setSelTxt] = useState<{ t: string; page: number | null } | null>(null);
  const todos = useArmazem(() => listarDestaques());
  useEffect(() => { allDocs().then((d) => setDocs(d.filter((x) => x.status === "ok").sort((a, b) => a.title.localeCompare(b.title, "pt")))).catch(() => setDocs([])); }, []);
  useEffect(() => { if (docId === null) return; allChunks().then((c) => setChunks(c.filter((x) => x.docId === docId))); }, [docId]);
  const doc = docs.find((d) => d.id === docId);
  const paginas = useMemo(() => { const m = new Map<number | null, string[]>(); chunks.forEach((c) => m.set(c.page, [...(m.get(c.page) ?? []), c.text])); return [...m].map(([page, t]) => ({ page, texto: t.join("\n") })); }, [chunks]);
  const doDoc = todos.filter((d) => d.docId === docId);
  const capturar = (page: number | null) => { const s = window.getSelection()?.toString().trim(); setSelTxt(s && s.length > 2 ? { t: s, page } : null); };
  const destacar = () => { if (!selTxt || !doc) return; addDestaque({ docId: doc.id!, path: doc.path, docTitulo: doc.title, page: selTxt.page, texto: selTxt.t, nota: "", cor }); setSelTxt(null); window.getSelection()?.removeAllRanges(); setMsg("Destacado ✓"); };
  const docsVis = docs.filter((d) => !q || d.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="ev-leitor">
      <aside className="card ev-lat">
        <h3 style={{ marginTop: 0 }}>Leitor &amp; destaques</h3>
        <input className="search" type="search" aria-label="Procurar documento" placeholder="Procurar documento…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
        {!docs.length && <p className="hint">Sem documentos indexados. Indexe a pasta em «Fontes &amp; Pasta Local».</p>}
        <ul className="ev-docl">{docsVis.map((d) => <li key={d.id}><button className={`calc-nome ${d.id === docId ? "ativo" : ""}`} onClick={() => setDocId(d.id!)}>{d.title}{todos.some((x) => x.docId === d.id) ? <> <Icone n="marcador" /></> : ""}</button></li>)}</ul>
        <h4>Todos os destaques ({todos.length})</h4>
        {todos.length > 0 && <div className="ev-barra"><button className="btn" onClick={() => baixar("destaques.md", destaquesMd(todos), "text/markdown")}><Icone n="descarregar" /> Markdown</button></div>}
      </aside>
      <section className="card ev-texto">
        {!doc ? <p className="hint">Escolha um documento à esquerda. Selecione texto com o rato e carregue em «Destacar». O texto vem do índice (pode não ter a formatação do PDF); use «abrir original» para ver a página.</p> : <>
          <div className="ev-barra ev-fixo">
            <strong style={{ flex: 1 }}>{doc.title}</strong>
            {CORES.map((c) => <button key={c} className={`ev-cor c-${c} ${cor === c ? "ativo" : ""}`} aria-label={`Cor ${c}`} onClick={() => setCor(c)} />)}
            <button className="btn primary" disabled={!selTxt} onClick={destacar}><Icone n="marcador" /> Destacar{selTxt ? ` (${selTxt.t.length} car.)` : ""}</button>
            {msg && <span className="hint" role="status">{msg}</span>}
          </div>
          {paginas.map((pg) => (
            <div key={String(pg.page)} className="ev-pag" onMouseUp={() => capturar(pg.page)}>
              <p className="hint">{pg.page ? `Página ${pg.page}` : "Texto"} · <button className="ci-btn" onClick={() => openCitation(doc.path, pg.page).catch((e) => setMsg(e.message))}>abrir original <Icone n="externo" /></button></p>
              <p className="ev-p">{segmentos(pg.texto, doDoc).map((s, i) => s.d ? <mark key={i} className={`c-${s.d.cor}`} title="Destaque">{s.t}</mark> : <span key={i}>{s.t}</span>)}</p>
            </div>
          ))}
        </>}
      </section>
      {doc && <aside className="card ev-lat">
        <h4 style={{ marginTop: 0 }}>Destaques deste documento</h4>
        {!doDoc.length && <p className="hint">Ainda sem destaques.</p>}
        {doDoc.map((d: Destaque) => (
          <div key={d.id} className={`ev-dest c-${d.cor}`}>
            <p>“{d.texto.slice(0, 300)}”{d.page ? <span className="hint"> p. {d.page}</span> : null}</p>
            <textarea className="search" rows={2} placeholder="Anotação…" defaultValue={d.nota} onBlur={(e) => setDestaque(d.id, { nota: e.target.value })} />
            <div className="ev-barra">
              <button className="ci-btn" onClick={() => { addNota({ escopo: "global", texto: `«${d.texto}» — ${d.docTitulo}${d.page ? `, p. ${d.page}` : ""}${d.nota ? `\n${d.nota}` : ""}`, tags: ["destaque"] }); setMsg("Enviado para a Memória ✓"); }}>→ Memória</button>
              <button className="ci-btn" onClick={() => delDestaque(d.id)}>apagar</button>
            </div>
          </div>
        ))}
      </aside>}
    </div>
  );
}
