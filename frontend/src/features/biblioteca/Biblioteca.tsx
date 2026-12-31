import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { usePedido } from "../../lib/pedido";
import { ItemMedia, Tipo, classificarLink, nomeVisivel, tituloDeUrl } from "../../media/itens";
import { adicionar, atualizar, filtrar, guardarBlob, listar } from "../../media/store";
import { NIH_CORACOES, TEMAS, linkNih3d, linkSketchfab, linkYoutube } from "../../media/sugestoes";
import { loadSettings } from "../../api/client";
import { searchAll } from "../../sources";
import type { SourceItem } from "../../sources/types";
import Visualizador from "./Visualizador";
import { Icone } from "../../lib/Icone";
import BancoModelos, { Miniatura } from "./BancoModelos";

const ImagensTab = lazy(() => import("./Imagens"));
const Coracao3D = lazy(() => import("../coracao/Coracao3D"));
const TABS = ["Coração 3D", "Vídeos", "Modelos 3D", "Sugestões", "Imagens"];
const MAXMB = 400;

function useItens() {
  const [l, setL] = useState<ItemMedia[]>(listar());
  useEffect(() => { const h = () => setL(listar()); window.addEventListener("scc-biblioteca", h); return () => window.removeEventListener("scc-biblioteca", h); }, []);
  return l;
}

function Colecao({ tipo, onAbrir }: { tipo: Tipo; onAbrir: (id: string) => void }) {
  const itens = useItens(); const [q, setQ] = useState(""); const [tag, setTag] = useState("");
  const [link, setLink] = useState(""); const [msg, setMsg] = useState("");
  const [edit, setEdit] = useState("");
  const [pesq, setPesq] = useState(""); const [res, setRes] = useState<SourceItem[]>([]); const [busy, setBusy] = useState(false);
  const todas = useMemo(() => [...new Set(itens.filter((x) => x.tipo === tipo).flatMap((x) => x.etiquetas))].sort(), [itens, tipo]);
  const lista = filtrar(itens, tipo, q, tag);

  const addLink = () => {
    const c = classificarLink(link); if (!c) { setMsg("Cole um endereço completo (https://…)."); return; }
    if (c.tipo !== tipo && c.origem !== "link") { setMsg(c.tipo === "video" ? "Isto é um vídeo: adicione-o no separador Vídeos." : "Isto é um modelo 3D: adicione-o no separador Modelos 3D."); return; }
    const it = adicionar({ tipo, origem: c.origem, ref: c.ref, titulo: tituloDeUrl(link.trim()), url: link.trim() });
    setLink(""); setMsg("Adicionado. Abra-o para definir título, etiquetas e licença."); onAbrir(it.id);
  };
  const addFicheiro = async (fl: FileList | null) => {
    const f = fl?.[0]; if (!f) return;
    if (!f.type.startsWith("video/")) { setMsg("Escolha um ficheiro de vídeo (mp4, webm)."); return; }
    if (f.size > MAXMB * 1024 * 1024) { setMsg(`Ficheiro demasiado grande (máx. ${MAXMB} MB).`); return; }
    try { const k = await guardarBlob(f); const it = adicionar({ tipo, origem: "ficheiro", ref: k, titulo: f.name.replace(/\.[^.]+$/, "") }); setMsg("Guardado neste browser."); onAbrir(it.id); }
    catch (e: any) { setMsg(`Não foi possível guardar: ${e.message ?? e}`); }
  };
  const pesquisar = async () => {
    const s = loadSettings(); if (!s.youtube_key) { setMsg("Para pesquisar aqui é preciso a chave do YouTube (Fontes externas). Pode usar a aba Sugestões para pesquisar no site."); return; }
    setBusy(true); setMsg("");
    try {
      const so: any = { pubmed: false, pmc: false, clinicaltrials: false, semanticscholar: false, openalex: false, youtube: true };
      const r = await searchAll(pesq, so, { youtube: s.youtube_key }, { limit: 10 }); setRes(r.items); if (!r.items.length) setMsg(r.status.find((x) => x.error)?.error ?? "Sem resultados.");
    } catch (e: any) { setMsg(String(e.message ?? e)); } finally { setBusy(false); }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
      {tipo === "modelo" && <BancoModelos visiveis={lista} onAbrir={onAbrir} />}
      <div className="card">
        <div className="form" style={{ maxWidth: "none" }}>
          <label>{tipo === "video" ? "Colar link de vídeo (YouTube, Vimeo)" : "Colar link de um modelo do Sketchfab (precisa de internet para abrir)"}
            <span style={{ display: "flex", gap: 8 }}><input style={{ flex: 1 }} value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLink()} placeholder="https://…" /><button className="btn" onClick={addLink}>Adicionar</button></span></label>
          {tipo === "video" && <label>…ou escolher um vídeo do computador (fica só neste browser)
            <input type="file" accept="video/*" onChange={(e) => { addFicheiro(e.target.files); e.target.value = ""; }} /></label>}
          {tipo === "video" && <label>Pesquisar vídeos no YouTube e guardar
            <span style={{ display: "flex", gap: 8 }}><input style={{ flex: 1 }} value={pesq} onChange={(e) => setPesq(e.target.value)} onKeyDown={(e) => e.key === "Enter" && pesquisar()} placeholder="ex.: ablação fibrilhação auricular" /><button className="btn" onClick={pesquisar} disabled={busy || !pesq.trim()}>{busy ? "A pesquisar…" : "Pesquisar"}</button></span></label>}
        </div>
        {msg && <p className="hint" role="status">{msg}</p>}
        <p className="hint">Confirme sempre a licença antes de usar um conteúdo e guarde a atribuição no item. A app guarda só o link ou o ficheiro que escolheu.</p>
        {res.length > 0 && <ul>{res.map((r) => { const c = classificarLink(r.url); return (
          <li key={r.url}>{r.title.slice(0, 110)} {c && <button className="btn" style={{ padding: "2px 10px" }} onClick={() => { adicionar({ tipo: "video", origem: c.origem, ref: c.ref, titulo: r.title.slice(0, 120), autor: r.venue ?? undefined, url: r.url }); setMsg("Guardado na biblioteca."); }}>Guardar</button>} <a href={r.url} target="_blank" rel="noreferrer" aria-label="Abrir"><Icone n="externo" /></a></li>); })}</ul>}
      </div>
      <div className="card">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input className="bib-filtro" aria-label="Filtrar" placeholder="Filtrar por texto…" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 200 }} />
          <select aria-label="Etiqueta" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">todas as etiquetas</option>{todas.map((t) => <option key={t}>{t}</option>)}</select>
          <span className="hint">{lista.length} item(ns)</span>
        </div>
        {lista.length === 0 && <p className="hint">Ainda não há {tipo === "video" ? "vídeos" : "modelos"} guardados. Veja a aba «Sugestões» para começar por anatomia, fisiologia ou intervenções cardíacas.</p>}
        <div className="sim-grid" style={{ marginTop: 12 }}>
          {lista.map((x) => (
            <div key={x.id} className="bib-item">
              <button className="sim-card glass m-brady" style={{ minHeight: 120, width: "100%" }} onClick={() => onAbrir(x.id)}>
                {x.origem === "glb" && <Miniatura chave={x.mini} />}
                <span className="sim-tag">{x.origem === "youtube" ? "YOUTUBE" : x.origem === "vimeo" ? "VIMEO" : x.origem === "sketchfab" ? "SKETCHFAB" : x.origem === "glb" ? "3D LOCAL" : x.origem === "ficheiro" ? "LOCAL" : "LINK"}{x.visto ? <> · <Icone n="certo" /></> : ""}</span>
                <b>{nomeVisivel(x.titulo)}</b>
                <small>{x.etiquetas.join(" · ") || "sem etiquetas"}</small>
                <i>ABRIR ▸</i>
              </button>
              {edit === x.id
                ? <span className="mi-edit"><input autoFocus aria-label="Novo nome" defaultValue={nomeVisivel(x.titulo)} onKeyDown={(e) => { if (e.key === "Enter") { atualizar(x.id, { titulo: (e.target as HTMLInputElement).value.trim() || x.titulo }); setEdit(""); } if (e.key === "Escape") setEdit(""); }} onBlur={(e) => { atualizar(x.id, { titulo: e.target.value.trim() || x.titulo }); setEdit(""); }} /></span>
                : <button className="btn mi-ren" onClick={() => setEdit(x.id)}><Icone n="editar" /> Mudar nome</button>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Sugestoes() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
      <div className="card"><p className="hint" style={{ margin: 0 }}>Temas de anatomia, fisiologia e intervenções cardíacas. Cada botão abre uma pesquisa num catálogo aberto. Escolha um modelo/vídeo cuja licença permita o uso, copie o endereço e cole-o na aba <b>Vídeos</b> ou <b>Modelos 3D</b>. Para ter um modelo no banco local, descarregue-o no site e importe o ficheiro ou o .zip em <b>Modelos 3D</b>. O NIH 3D só aparece nos temas em que tem modelos; veja também a <a href={NIH_CORACOES} target="_blank" rel="noreferrer">coleção de corações do NIH <Icone n="externo" /></a>. (Os endereços de pesquisa dependem dos sites e podem mudar.)</p></div>
      {(["Anatomia", "Fisiologia", "Intervenções"] as const).map((g) => (
        <div className="card" key={g}>
          <h3 style={{ marginTop: 0 }}>{g}</h3>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
            {TEMAS.filter((t) => t.grupo === g).map((t) => (
              <li key={t.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ flex: 1, minWidth: 240 }}>{t.titulo}</span>
                <a className="badge" href={linkSketchfab(t.q3d)} target="_blank" rel="noreferrer">3D · Sketchfab <Icone n="externo" /></a>
                {t.qnih && <a className="badge" href={linkNih3d(t.qnih)} target="_blank" rel="noreferrer">3D · NIH 3D <Icone n="externo" /></a>}
                <a className="badge" href={linkYoutube(t.qvideo)} target="_blank" rel="noreferrer">Vídeos · YouTube <Icone n="externo" /></a>
              </li>))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function Biblioteca() {
  const [tab, setTab] = useState(0); const [aberto, setAberto0] = useState<string | null>(null); const [n, setN] = useState(0);
  const setAberto = (id: string | null) => { setAberto0(id); setN((x) => x + 1); }; const itens = useItens();
  const it = itens.find((x) => x.id === aberto) ?? null;
  const topo = useRef<HTMLDivElement>(null);
  usePedido("media", (id) => { const x = listar().find((m) => m.id === id); if (x) { setTab(x.tipo === "video" ? 1 : 2); setAberto(id); } });
  // «coracao» é consumido pelo próprio Coração 3D; aqui só garantimos que a aba está aberta
  useEffect(() => { const h = (e: Event) => { if ((e as CustomEvent).detail === "coracao") { setTab(0); setAberto(null); } }; window.addEventListener("scc-pedido", h); return () => window.removeEventListener("scc-pedido", h); }, []);
  useEffect(() => { if (aberto && n) topo.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [n]);
  return (
    <div className="sim-stage" ref={topo}>
      <div className="tabs" role="tablist" style={{ padding: 0, marginBottom: 12 }}>{TABS.map((t, i) => <button key={t} role="tab" aria-selected={tab === i} className={`tab ${tab === i ? "active" : ""}`} onClick={() => { setTab(i); setAberto(null); }}>{t}</button>)}</div>
      {it && tab > 0 && it.tipo === (tab === 1 ? "video" : "modelo") && <Visualizador it={it} onFechar={() => setAberto(null)} />}
      {tab === 0 && <Suspense fallback={<p className="hint">A abrir…</p>}><Coracao3D /></Suspense>}
      {tab === 1 && <Colecao tipo="video" onAbrir={setAberto} />}
      {tab === 2 && <Colecao tipo="modelo" onAbrir={setAberto} />}
      {tab === 3 && <Sugestoes />}
      {tab === 4 && <Suspense fallback={<p className="hint">A abrir…</p>}><ImagensTab /></Suspense>}
    </div>
  );
}
