import { useEffect, useRef, useState } from "react";
import { loadSettings } from "../../lib/store";
import { libraryStatus } from "../../lib/store";
import { DocRec } from "../../rag/db";
import { Progress, reindex } from "../../rag/ingest";
import { openCitation } from "../../rag/open";
import { invalidateIndex, libraryStats } from "../../rag/search";
import { searchAll, SourceStatus } from "../../sources";
import { SourceItem } from "../../sources/types";
import { candidatos, loadVersao, nomeDeDoc, repor, saveVersao, Versao } from "../../sim/versao";

const LINKS = [["Diretrizes ERC (site oficial)", "https://www.cprguidelines.eu"], ["European Resuscitation Council", "https://www.erc.edu"], ["INEM — Formação / PNSDA", "https://www.inem.pt"]];

/** Atualização das fontes da simulação: versão em vigor, reindexar a pasta local e procurar edições novas online. */
export default function FontesSim() {
  const [v, setV] = useState<Versao>(loadVersao()); const [docs, setDocs] = useState<DocRec[]>([]); const [lib, setLib] = useState<{ name: string; granted: boolean } | null>(null);
  const [prog, setProg] = useState<Progress | null>(null); const [msg, setMsg] = useState(""); const abort = useRef<AbortController | null>(null);
  const [online, setOnline] = useState<SourceItem[] | null>(null); const [st, setSt] = useState<SourceStatus[]>([]); const [busy, setBusy] = useState(false);
  const running = !!prog && !prog.finished;
  const refresh = async () => { setDocs((await libraryStats()).docs); setLib(await libraryStatus()); };
  useEffect(() => { refresh().catch(() => {}); }, []);
  const cand = candidatos(docs);
  const guarda = (n: Versao) => { setV(n); saveVersao(n); };

  const atualizar = async () => {
    setMsg(""); abort.current = new AbortController();
    try { await reindex((p) => setProg(p), abort.current.signal, false); invalidateIndex(); await refresh(); setMsg("Pasta atualizada. Documentos de reanimação detetados abaixo."); } catch (e: any) { setMsg(e.message ?? String(e)); }
  };
  const procurar = async () => {
    setBusy(true); setMsg(""); const s = loadSettings();
    try {
      const r = await searchAll({ pubmed: '("European Resuscitation Council"[Title/Abstract] OR "resuscitation"[Journal]) AND guidelines[Title] AND (advanced life support OR basic life support OR "cardiac arrest")', general: "European Resuscitation Council guidelines advanced life support basic life support" },
        s.sources as any, { ncbi: s.ncbi_key, s2: s.s2_key, youtube: s.youtube_key }, { limit: 10, guideline: true });
      setOnline(r.items.slice().sort((a, b) => (b.year ?? 0) - (a.year ?? 0)).slice(0, 15)); setSt(r.status);
    } catch (e: any) { setMsg(e.message ?? "Falha na pesquisa."); }
    setBusy(false);
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Versão das guidelines em uso</h3>
        <p><strong>{v.nome}</strong>{v.docTitulo && <> — documento de referência: <em>{v.docTitulo}</em></>}</p>
        <p className="hint">{v.nota}</p>
        <div className="form" style={{ maxWidth: "none" }}>
          <label>Nome/versão apresentado no simulador<input type="text" value={v.nome} onChange={(e) => guarda({ ...v, nome: e.target.value })} /></label>
          <label>Nota (alterações e fontes)<textarea rows={3} value={v.nota} onChange={(e) => guarda({ ...v, nota: e.target.value })} style={{ background: "rgba(2,11,31,.7)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: 8 }} /></label>
          <div><button className="btn" onClick={() => { repor(); setV(loadVersao()); }}>Repor versão predefinida</button></div>
        </div>
        <p className="hint">O simulador (regras dos cenários) implementa o algoritmo SAV adulto ERC 2025. Atualizar a versão aqui muda o que é mostrado e o que o mentor cita (a partir da pasta local); se as regras de uma edição nova forem diferentes, os cenários têm de ser ajustados no código.</p>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>1. Pasta local — documentos de reanimação</h3>
        {!lib && <p className="hint">Ainda não escolheu a pasta. Vá a Definições → Pasta de artigos.</p>}
        {lib && <p className="hint">Pasta: <strong>{lib.name}</strong>. Coloque lá o PDF novo (ERC, INEM, PNSDA) e carregue em «Atualizar pasta».</p>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn" disabled={!lib || !lib.granted || running} onClick={atualizar}>Atualizar pasta (indexar novos)</button>
          {running && <button className="btn" onClick={() => abort.current?.abort()}>Parar</button>}
        </div>
        {prog && <div style={{ marginTop: 8 }}><progress value={prog.done} max={Math.max(1, prog.total)} style={{ width: "100%" }} /><div className="hint">{prog.done}/{prog.total}{running ? ` · ${prog.current}` : " · concluído"}</div></div>}
        {msg && <p className="hint" role="status">{msg}</p>}
        {cand.length === 0 ? <p className="hint">Nenhum documento de reanimação (ERC, SAV, SBV, INEM…) encontrado na biblioteca indexada.</p> : (
          <table style={{ width: "100%", fontSize: ".9rem", marginTop: 8 }}><thead><tr><th align="left">Documento</th><th>Ano</th><th></th></tr></thead><tbody>
            {cand.slice(0, 12).map((d, i) => <tr key={d.id}><td>{d.title.slice(0, 100)} {i === 0 && <span className="badge ok">mais recente</span>}</td><td align="center">{d.year ?? "—"}</td>
              <td><button className="btn" onClick={() => openCitation(d.path, null).catch((e) => setMsg(String(e.message ?? e)))}>Abrir</button>{" "}
                <button className="btn" onClick={() => guarda({ ...v, nome: nomeDeDoc(d), docTitulo: d.title, docPath: d.path, atualizada: Date.now() })}>Usar como versão em vigor</button></td></tr>)}
          </tbody></table>)}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>2. Procurar edições novas online</h3>
        <p className="hint">Procura publicações (PubMed, OpenAlex, etc., conforme as fontes ativas em Fontes → Fontes externas). As guidelines podem estar protegidas por direitos: descarregue o PDF a partir do site oficial e coloque-o na pasta local.</p>
        <button className="btn" disabled={busy} onClick={procurar}>{busy ? "A procurar…" : "Procurar atualizações"}</button>
        <p>{LINKS.map(([t, u]) => <a key={u} href={u} target="_blank" rel="noreferrer" className="badge" style={{ marginRight: 8 }}>{t}</a>)}</p>
        {st.length > 0 && <p className="hint">{st.map((x) => `${x.label}: ${x.ok ? x.count : "erro"}`).join(" · ")}</p>}
        {online && (online.length === 0 ? <p className="hint">Sem resultados. Tente ligar mais fontes em Fontes → Fontes externas.</p> :
          <ul>{online.map((it, i) => <li key={i}><a href={it.url} target="_blank" rel="noreferrer">{it.title}</a> <span className="hint">· {it.year ?? "s/d"} · {it.venue ?? it.source} · {it.evidence}</span></li>)}</ul>)}
      </div>
    </div>
  );
}
