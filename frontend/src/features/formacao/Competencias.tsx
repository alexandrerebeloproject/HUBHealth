import { useMemo, useState } from "react";
import { imprimir } from "../../memoria/pdf";
import { baixar } from "../../lib/baixar";
import { listarSessoes } from "../../sim/sessoes";
import { listarCartoes } from "../../formacao/flashcards";
import { listarRefs } from "../../evidencia/refs";
import { certificadoMd, horas, resumir, todasAtividades } from "../../formacao/atividades";
import { Icone } from "../../lib/Icone";

const dia = (d: string, fim = false) => (d ? new Date(d + (fim ? "T23:59:59" : "T00:00:00")).getTime() : fim ? Date.now() : 0);

export default function Competencias() {
  const [nome, setNome] = useState(() => localStorage.getItem("scc.formacao.nome") ?? "");
  const hoje = new Date().toISOString().slice(0, 10); const [de, setDe] = useState(`${new Date().getFullYear()}-01-01`); const [ate, setAte] = useState(hoje);
  const todas = useMemo(todasAtividades, []); const l = todas.filter((a) => a.data >= dia(de) && a.data <= dia(ate, true));
  const r = resumir(l); const tot = l.reduce((s, a) => s + a.segundos, 0);
  const sess = listarSessoes(); const cart = listarCartoes(); const refs = listarRefs();
  const sav = sess.filter((s) => /SAV/.test(s.cenario)), sbv = sess.filter((s) => /SBV/.test(s.cenario)), ped = sess.filter((s) => /pedi/i.test(s.cenario));
  const med = (x: typeof sess) => (x.length ? Math.round(x.reduce((s, y) => s + y.pontos, 0) / x.length) : null);
  const ret = cart.reduce((s, c) => s + c.revisoes, 0) ? Math.round((cart.reduce((s, c) => s + c.acertos, 0) / cart.reduce((s, c) => s + c.revisoes, 0)) * 100) : null;
  const COMP = [
    { nome: "SAV adulto", n: sav.length, v: med(sav), alvo: 80 }, { nome: "SBV + DAE", n: sbv.length, v: med(sbv), alvo: 80 }, { nome: "Pediatria", n: ped.length, v: med(ped), alvo: 80 },
    { nome: "Retenção (flashcards)", n: cart.length, v: ret, alvo: 85 },
    { nome: "Casos interativos", n: l.filter((a) => a.tipo === "caso interativo").length, v: r.find((x) => x.tipo === "caso interativo")?.media ?? null, alvo: 75 },
  ];
  const md = () => certificadoMd(nome, dia(de), dia(ate, true), todas);
  return (
    <div className="ev">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Painel de competências</h3>
        <p className="hint">Resume a sua atividade de formação neste computador. É uma autoavaliação para orientar o estudo, não uma certificação.</p>
        <div className="comp-grid">
          {COMP.map((c) => (
            <div key={c.nome} className="comp-cx">
              <small>{c.nome}</small>
              <b>{c.v === null ? "—" : `${c.v}%`}</b>
              <div className="comp-barra" role="meter" aria-label={c.nome} aria-valuenow={c.v ?? 0} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${c.v ?? 0}%` }} className={c.v !== null && c.v >= c.alvo ? "ok" : ""} /><i style={{ left: `${c.alvo}%` }} title={`alvo ${c.alvo}%`} /></div>
              <small>{c.n} {c.nome.startsWith("Retenção") ? "cartões" : "sessões"} · alvo {c.alvo}%</small>
            </div>
          ))}
          <div className="comp-cx"><small>Leitura crítica</small><b>{refs.filter((x) => x.ficha).length}</b><small>fichas de {refs.length} referências</small></div>
        </div>
        {COMP.filter((c) => c.n && c.v !== null && c.v < c.alvo).length > 0 && <p className="hint"><Icone n="ideia" /> A reforçar: {COMP.filter((c) => c.n && c.v !== null && c.v < c.alvo).map((c) => c.nome).join(", ")}.</p>}
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Horas de formação</h3>
        <div className="ev-barra">
          <label>De <input className="search" type="date" value={de} onChange={(e) => setDe(e.target.value)} /></label>
          <label>Até <input className="search" type="date" value={ate} onChange={(e) => setAte(e.target.value)} /></label>
          <label style={{ flex: 1 }}>Nome no registo <input className="search" style={{ width: "100%" }} value={nome} onChange={(e) => { setNome(e.target.value); localStorage.setItem("scc.formacao.nome", e.target.value); }} placeholder="o seu nome (fica só neste computador)" /></label>
        </div>
        <p><strong>Total: {horas(tot)}</strong> em {l.length} atividades</p>
        <table className="comp-tab"><thead><tr><th>Atividade</th><th>N.º</th><th>Tempo</th><th>Média</th></tr></thead><tbody>{r.map((x) => <tr key={x.tipo}><td>{x.tipo}</td><td>{x.n}</td><td>{horas(x.segundos)}</td><td>{x.media ?? "—"}</td></tr>)}</tbody></table>
        <div className="ev-barra">
          <button className="btn primary" disabled={!l.length} onClick={() => imprimir("Registo de horas de formação", md())}><Icone n="imprimir" /> Registo de horas (PDF)</button>
          <button className="btn" disabled={!l.length} onClick={() => baixar("horas-formacao.md", md(), "text/markdown")}><Icone n="descarregar" /> Markdown</button>
        </div>
      </div>
    </div>
  );
}
