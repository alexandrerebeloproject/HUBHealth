import { useState } from "react";
import { baixar, nomeFicheiro } from "../../lib/baixar";
import { loadSettings } from "../../lib/store";
import { searchAll } from "../../sources";
import { SourceItem } from "../../sources/types";
import { guardarRefs, importar } from "../../evidencia/refs";
import { apagarProjeto, Decisao, estrategia, estrategiaSimples, guardarProjeto, juntarRegistos, listarProjetos, novoProjeto, prisma, prismaMd, Projeto, Registo } from "../../evidencia/revisao";
import { useArmazem } from "./usar";
import { Icone } from "../../lib/Icone";

const MOTIVOS = ["população diferente", "intervenção diferente", "comparador diferente", "resultado não relevante", "desenho não elegível", "sem texto integral", "duplicado não detetado", "outro"];

export default function Revisao() {
  const projetos = useArmazem(listarProjetos);
  const [id, setId] = useState(projetos[0]?.id ?? ""); const p0 = projetos.find((x) => x.id === id);
  const [fase, setFase] = useState<1 | 2>(1); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  if (!p0) return (
    <div className="card"><h3 style={{ marginTop: 0 }}>Revisão sistemática (light)</h3>
      <p className="hint">Defina a pergunta PICO, gere a estratégia de pesquisa, importe os resultados, faça a triagem em duas fases e obtenha o fluxograma PRISMA 2020. Ferramenta de apoio a revisões rápidas/scoping; uma revisão sistemática formal exige 2 revisores independentes e protocolo registado.</p>
      {projetos.length > 0 && <select className="search" aria-label="Projeto" onChange={(e) => setId(e.target.value)} defaultValue=""><option value="" disabled>Abrir projeto…</option>{projetos.map((x) => <option key={x.id} value={x.id}>{x.titulo}</option>)}</select>}
      <button className="btn primary" onClick={() => { const t = window.prompt("Título da revisão"); if (t?.trim()) { const n = novoProjeto(t.trim()); guardarProjeto(n); setId(n.id); } }}>＋ Nova revisão</button>
    </div>
  );
  const p: Projeto = JSON.parse(JSON.stringify(p0));
  const salvar = (q: Projeto) => guardarProjeto(q);
  const setPico = (k: "P" | "I" | "C" | "O", v: string) => { p[k] = v; salvar(p); };
  const setSin = (k: "P" | "I" | "C" | "O", v: string) => { p.sinonimos[k] = v; salvar(p); };
  const pesquisar = async () => {
    setBusy(true); setMsg("");
    try {
      const s = loadSettings(); const fontes = { ...(s.sources as any), youtube: false };
      const r = await searchAll({ pubmed: estrategia(p), general: estrategiaSimples(p).replace(/[()"]|\bAND\b|\bOR\b/g, " ").replace(/\s+/g, " ") }, fontes, { ncbi: s.ncbi_key, s2: s.s2_key }, { limit: 50 });
      const j = juntarRegistos(p, r.items); salvar(p);
      setMsg(`${j.novos} registos novos, ${j.duplicados} duplicados.${r.status.filter((x) => !x.ok).map((x) => ` ${x.label}: ${x.error}`).join("")}`);
    } catch (e: any) { setMsg(e?.message ?? "Erro na pesquisa"); } finally { setBusy(false); }
  };
  const importarF = async (f: File) => {
    const its: SourceItem[] = importar(await f.text()).map((r) => ({ source: "pubmed", sources: [], title: r.titulo ?? "", authors: r.autores ?? [], year: r.ano ?? null, venue: r.revista ?? null, doi: r.doi ?? null, pmid: r.pmid ?? null, nct: null, url: r.url ?? "", abstract: r.resumo ?? "", evidence: "não classificado" }));
    const j = juntarRegistos(p, its.filter((i) => i.title)); p.registos.filter((r) => !r.fonte).forEach((r) => (r.fonte = "importado")); salvar(p); setMsg(`${j.novos} importados, ${j.duplicados} duplicados.`);
  };
  const decidir = (r: Registo, d: Decisao, motivo?: string) => { const x = p.registos.find((y) => y.id === r.id)!; if (fase === 1) x.t1 = d; else { x.t2 = d; x.motivo = motivo; } salvar(p); };
  const x = prisma(p);
  const fila = p.registos.filter((r) => !r.duplicado && (fase === 1 ? true : r.t1 === "incluir" || r.t1 === "talvez"));
  const incluidos = p.registos.filter((r) => !r.duplicado && r.t2 === "incluir");
  const pico = (k: "P" | "I" | "C" | "O", l: string) => (
    <div className="ev-pico"><label>{l}<input className="search" value={p[k]} onChange={(e) => setPico(k, e.target.value)} placeholder="termo principal (inglês)" /></label>
      <label className="hint">sinónimos (;)<input className="search" value={p.sinonimos[k]} onChange={(e) => setSin(k, e.target.value)} /></label></div>
  );
  return (
    <div className="card ev-rev">
      <div className="ev-barra">
        <select className="search" aria-label="Projeto" value={p.id} onChange={(e) => setId(e.target.value)}>{projetos.map((y) => <option key={y.id} value={y.id}>{y.titulo}</option>)}</select>
        <button className="btn" onClick={() => setId("")}>＋ / abrir outro</button>
        <button className="btn" onClick={() => { if (window.confirm(`Apagar a revisão «${p.titulo}»?`)) { apagarProjeto(p.id); setId(""); } }}>Apagar</button>
      </div>
      <h3>{p.titulo}</h3>
      <h4>1. Pergunta e estratégia</h4>
      <div className="ev-grid">{pico("P", "População")}{pico("I", "Intervenção")}{pico("C", "Comparador (opcional)")}{pico("O", "Resultado")}</div>
      <label className="largo">Filtros adicionais (ex.: 2015:2025[dp] AND english[la])<input className="search" value={p.filtros} onChange={(e) => { p.filtros = e.target.value; salvar(p); }} /></label>
      <pre className="ev-estr">{estrategia(p) || "(preencha a pergunta)"}</pre>
      <div className="ev-barra">
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(estrategia(p)); setMsg("Estratégia copiada ✓"); }}>Copiar estratégia</button>
        <button className="btn primary" disabled={busy || !estrategia(p)} onClick={pesquisar}>{busy ? "A pesquisar…" : "Pesquisar nas fontes ativas"}</button>
        <label className="btn">Importar BibTeX/RIS<input type="file" accept=".bib,.ris,.txt" hidden onChange={(e) => e.target.files?.[0] && importarF(e.target.files[0])} /></label>
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
      <h4>2. Triagem</h4>
      <div className="tabs" role="tablist" style={{ padding: 0 }}>
        <button role="tab" aria-selected={fase === 1} className={`tab ${fase === 1 ? "active" : ""}`} onClick={() => setFase(1)}>Título/resumo ({x.porTriar1} por triar)</button>
        <button role="tab" aria-selected={fase === 2} className={`tab ${fase === 2 ? "active" : ""}`} onClick={() => setFase(2)}>Texto integral ({x.porTriar2} por decidir)</button>
      </div>
      {!fila.length && <p className="hint">Sem registos nesta fase.</p>}
      <ul className="ev-lista">{fila.map((r) => { const d = fase === 1 ? r.t1 : r.t2; return (
        <li key={r.id} className={`ev-reg d-${d || "nada"}`}>
          <p><strong>{r.titulo}</strong>{r.ano ? ` (${r.ano})` : ""} <span className="hint">{r.fonte}</span> {r.url && <a className="ci-btn" href={r.url} target="_blank" rel="noreferrer" aria-label="Abrir"><Icone n="externo" /></a>}</p>
          {fase === 1 && r.resumo && <details><summary className="hint">resumo</summary><p className="hint">{r.resumo}</p></details>}
          <div className="ev-barra">
            <button className={`btn ${d === "incluir" ? "primary" : ""}`} onClick={() => decidir(r, "incluir")}>Incluir</button>
            {fase === 1 && <button className={`btn ${d === "talvez" ? "primary" : ""}`} onClick={() => decidir(r, "talvez")}>Talvez</button>}
            {fase === 1 ? <button className={`btn ${d === "excluir" ? "primary" : ""}`} onClick={() => decidir(r, "excluir")}>Excluir</button>
              : <select className="search" aria-label="Excluir por motivo" value={d === "excluir" ? r.motivo ?? "" : ""} onChange={(e) => e.target.value && decidir(r, "excluir", e.target.value)}><option value="">Excluir por…</option>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</select>}
          </div>
        </li>); })}</ul>
      <h4>3. Fluxograma PRISMA 2020</h4>
      <div className="prisma" aria-label="Fluxograma PRISMA">
        <div className="pr-l"><div className="pr-c">Registos identificados<br /><strong>{x.identificados}</strong></div><div className="pr-s">Duplicados removidos: <strong>{x.duplicados}</strong></div></div>
        <div className="pr-l"><div className="pr-c">Triados (título/resumo)<br /><strong>{x.triados}</strong></div><div className="pr-s">Excluídos: <strong>{x.excluidosT1}</strong>{x.porTriar1 ? ` · por triar ${x.porTriar1}` : ""}</div></div>
        <div className="pr-l"><div className="pr-c">Avaliados em texto integral<br /><strong>{x.avaliados}</strong></div><div className="pr-s">Excluídos: <strong>{x.excluidosT2}</strong>{Object.entries(x.motivos).map(([m, n]) => <div key={m}>{m}: {n}</div>)}</div></div>
        <div className="pr-l"><div className="pr-c pr-fim">Incluídos<br /><strong>{x.incluidos}</strong></div></div>
      </div>
      <div className="ev-barra">
        <button className="btn" onClick={() => baixar(`revisao-${nomeFicheiro(p.titulo)}.md`, prismaMd(p), "text/markdown")}><Icone n="descarregar" /> Relatório (Markdown)</button>
        <button className="btn" disabled={!incluidos.length} onClick={() => { const r = guardarRefs(incluidos.map((i) => ({ titulo: i.titulo, ano: i.ano, doi: i.doi, pmid: i.pmid, url: i.url, resumo: i.resumo, colecoes: [p.titulo] }))); setMsg(`${r.adicionadas} incluídos enviados para as Referências (coleção «${p.titulo}»).`); }}>Incluídos → Referências</button>
      </div>
    </div>
  );
}
