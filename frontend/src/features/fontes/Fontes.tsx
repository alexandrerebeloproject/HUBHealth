import { useEffect, useRef, useState } from "react";
import { bilingualQuery, generateQueries } from "../../brain/queries";
import { loadSettings } from "../../lib/store";
import Externas from "./Externas";
import Documentos from "./Documentos";
import { fsSupported, libraryStatus, regrantLibrary } from "../../lib/store";
import { clearAll, DocRec } from "../../rag/db";
import { reindex, Progress } from "../../rag/ingest";
import { openCitation } from "../../rag/open";
import { Hit, invalidateIndex, libraryStats, searchLibrary } from "../../rag/search";

function Biblioteca() {
  const [docs, setDocs] = useState<DocRec[]>([]);
  const [chunks, setChunks] = useState(0);
  const [prog, setProg] = useState<Progress | null>(null);
  const [lib, setLib] = useState<{ name: string; granted: boolean } | null>(null);
  const [q, setQ] = useState(""); const [hits, setHits] = useState<Hit[] | null>(null);
  const [msg, setMsg] = useState("");
  const [translate, setTranslate] = useState(true);
  const abort = useRef<AbortController | null>(null);
  const running = !!prog && !prog.finished;

  const refresh = async () => { const s = await libraryStats(); setDocs(s.docs); setChunks(s.chunks); setLib(await libraryStatus()); };
  useEffect(() => { refresh().catch(() => {}); }, []);

  const start = async (full = false) => {
    setMsg(""); abort.current = new AbortController();
    try {
      await reindex((p) => { setProg(p); if (p.finished || p.done % 5 === 0) refresh().catch(() => {}); }, abort.current.signal, full);
      await refresh();
    } catch (e: any) { setMsg(e.message ?? String(e)); }
  };

  const byType = docs.filter((d) => d.status === "ok").reduce<Record<string, number>>((a, d) => ((a[d.type] = (a[d.type] ?? 0) + 1), a), {});
  const bad = docs.filter((d) => d.status !== "ok");

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Pasta local de artigos</h2>
        {!fsSupported() && <span className="badge err">Use o Chrome ou o Edge.</span>}
        {!lib && <p className="hint">Ainda não escolheu a pasta. Vá a Definições → Pasta de artigos.</p>}
        {lib && <p>Pasta: <strong>{lib.name}</strong> · {docs.filter((d) => d.status === "ok").length} documentos indexados · {chunks} excertos
          {bad.length > 0 && <> · <span className="badge warn">{bad.length} com problemas</span></>}</p>}
        {Object.keys(byType).length > 0 && <p className="hint">{Object.entries(byType).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {lib && !lib.granted && <button className="btn" onClick={async () => { await regrantLibrary(); await refresh(); }}>Renovar permissão</button>}
          <button className="btn" disabled={!lib || !lib.granted || running} onClick={() => start(false)}>Indexar / atualizar</button>
          <button className="btn" disabled={!lib || !lib.granted || running} onClick={() => start(true)}>Reindexar tudo</button>
          {running && <button className="btn" onClick={() => abort.current?.abort()}>Parar</button>}
          <button className="btn" disabled={running} onClick={async () => { await clearAll(); invalidateIndex(); setProg(null); await refresh(); }}>Limpar índice</button>
        </div>
        {prog && (
          <div style={{ marginTop: 12 }}>
            <progress value={prog.done} max={Math.max(1, prog.total)} style={{ width: "100%" }} />
            <div className="hint">{prog.done}/{prog.total} {running ? `· ${prog.current}` : "· concluído"}</div>
            {prog.errors.length > 0 && <details><summary className="hint">{prog.errors.length} avisos/erros</summary>
              <ul className="hint">{prog.errors.slice(0, 50).map((e, i) => <li key={i}>{e}</li>)}</ul></details>}
          </div>
        )}
        {msg && <p className="badge err" role="alert">{msg}</p>}
        <p className="hint">A indexação lê os ficheiros no browser, só em leitura. Mantenha o separador aberto até acabar. PDFs digitalizados (sem texto) não são lidos — falta OCR.</p>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Pesquisar na biblioteca</h3>
        <form onSubmit={async (e) => { e.preventDefault(); setHits(await searchLibrary(translate ? bilingualQuery(q, await generateQueries(q, loadSettings())) : q, 8)); }} style={{ display: "flex", gap: 8 }}>
          <input style={{ flex: 1 }} className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ex.: anticoagulação na fibrilhação auricular" />
          <button className="btn">Pesquisar</button>
        </form>
        <label className="hint"><input type="checkbox" checked={translate} onChange={(e) => setTranslate(e.target.checked)} /> Pesquisar também em inglês/português (a IA traduz a pergunta)</label>
        {hits && hits.length === 0 && <p className="hint">Sem resultados.</p>}
        {hits?.map((h, i) => (
          <div key={h.chunkId} className="hit">
            <button className="src" onClick={() => openCitation(h.doc.path, h.page).catch((e) => setMsg(e.message))}>
              [{i + 1}] {h.doc.title.slice(0, 90)}{h.doc.year ? ` (${h.doc.year})` : ""}{h.page ? ` · p.${h.page}` : ""}</button>
            <span className="badge">{h.doc.type}</span>{h.doc.specialties.map((s) => <span key={s} className="badge">{s}</span>)}
            <p className="hint">{h.text.slice(0, 320)}…</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const TABS = ["Indexação e pesquisa", "Documentos (escolher fontes)", "Fontes externas"];

export default function Fontes() {
  const [tab, setTab] = useState(0);
  return (
    <div>
      <div className="tabs" role="tablist" style={{ padding: 0, marginBottom: 12 }}>
        {TABS.map((n, i) => <button key={n} role="tab" aria-selected={tab === i} className={`tab ${tab === i ? "active" : ""}`} onClick={() => setTab(i)}>{n}</button>)}
      </div>
      {tab === 0 && <Biblioteca />}
      {tab === 1 && <Documentos />}
      {tab === 2 && <Externas />}
    </div>
  );
}
