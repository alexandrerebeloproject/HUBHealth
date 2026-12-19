import { useEffect, useState } from "react";
import { abrirCanal, EstadoMonitor, MsgCanal } from "../../sim/canal";
import Monitor from "./Monitor";
import { Icone } from "../../lib/Icone";

const mmss = (x: number) => `${Math.floor(x / 60)}:${String(Math.round(x) % 60).padStart(2, "0")}`;
const RITMO: Record<string, string> = { VF: "FV", pVT: "TV sem pulso", ASY: "Assistolia", PEA: "AESP", BRADI: "Bradicardia", TACHI: "Taquicardia", ORG: "Ritmo organizado", SINUS: "Sinusal" };

/** Monitor do instrutor: abre noutra janela (2.º ecrã / projetor) e segue a sessão em curso neste browser. */
export default function MonitorInstrutor() {
  const [e, setE] = useState<EstadoMonitor | null>(null); const [ver, setVer] = useState(false);
  useEffect(() => {
    document.title = "Monitor do instrutor · HUBHealth";
    const c = abrirCanal(); if (!c) return;
    c.onmessage = (m: MessageEvent<MsgCanal>) => { if (m.data.tipo === "estado") setE(m.data); if (m.data.tipo === "fim-sessao") setE(null); };
    c.postMessage({ tipo: "ola" } satisfies MsgCanal);
    return () => c.close();
  }, []);
  if (!e) return <div className="mi mi-espera"><h2>Monitor do instrutor</h2><p>À espera de uma sessão de simulação… Inicie um cenário na janela principal (Simulação › Treino). Esta janela pode ser arrastada para o 2.º ecrã ou projetor.</p></div>;
  return (
    <div className="mi">
      <header className="mi-topo"><strong>{e.titulo}</strong><span className="mi-t"><Icone n="relogio" /> {mmss(e.t)}</span>{e.fim && <span className="badge ok">{e.fim}</span>}</header>
      <div className="mi-corpo">
        <div className="mi-mon"><Monitor rhythm={e.rhythm} cpr={e.cpr} ligado={e.ligado} v={e.v} /></div>
        <aside className="mi-lado">
          <div className={`mi-cx ${e.analisar ? "alerta" : ""}`}><small>Ciclo de 2 min</small><b>{e.analisar ? "ANALISAR" : e.ciclo !== null ? mmss(e.ciclo) : "—"}</b></div>
          <div className="mi-cx"><small>Compressões</small><b className={e.cpr ? "ok" : "err"}>{e.cpr ? "ATIVAS" : "PARADAS"}</b></div>
          <div className="mi-cx"><small>Última adrenalina</small><b className={e.adrenalinaHa !== null && e.adrenalinaHa >= 300 ? "err" : ""}>{e.adrenalinaHa === null ? "—" : `há ${mmss(e.adrenalinaHa)}`}</b></div>
          <div className="mi-cx"><small>Choques</small><b>{e.choques}</b></div>
          <div className="mi-cx"><small>Ritmo real (só instrutor)</small><b>{ver ? RITMO[e.rhythm] ?? e.rhythm : "•••"}</b></div>
          <div className="mi-cx"><small>Causa oculta (só instrutor)</small><b>{ver ? e.causa ?? "—" : "•••"}</b></div>
          <button className="btn" onClick={() => setVer(!ver)}>{ver ? "Esconder respostas" : "Mostrar respostas (instrutor)"}</button>
        </aside>
      </div>
      <div className="mi-log">{e.ev.map((x, i) => <div key={i} className={`mi-ev ${x.tipo}`}>{mmss(x.t)} · {x.texto}</div>)}</div>
    </div>
  );
}
