import { useState } from "react";
import { generateQueries } from "../../brain/queries";
import { loadSettings, saveSettings, Settings } from "../../lib/store";
import { CONNECTORS, searchAll, SourceStatus } from "../../sources";
import { deepLinks } from "../../sources/links";
import { SourceItem } from "../../sources/types";
import { deItem, guardarRefs } from "../../evidencia/refs";
import { Icone } from "../../lib/Icone";

export default function Externas() {
  const [s, setS] = useState<Settings>(loadSettings());
  const [text, setText] = useState(""); const [qp, setQp] = useState(""); const [qg, setQg] = useState("");
  const [items, setItems] = useState<SourceItem[] | null>(null); const [status, setStatus] = useState<SourceStatus[]>([]);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ cochrane: false, systematic: false, meta: false, rct: false, guideline: false });
  const upd = (n: Settings) => { setS(n); saveSettings(n); };

  const gen = async () => { setBusy(true); const q = await generateQueries(text, s); setQp(q.pubmed); setQg(q.general); setBusy(false); };
  const go = async () => {
    setBusy(true);
    const keys = { ncbi: s.ncbi_key, s2: s.s2_key, youtube: s.youtube_key };
    const r = await searchAll({ pubmed: qp || text, general: qg || qp || text }, s.sources as any, keys, { ...f, limit: 8 });
    setItems(r.items); setStatus(r.status); setBusy(false);
  };

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Fontes externas</h3>
      <div className="hit">{CONNECTORS.map((c) => (
        <label key={c.id} className="hint"><input type="checkbox" checked={!!s.sources[c.id]} onChange={(e) => upd({ ...s, sources: { ...s.sources, [c.id]: e.target.checked } })} /> {c.label}</label>
      ))}</div>
      <div className="hit">
        {([["cochrane", "Cochrane"], ["systematic", "Revisão sistemática"], ["meta", "Meta-análise"], ["rct", "RCT"], ["guideline", "Guideline"]] as const).map(([k, l]) => (
          <label key={k} className="hint"><input type="checkbox" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} /> {l}</label>))}
        <span className="hint">(filtros aplicam-se ao PubMed)</span>
      </div>
      <details><summary className="hint">Chaves opcionais (ficam só neste browser)</summary>
        <div className="form" style={{ marginTop: 8 }}>
          <label>NCBI (opcional; sobe o limite de pedidos)<input type="password" value={s.ncbi_key} onChange={(e) => upd({ ...s, ncbi_key: e.target.value })} /></label>
          <label>Semantic Scholar (opcional)<input type="password" value={s.s2_key} onChange={(e) => upd({ ...s, s2_key: e.target.value })} /></label>
          <label>YouTube Data API v3 (obrigatória para YouTube)<input type="password" value={s.youtube_key} onChange={(e) => upd({ ...s, youtube_key: e.target.value })} /></label>
        </div></details>
      <textarea className="search" style={{ width: "100%", marginTop: 10 }} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Descreva a pergunta clínica (sem dados identificáveis)…" />
      <div style={{ display: "flex", gap: 8, margin: "8px 0", flexWrap: "wrap" }}>
        <button className="btn" disabled={busy || !text.trim()} onClick={gen}>Gerar pesquisa (PICO/MeSH) com IA</button>
      </div>
      <input className="search" style={{ width: "100%" }} value={qp} onChange={(e) => setQp(e.target.value)} placeholder="Query PubMed/PMC (operadores e MeSH; editável)" />
      <input className="search" style={{ width: "100%", marginTop: 8 }} value={qg} onChange={(e) => setQg(e.target.value)} placeholder="Palavras-chave simples (Semantic Scholar, OpenAlex, YouTube…) — para vídeos, acrescente ex.: «lecture» ou «tutorial»" />
      <div style={{ display: "flex", gap: 8, margin: "8px 0", flexWrap: "wrap" }}>
        <button className="btn" disabled={busy || !(qp || text).trim()} onClick={go}>{busy ? "A pesquisar…" : "Pesquisar fontes ativas"}</button>
        {deepLinks(qg || qp || text).map((l) => <a key={l.label} className="src" href={l.url} target="_blank" rel="noreferrer">{l.label} <Icone n="externo" /></a>)}
      </div>
      {status.map((x) => <span key={x.id} className={`badge ${x.ok ? "ok" : "err"}`} style={{ marginRight: 6 }}>{x.label}: {x.ok ? `${x.count}` : x.error}</span>)}
      {items?.length === 0 && <p className="hint">Sem resultados.</p>}
      {items?.map((it, i) => (
        <div key={i} className="hit">
          <a className="src" href={it.url} target="_blank" rel="noreferrer">{it.title.slice(0, 120)}{it.year ? ` (${it.year})` : ""}</a>
          <span className="badge">{it.evidence}</span>
          {it.pmid && <a className="badge" href={`https://pubmed.ncbi.nlm.nih.gov/${it.pmid}/`} target="_blank" rel="noreferrer">PMID {it.pmid}</a>}
          {it.doi && <a className="badge" href={`https://doi.org/${it.doi}`} target="_blank" rel="noreferrer">DOI {it.doi}</a>}
          {it.nct && <span className="badge">{it.nct}</span>}
          {it.source !== "youtube" && <button className="ci-btn" onClick={(e) => { const r = guardarRefs([deItem(it)]); (e.target as HTMLButtonElement).textContent = r.adicionadas ? "✓ nas Referências" : "já nas Referências"; }}>＋ Referências</button>}
          <span className="hint">{it.sources.join(" + ")}{it.venue ? ` · ${it.venue}` : ""}</span>
          {it.abstract && <p className="hint">{it.abstract.slice(0, 280)}…</p>}
        </div>
      ))}
      <p className="hint">Google Académico, MSD Manuals e ESC não têm API aberta: os botões só abrem a pesquisa no site oficial. Nada é copiado em massa.</p>
    </div>
  );
}
