import { useEffect, useState } from "react";
import { baixar } from "../../lib/baixar";
import { imprimir } from "../../memoria/pdf";
import { detectIdentifiers } from "../../caso/deidentify";
import { addTarefa, apagarCama, atualizarCama, BUNDLES, bundleEstado, Cama, delTarefa, devidas, limparTurno, listarCamas, novaCama, passagemSbar, setTarefa } from "../../turno/turno";
import { useArmazem } from "../evidencia/usar";
import { Icone } from "../../lib/Icone";

function CamaCard({ c }: { c: Cama }) {
  const [txt, setTxt] = useState(""); const [hora, setHora] = useState(""); const [aberto, setAberto] = useState(false);
  const ids = detectIdentifiers(`${c.cama} ${c.problema} ${c.S} ${c.B} ${c.A} ${c.R}`);
  const campo = (k: "S" | "B" | "A" | "R", l: string) => <label>{l}<textarea rows={2} value={c[k]} onChange={(e) => atualizarCama(c.id, { [k]: e.target.value })} /></label>;
  return (
    <div className="card turno-cama">
      <div className="ev-barra">
        <strong className="turno-nome">{c.cama}</strong>
        <input className="search" style={{ flex: 1 }} aria-label={`Problema principal ${c.cama}`} placeholder="Problema principal (sem nome do doente)" value={c.problema} onChange={(e) => atualizarCama(c.id, { problema: e.target.value })} />
        <button className="ci-btn" onClick={() => window.confirm(`Retirar ${c.cama}?`) && apagarCama(c.id)}>retirar</button>
      </div>
      {ids.length > 0 && <p className="badge warn">Parece haver identificadores ({ids.map((i) => i.tipo).join(", ")}). Use só o número da cama.</p>}
      <ul className="turno-tarefas">{c.tarefas.map((t) => (
        <li key={t.id} className={t.feita ? "feita" : ""}><label><input type="checkbox" checked={t.feita} onChange={(e) => setTarefa(c.id, t.id, { feita: e.target.checked })} /> <b>{t.hora}</b> {t.texto}</label> <button className="ci-acao" aria-label={`Apagar tarefa ${t.texto}`} onClick={() => delTarefa(c.id, t.id)}>×</button></li>
      ))}</ul>
      <form className="ev-barra" onSubmit={(e) => { e.preventDefault(); if (txt.trim()) { addTarefa(c.id, txt, hora); setTxt(""); setHora(""); } }}>
        <input className="search" type="time" aria-label={`Hora da tarefa ${c.cama}`} value={hora} onChange={(e) => setHora(e.target.value)} />
        <input className="search" style={{ flex: 1 }} aria-label={`Nova tarefa ${c.cama}`} placeholder="Tarefa (ex.: glicemia, antibiótico, penso)" value={txt} onChange={(e) => setTxt(e.target.value)} />
        <button className="btn" disabled={!txt.trim()}>＋</button>
      </form>
      <div className="turno-bundles">{Object.entries(BUNDLES).map(([id, b]) => {
        const ativo = !!c.bundles[id]; const e = ativo ? bundleEstado(c, id) : null;
        return <span key={id} className={`calc-chip ${ativo ? "active" : ""}`}><button className="calc-nome" onClick={() => { const n = { ...c.bundles }; if (ativo) delete n[id]; else n[id] = {}; atualizarCama(c.id, { bundles: n }); }}>{b.nome}{e ? ` ${e.feitos}/${e.total}` : ""}</button></span>;
      })}</div>
      {Object.keys(c.bundles).filter((b) => BUNDLES[b]).map((b) => (
        <fieldset key={b} className="turno-bundle"><legend>{BUNDLES[b].nome}</legend>{BUNDLES[b].itens.map((i) => <label key={i}><input type="checkbox" checked={!!c.bundles[b][i]} onChange={(e) => atualizarCama(c.id, { bundles: { ...c.bundles, [b]: { ...c.bundles[b], [i]: e.target.checked } } })} /> {i}</label>)}</fieldset>
      ))}
      <details open={aberto} onToggle={(e) => setAberto((e.target as HTMLDetailsElement).open)}><summary className="hint">SBAR para a passagem de turno</summary><div className="turno-sbar">{campo("S", "S — Situação")}{campo("B", "B — Antecedentes")}{campo("A", "A — Avaliação")}{campo("R", "R — Recomendações")}</div></details>
    </div>
  );
}

export default function ModoTurno() {
  const camas = useArmazem(listarCamas); const [nova, setNova] = useState(""); const [agora, setAgora] = useState(new Date()); const [notif, setNotif] = useState(() => typeof Notification !== "undefined" && Notification.permission === "granted");
  useEffect(() => { const i = setInterval(() => setAgora(new Date()), 30_000); return () => clearInterval(i); }, []);
  const dev = devidas(camas, agora);
  // Lembrete do sistema (opcional) para tarefas em atraso ainda não avisadas. Notificação local, sem rede.
  useEffect(() => { if (!notif) return; for (const d of dev) if (d.atraso >= 0 && !d.t.avisada) { try { new Notification(`HUBHealth · ${d.cama.cama}`, { body: `${d.t.hora} ${d.t.texto}`, tag: d.t.id }); } catch { /* sem suporte */ } setTarefa(d.cama.id, d.t.id, { avisada: true }); } }, [agora, notif, camas]);
  const md = () => `# Passagem de turno — ${new Date().toLocaleString("pt-PT")}\n\n${passagemSbar(camas)}\n\n_Documento de trabalho sem identificação dos doentes. Confirmar com o registo clínico oficial._`;
  return (
    <div className="ev turno">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Modo turno</h3>
        <p className="hint">Organize o turno por <strong>cama</strong> (nunca pelo nome do doente): tarefas com hora e lembretes, bundles de prevenção e SBAR para a passagem. Fica só neste computador; limpe no fim do turno.</p>
        <form className="ev-barra" onSubmit={(e) => { e.preventDefault(); if (nova.trim()) { novaCama(nova); setNova(""); } }}>
          <input className="search" aria-label="Nova cama" placeholder="ex.: Cama 12" value={nova} onChange={(e) => setNova(e.target.value)} />
          <button className="btn primary" disabled={!nova.trim()}>＋ Cama</button>
          {typeof Notification !== "undefined" && !notif && <button type="button" className="btn" onClick={async () => setNotif((await Notification.requestPermission()) === "granted")}><Icone n="sino" /> Ativar lembretes do sistema</button>}
          {camas.length > 0 && <>
            <button type="button" className="btn" onClick={() => imprimir("Passagem de turno", md())}><Icone n="imprimir" /> Passagem SBAR (PDF)</button>
            <button type="button" className="btn" onClick={() => baixar("passagem-turno.md", md(), "text/markdown")}><Icone n="descarregar" /> Markdown</button>
            <button type="button" className="btn" onClick={() => { navigator.clipboard?.writeText(md()); }}>Copiar</button>
            <button type="button" className="btn" onClick={() => window.confirm("Limpar todo o turno (camas, tarefas, SBAR)?") && limparTurno()}>Limpar turno</button>
          </>}
        </form>
        {dev.length > 0 && <div className="turno-dev" role="status">{dev.map((d) => <div key={d.t.id} className={`farm-alerta ${d.atraso > 0 ? "alto" : ""}`}><span className={`badge ${d.atraso > 0 ? "err" : "warn"}`}>{d.atraso > 0 ? `atraso ${d.atraso} min` : d.atraso === 0 ? "agora" : `em ${-d.atraso} min`}</span> <strong>{d.cama.cama}</strong> · {d.t.hora} {d.t.texto} <button className="ci-btn" onClick={() => setTarefa(d.cama.id, d.t.id, { feita: true })}>feito</button></div>)}</div>}
      </div>
      <div className="turno-grid">{camas.map((c) => <CamaCard key={c.id} c={c} />)}</div>
    </div>
  );
}
