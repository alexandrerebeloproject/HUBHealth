import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ImgLocal, desenharLocal, estadoPasta, procurarLocal } from "../../imagens/local";
import { Termos, termosDe } from "../../imagens/termos";
import { ImgWeb, mensagemWeb, procurarWeb } from "../../imagens/web";
import { Icone } from "../../lib/Icone";
import { loadSettings, regrantLibrary } from "../../lib/store";
import { openCitation } from "../../rag/open";

/** O que fica guardado numa resposta: só termos, ligações e caminhos (as imagens em si não são copiadas). */
export interface ImagensMsg { termos: Termos | null; auto?: boolean; local?: ImgLocal[]; web?: ImgWeb[]; enviados?: string[]; t?: number }
type Item = { l: ImgLocal; w?: undefined } | { w: ImgWeb; l?: undefined };

function ImagemLocal({ i, largura, inteira, alt }: { i: ImgLocal; largura: number; inteira?: boolean; alt: string }) {
  const [u, setU] = useState(""); const [erro, setErro] = useState(false);
  useEffect(() => { let vivo = true, url = ""; setU(""); setErro(false); desenharLocal(i, largura, inteira).then((x) => { url = x; if (vivo) setU(x); else URL.revokeObjectURL(x); }).catch(() => vivo && setErro(true)); return () => { vivo = false; if (url) URL.revokeObjectURL(url); }; }, [i, largura, inteira]);
  return erro ? <span className="gal-falha">Não foi possível abrir (pasta por renovar ou ficheiro movido).</span> : u ? <img src={u} alt={alt} /> : <span className="gal-falha">A abrir…</span>;
}
function ImagemWeb({ src, alt }: { src: string; alt: string }) {
  const [erro, setErro] = useState(false); return erro ? <span className="gal-falha">A imagem não carregou. Abra-a na fonte.</span> : <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setErro(true)} />;
}

function Ampliada({ itens, i, ir, fechar }: { itens: Item[]; i: number; ir: (n: number) => void; fechar: () => void }) {
  const [inteira, setInteira] = useState(false); const b = useRef<HTMLButtonElement>(null); const x = itens[i]; const viz = (d: number) => ir((i + d + itens.length) % itens.length);
  useEffect(() => { const antes = document.activeElement as HTMLElement | null; b.current?.focus(); return () => antes?.focus?.(); }, []); useEffect(() => setInteira(false), [i]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); else if (e.key === "ArrowRight") viz(1); else if (e.key === "ArrowLeft") viz(-1); else return; e.preventDefault(); e.stopPropagation(); }; window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true); });
  return createPortal(
    <div className="gal-fundo" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <div className="gal-amp" role="dialog" aria-modal="true" aria-label={x.w ? x.w.titulo : x.l!.titulo}>
        <div className="gal-amp-topo"><strong>{x.w ? x.w.titulo : x.l!.titulo}</strong><button ref={b} className="ci-btn" aria-label="Fechar imagem" onClick={fechar}><Icone n="errado" /></button></div>
        <div className="gal-amp-img">{x.w ? <ImagemWeb key={x.w.id} src={x.w.grande} alt={x.w.desc || x.w.titulo} /> : <ImagemLocal i={x.l!} largura={1500} inteira={inteira} alt={x.l!.legenda || x.l!.titulo} />}
          {itens.length > 1 && <><button className="gal-seta e" aria-label="Imagem anterior" onClick={() => viz(-1)}><Icone n="esquerda" /></button><button className="gal-seta d" aria-label="Imagem seguinte" onClick={() => viz(1)}><Icone n="direita" /></button></>}</div>
        <div className="gal-amp-info">{x.w ? <><p>{x.w.desc || "Sem descrição na fonte."}</p><p className="hint">{x.w.autor} · {x.w.licencaUrl ? <a href={x.w.licencaUrl} target="_blank" rel="noreferrer noopener">{x.w.licenca}</a> : x.w.licenca} · <a href={x.w.pagina} target="_blank" rel="noreferrer noopener">Ver na Wikimedia Commons</a></p></>
          : <><p>{x.l!.legenda || "Imagem da sua pasta, encontrada pelo nome do ficheiro."}</p><p className="hint gal-acoes">{x.l!.path}{x.l!.page ? ` · p. ${x.l!.page}` : ""} <button className="ci-btn" onClick={() => openCitation(x.l!.path, x.l!.page ?? null).catch(() => {})}><Icone n="externo" /> Abrir {x.l!.tipo === "pdf" ? "o PDF" : "o ficheiro"}</button>{x.l!.zona && <button className="ci-btn" aria-pressed={inteira} onClick={() => setInteira((v) => !v)}>{inteira ? "Só a figura" : "Página inteira"}</button>}</p></>}</div>
      </div>
    </div>, document.body);
}

/** Imagens de exemplo: pasta local (figuras dos PDFs e ficheiros) e Wikimedia Commons. Com `valor.auto`, procura logo ao abrir. */
export default function Galeria({ valor, onMudar, onFechar }: { valor: ImagensMsg; onMudar?: (v: ImagensMsg) => void; onFechar?: () => void }) {
  const [v, setV] = useState(valor); const [q, setQ] = useState(valor.termos?.pt ?? ""); const [busy, setBusy] = useState({ l: false, w: false }); const [erroW, setErroW] = useState(""); const [pasta, setPasta] = useState<"sem" | "renovar" | "ok" | "">(""); const [aberta, setAberta] = useState(-1);
  const vez = useRef(0); const atual = useRef(v); const por = (n: Partial<ImagensMsg>) => { atual.current = { ...atual.current, ...n }; setV(atual.current); };
  useEffect(() => { estadoPasta().then(setPasta); }, []);

  async function procurar(t: Termos, web = loadSettings().imagens_web) {
    if (!t.en) return; const k = ++vez.current; const valido = () => k === vez.current; setErroW(""); setAberta(-1); por({ termos: t, auto: false, local: undefined, web: undefined, enviados: undefined }); setBusy({ l: true, w: web });
    const l = (async () => { const e = await estadoPasta(); if (valido()) setPasta(e); const r = e === "ok" ? await procurarLocal(t).catch(() => []) : []; if (valido()) { if (e === "ok") por({ local: r }); setBusy((b) => ({ ...b, l: false })); } })();
    const w = web ? procurarWeb(t).then((r) => { if (valido()) por({ web: r.imagens, enviados: r.enviados }); }).catch((e) => { if (valido()) setErroW(mensagemWeb(e)); }).finally(() => { if (valido()) setBusy((b) => ({ ...b, w: false })); }) : null;
    await Promise.all([l, w]); if (valido()) { por({ t: Date.now() }); onMudar?.(atual.current); }
  }
  useEffect(() => { if (valor.auto && !valor.t && valor.termos) procurar(valor.termos); return () => { vez.current++; }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const itens: Item[] = [...(v.local ?? []).map((l) => ({ l })), ...(v.web ?? []).map((w) => ({ w }))]; const nl = v.local?.length ?? 0;
  return (
    <section className="gal" aria-label="Imagens de exemplo">
      <form className="gal-topo" onSubmit={(e) => { e.preventDefault(); procurar(v.termos && q.trim() === v.termos.pt ? v.termos : termosDe(q)); }}>
        <strong><Icone n="olho" /> Imagens de exemplo</strong>
        <input type="search" aria-label="Tema das imagens" value={q} placeholder="Ex.: taquicardia ventricular ECG" onChange={(e) => setQ(e.target.value)} />
        <button className="ci-btn" disabled={!q.trim()}>{busy.l || busy.w ? "A procurar…" : "Procurar"}</button>
        {onFechar && <button type="button" className="ci-btn" aria-label="Fechar imagens" title="Fechar imagens" onClick={onFechar}><Icone n="errado" /></button>}
      </form>
      {(v.local || busy.l || v.t || pasta === "renovar") && <><h5>Da sua pasta</h5>
        {busy.l ? <p className="hint" role="status">A procurar nas figuras dos PDFs e nas imagens da pasta…</p>
          : pasta === "sem" ? <p className="hint">Ainda não escolheu uma pasta (Definições → Pasta de artigos).</p>
          : pasta === "renovar" && !nl ? <p className="hint">O Chrome pede para renovar o acesso à pasta. <button type="button" className="ci-btn" onClick={async () => { if (await regrantLibrary()) { setPasta("ok"); if (v.termos) procurar(v.termos); } }}>Renovar</button></p>
          : v.local && !nl ? <p className="hint">Nada sobre este tema. São pesquisadas as legendas das figuras dos PDFs indexados e os nomes dos ficheiros de imagem (por exemplo «taquicardia ventricular.png»).</p> : null}
        {nl > 0 && <ul className="gal-lista">{v.local!.map((l, i) => <li key={l.path + l.legenda}><button type="button" onClick={() => setAberta(i)}><span className="gal-img"><ImagemLocal i={l} largura={420} alt={l.legenda || l.titulo} /></span><span className="gal-leg">{l.tipo === "pdf" ? l.legenda : l.titulo}</span><small>{l.tipo === "pdf" ? `${l.titulo} · p. ${l.page}` : l.legenda || "ficheiro de imagem"}</small></button></li>)}</ul>}</>}
      {(v.web || busy.w || erroW || v.t) && <><h5>Da Web <small>Wikimedia Commons</small></h5>
        {busy.w ? <p className="hint" role="status">A procurar imagens com licença livre…</p> : erroW ? <p className="hint" role="alert">{erroW} <button type="button" className="ci-btn" onClick={() => v.termos && procurar(v.termos, true)}>Tentar de novo</button></p>
          : !v.web ? <p className="hint">Pesquisa na Web desligada. <button type="button" className="ci-btn" onClick={() => v.termos && procurar(v.termos, true)}>Procurar na Web desta vez</button></p> : !v.web.length ? <p className="hint">Sem imagens para este tema. Experimente termos mais curtos ou em inglês.</p> : null}
        {!!v.web?.length && <ul className="gal-lista">{v.web.map((w, i) => <li key={w.id}><button type="button" onClick={() => setAberta(nl + i)}><span className="gal-img"><ImagemWeb src={w.mini} alt={w.desc || w.titulo} /></span><span className="gal-leg">{w.titulo}</span><small>{w.autor} · {w.licenca}</small></button></li>)}</ul>}</>}
      {(v.t || itens.length > 0) && <p className="hint gal-nota">Exemplos para estudo, escolhidos por palavras-chave. A app não confirmou o que mostram: leia a legenda e a fonte.{v.enviados?.length ? ` Enviado à Wikimedia: ${v.enviados.map((x) => `«${x}»`).join(", ")}.` : ""}</p>}
      {aberta >= 0 && itens[aberta] && <Ampliada itens={itens} i={aberta} ir={setAberta} fechar={() => setAberta(-1)} />}
    </section>
  );
}
