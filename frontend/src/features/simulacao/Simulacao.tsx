import { useEffect, useState } from "react";
import { ALGORITMOS } from "../../sim/algoritmos";
import { loadVersao } from "../../sim/versao";
import FontesSim from "./FontesSim";
import QuizOrganizador from "./QuizOrganizador";
import { limparSessoes, listarSessoes } from "../../sim/sessoes";
import Chat from "../chat/Chat";
import Treino from "./Treino";
import Fluxogramas from "./Fluxogramas";

const TABS = ["Treinar", "Algoritmos", "Fluxogramas", "Desempenho", "Fontes", "Mentor", "Quiz"];
const useVersao = () => { const [v, setV] = useState(loadVersao()); useEffect(() => { const h = () => setV(loadVersao()); window.addEventListener("scc-versao", h); return () => window.removeEventListener("scc-versao", h); }, []); return v; };

const ALG_TAG = (id: string) => (id.startsWith("sav") || id === "4h4t" ? ["SAV", "m-sav"] : id === "sbv" || id === "ped" ? ["SBV", "m-sbv"] : id === "dae" ? ["DAE", "m-sbv"] : id === "posrosc" ? ["PÓS-ROSC", "m-rand"] : ["RITMOS", "m-brady"]);
function Algoritmos() {
  const G = useVersao();
  return (
    <div className="sim-stage">
      <div className="sim-head glass"><h3 style={{ fontSize: "1.05rem" }}>{G.nome}</h3><p className="hint">{G.nota}</p></div>
      <div className="sim-grid alg-grid">
        {ALGORITMOS.map((a) => {
          const [tag, cls] = ALG_TAG(a.id);
          return (
            <details key={a.id} className={`sim-card glass alg ${cls}`}>
              <summary>
                <span className="sim-tag">{tag}</span>
                <b>{a.titulo}</b>
                <i>{a.passos.length} passos · abrir ▾</i>
              </summary>
              <ol>{a.passos.map((p, i) => <li key={i}>{p}</li>)}</ol>
              {a.notas?.map((n) => <p key={n} className="hint">{n}</p>)}
            </details>
          );
        })}
      </div>
    </div>
  );
}

function Desempenho() {
  const [l, setL] = useState(listarSessoes());
  if (!l.length) return <div className="card"><p className="hint">Ainda não há sessões. Complete um cenário para ver a evolução.</p></div>;
  const media = Math.round(l.reduce((s, x) => s + x.pontos, 0) / l.length);
  return (
    <div className="card">
      <p><strong>{l.length} sessões · média {media}/100</strong> <button className="btn" onClick={() => { if (window.confirm("Apagar o histórico de sessões?")) { limparSessoes(); setL([]); } }}>Limpar</button></p>
      <table style={{ width: "100%", fontSize: ".9rem" }}><thead><tr><th align="left">Data</th><th align="left">Cenário</th><th>Pontos</th><th>Compressões 1.ª</th><th>Fração</th><th>1.º choque</th><th>Erros</th><th align="left">Resultado</th></tr></thead>
        <tbody>{l.map((x, i) => <tr key={i}><td>{new Date(x.data).toLocaleString("pt-PT")}</td><td>{x.cenario}</td><td align="center">{x.pontos}</td><td align="center">{x.tempoCompressao ?? "—"} s</td><td align="center">{x.fracao === null ? "—" : `${Math.round(x.fracao * 100)}%`}</td><td align="center">{x.tempoChoque ?? "—"}{x.tempoChoque !== null ? " s" : ""}</td><td align="center">{x.erros}</td><td>{x.resultado}</td></tr>)}</tbody></table>
    </div>
  );
}

export default function Simulacao() {
  const [tab, setTab] = useState("Treinar"); const G = useVersao();
  return (
    <div>
      <div className="tabs" role="tablist" style={{ padding: 0, marginBottom: 12 }}>{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>{t}</button>)}</div>
      <p className="hint">Versão: {G.nome}. Exercício de formação com cenários fictícios; não substitui a formação certificada (INEM/ERC).</p>
      {tab === "Treinar" && <Treino onMentor={(t) => { setTab("Mentor"); setTimeout(() => window.dispatchEvent(new CustomEvent("scc-insert", { detail: t })), 400); }} />}
      {tab === "Algoritmos" && <Algoritmos />}
      {tab === "Fluxogramas" && <div className="sim-stage"><Fluxogramas /></div>}
      {tab === "Desempenho" && <div className="sim-stage"><Desempenho /></div>}
      {tab === "Fontes" && <div className="sim-stage"><FontesSim /></div>}
      {tab === "Quiz" && <div className="sim-stage"><QuizOrganizador /></div>}
      {tab === "Mentor" && <Chat key="sim-chat" profileId="simulacao" />}
    </div>
  );
}
