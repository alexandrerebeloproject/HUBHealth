import { useEffect, useRef, useState } from "react";
import { bilingualQuery, generateQueries } from "../../brain/queries";
import { loadSettings, saveSettings } from "../../lib/store";
import { estadoVetores, gerarVetores, limparVetores } from "../../rag/semantica";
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
  const [translate, setTranslate] = useState(true); const [modo, setModo] = useState("");
  const abort = useRef<AbortController | null>(null);
  const running = !!prog && !prog.finished;

  const refresh = async () => { const s = await libraryStats(); setDocs(s.docs); setChunks(s.chunks); setLib(await libraryStatus()); };
  useEffect(() => { refresh().catch(() => {}); }, []);

  const start = async (full = false) => {
    setMsg(""); abort.current = new AbortController();
    try {
      await reindex((p) => { setProg(p); if (p.finished || p.done % 5 === 0) refresh().catch(() => {}); }, abort.current.signal, full);
      await refresh(); window.dispatchEvent(new Event("scc-indexado"));
    } catch (e: any) { setMsg(e.message ?? String(e)); }
  };

  const byType = docs.filter((d) => d.status === "ok").reduce<Record<string, number>>((a, d) => ((a[d.type] = (a[d.type] ?? 0) + 1), a), {});
  const bad = docs.filter((d) => d.status !== "ok");

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 16 }}>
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
        <p className="hint">A indexação lê os ficheiros no browser, só em leitura. Mantenha o separador aberto até acabar. PDFs digitalizados (só imagem, sem texto) não são indexados; para prints e fotos use «Texto» (ícone T) no chat (OCR local).</p>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Pesquisar na biblioteca</h3>
        <form onSubmit={async (e) => { e.preventDefault(); const s = loadSettings(); setModo(""); setHits(await searchLibrary(translate ? bilingualQuery(q, await generateQueries(q, s)) : q, 8, s.semantic_search ? { url: s.ollama_url, model: s.ollama_embed_model, pergunta: q } : undefined, (m, av) => setModo(av ?? (m === "híbrida" ? "Pesquisa híbrida: palavras + significado." : "")))); }} style={{ display: "flex", gap: 8 }}>
          <input style={{ flex: 1, minWidth: 0 }} className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ex.: anticoagulação na fibrilhação auricular" />
          <button className="btn">Pesquisar</button>
        </form>
        <label className="hint"><input type="checkbox" checked={translate} onChange={(e) => setTranslate(e.target.checked)} /> Pesquisar também em inglês/português (a IA traduz a pergunta)</label>
        {modo && <p className="hint">{modo}</p>}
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

/** Pesquisa por significado: embeddings gerados pelo Ollama no próprio PC. */
function Semantica() {
  const [st, setSt] = useState(loadSettings()); const [est, setEst] = useState<{ feitos: number; total: number } | null>(null);
  const [prog, setProg] = useState<{ feitos: number; total: number } | null>(null); const [msg, setMsg] = useState(""); const ab = useRef<AbortController | null>(null);
  const atualizar = () => estadoVetores(loadSettings().ollama_embed_model).then(setEst).catch(() => {});
  useEffect(() => { atualizar(); }, []);
  const set = (p: Partial<typeof st>) => { const n = { ...loadSettings(), ...p }; saveSettings(n); setSt(n); if (p.ollama_embed_model) atualizar(); };
  const gerar = async () => {
    setMsg(""); ab.current = new AbortController(); const s = loadSettings();
    try { await gerarVetores(s.ollama_url, s.ollama_embed_model, (feitos, total) => setProg({ feitos, total }), ab.current.signal); }
    catch (e: any) { if (e?.name !== "AbortError") setMsg(e?.message ?? String(e)); }
    setProg(null); atualizar();
  };
  useEffect(() => { const h = () => { if (loadSettings().semantic_search) gerar(); else atualizar(); }; window.addEventListener("scc-indexado", h); return () => window.removeEventListener("scc-indexado", h); }, []);
  const a_correr = !!prog;
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Pesquisa por significado (Ollama, local)</h3>
      <p className="hint">Além das palavras, a app compara o <b>significado</b> da pergunta com cada excerto, por isso uma pergunta em português encontra artigos em inglês mesmo sem palavras em comum. Os vetores são calculados pelo Ollama no seu PC (nada sai do computador). Na 1.ª vez, no terminal: <code>ollama pull {st.ollama_embed_model}</code> (≈1,2 GB para o bge-m3).</p>
      <label className="hint" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={st.semantic_search} onChange={(e) => set({ semantic_search: e.target.checked })} /> Usar pesquisa por significado no chat e na pesquisa da biblioteca</label>
      <label className="hint">Modelo de embeddings <input className="search" value={st.ollama_embed_model} onChange={(e) => set({ ollama_embed_model: e.target.value.trim() })} style={{ marginLeft: 6 }} /></label>
      {est && <p>{est.feitos}/{est.total} excertos com vetor{est.total > 0 && est.feitos === est.total ? " ✓" : ""}</p>}
      {prog && <><progress value={prog.feitos} max={Math.max(1, prog.total)} style={{ width: "100%" }} /><div className="hint">{prog.feitos}/{prog.total} — pode continuar a usar a app; mantenha este separador aberto.</div></>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" disabled={a_correr || !est?.total} onClick={gerar}>{est && est.feitos > 0 && est.feitos < est.total ? "Continuar a gerar vetores" : "Gerar vetores"}</button>
        {a_correr && <button className="btn" onClick={() => ab.current?.abort()}>Parar</button>}
        <button className="btn" disabled={a_correr} onClick={async () => { if (window.confirm("Apagar todos os vetores? (pode voltar a gerá-los)")) { await limparVetores(); atualizar(); } }}>Apagar vetores</button>
      </div>
      {msg && <p className="badge err" role="alert">{msg}</p>}
      <p className="hint">Com a opção ligada, quando indexar documentos novos os vetores são gerados a seguir. Se o Ollama estiver desligado, a pesquisa continua a funcionar só por palavras.</p>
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
      {tab === 0 && <><Biblioteca /><div style={{ marginTop: 16 }}><Semantica /></div></>}
      {tab === 1 && <Documentos />}
      {tab === 2 && <Externas />}
    </div>
  );
}
