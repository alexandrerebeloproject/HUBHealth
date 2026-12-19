import { useEffect, useRef, useState } from "react";
import { act, Action, advance, devePesquisarRitmo, emParagem, init, POSROSC_ITENS, State } from "../../sim/engine";
import { vitais } from "../../sim/ecg";
import { debrief, relatorioMd, resumoTexto } from "../../sim/debrief";
import { imprimir } from "../../memoria/pdf";
import { baixar, nomeFicheiro } from "../../lib/baixar";
import { guardarSessao } from "../../sim/sessoes";
import { CAUSAS, Cause, cenarioAleatorio, pedDoses, regenerarCenario, SCENARIOS, Scenario } from "../../sim/scenarios";
import { fracaoTotal } from "../../sim/engine";
import Monitor from "./Monitor";
import { abrirCanal, MsgCanal } from "../../sim/canal";
import { CHECKLIST, Equipa, equipaMd, equipaVazia, PAPEIS, pontuacaoEquipa, temEquipa } from "../../sim/equipa";
import { Icone, NomeIcone } from "../../lib/Icone";

const mmss = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
const POS: Record<string, string> = { via_aerea: "Via aérea avançada (intubação se houver competências)", o2_94_98: "Titular O₂ (SpO₂ 94–98%) e normocapnia", pam: "PA sistólica >100 ou PAM >60–65 mmHg", ecg12: "ECG de 12 derivações", icp: "Angiografia coronária imediata se STEMI/suspeita de oclusão", febre: "Prevenir febre (temperatura ≤37,5 °C) se comatoso", uci: "Transferir para UCI (prognóstico multimodal ≥72 h)" };

export default function Treino({ onMentor }: { onMentor: (texto: string) => void }) {
  const [s, setS] = useState<State | null>(null); const [vel, setVel] = useState(1); const [pausa, setPausa] = useState(false);
  const [energia, setEnergia] = useState(200); const [sync, setSync] = useState(false); const guardado = useRef(false); const [equipa, setEquipa] = useState(""); const [erroPdf, setErroPdf] = useState("");
  const [regen, setRegen] = useState(false); const [novoTitulo, setNovoTitulo] = useState(false);
  const [eq, setEq] = useState<Equipa>(equipaVazia); const canal = useRef<BroadcastChannel | null>(null);
  useEffect(() => { canal.current = abrirCanal(); return () => { canal.current?.close(); canal.current = null; }; }, []);
  // Envia o estado para o monitor do instrutor (outra janela) sempre que muda.
  useEffect(() => {
    const c = canal.current; if (!c) return;
    if (!s) { c.postMessage({ tipo: "fim-sessao" } satisfies MsgCanal); return; }
    const ciclo = s.cpr && s.cicloInicio !== null ? Math.max(0, 120 - (s.t - s.cicloInicio)) : null;
    c.postMessage({ tipo: "estado", titulo: s.sc.titulo, t: s.t, rhythm: s.rhythm, cpr: s.cpr, ligado: s.monitor || s.pads, v: vitais(s), ciclo, analisar: devePesquisarRitmo(s), ev: s.ev.slice(-10), fim: s.fim, causa: s.cause ? CAUSAS[s.cause].nome : null, adrenalinaHa: s.adrUltima !== null ? s.t - s.adrUltima : null, choques: s.shocks } satisfies MsgCanal);
  }, [s]);
  const iniciar = (c: Scenario) => { guardado.current = false; setPausa(false); setEnergia(c.ped ? pedDoses(c.ped.peso).energia : 200); setS(init(c, Date.now() % 1e6)); };
  useEffect(() => {
    if (!s || s.fim || pausa) return;
    const id = setInterval(() => setS((x) => (x && !x.fim ? advance(x, vel) : x)), 1000); return () => clearInterval(id);
  }, [!!s, s?.fim, pausa, vel]);
  const d = s?.fim ? debrief(s) : null;
  useEffect(() => {
    if (s?.fim && d && !guardado.current) { guardado.current = true; guardarSessao({ data: Date.now(), cenario: s.sc.titulo, pontos: d.pontos, resultado: d.resultado, fracao: s.sc.pulso ? null : fracaoTotal(s), tempoCompressao: s.cprFirst, tempoChoque: s.primeiroChoque, erros: s.erros.length, duracao: Math.round(s.t), equipa: equipa.trim() || undefined, closedLoop: temEquipa(eq) ? pontuacaoEquipa(eq) : undefined, codigos: [...new Set(s.erros)] }); }
  }, [s?.fim]);
  // Ajusta a altura do treino ao espaço visível (sem scroll da página em ecrãs de computador).
  const caixa = useRef<HTMLDivElement>(null); const ativa = !!s;
  useEffect(() => {
    const el = caixa.current; if (!el) return; const sc = el.closest(".content"); sc?.scrollTo({ top: 0 });
    const medir = () => { const r = el.getBoundingClientRect(); const fundo = sc ? sc.getBoundingClientRect().bottom - parseFloat(getComputedStyle(sc).paddingBottom || "0") : window.innerHeight; el.style.setProperty("--treino-h", `${Math.max(420, Math.floor(fundo - r.top - (sc?.scrollTop ?? 0)))}px`); };
    medir(); window.addEventListener("resize", medir); return () => window.removeEventListener("resize", medir);
  }, [ativa]);
  const logRef = useRef<HTMLDivElement>(null); useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [s?.ev.length]);

  if (!s) return (
    <div className="sim-stage">
      <div className="sim-head glass">
        <h3>Escolha um cenário</h3>
        <p className="hint">Cenários fictícios. O motor decide a fisiologia; nada é gerado por IA. Algoritmo: ERC (ver nota na aba «Algoritmos»).</p>
        <button className="btn" onClick={() => window.open("#/monitor", "scc-monitor", "popup,width=1200,height=760")} title="Abre uma janela com o monitor para arrastar para o projetor/2.º ecrã"><Icone n="monitor" /> Abrir monitor do instrutor (2.º ecrã)</button>
      </div>
      <div className="sim-grid">
        {[...SCENARIOS.filter((x) => !x.ped), null].map((c: Scenario | null) => {
          const tag = !c ? "ALEATÓRIO" : (c.ped ? "PEDIÁTRICO · " : "") + (c.modo === "sav" ? "SAV" : c.modo === "sbv" ? "SBV + DAE" : c.modo === "brady" ? "BRADICARDIA" : "TAQUICARDIA");
          const ic = !c ? "dado" : c.modo === "sbv" ? "coracao" : c.modo === "sav" ? "raio" : "grafico";
          return (
            <button key={c?.id ?? "rand"} className={`sim-card glass m-${c?.modo ?? "rand"}`} onClick={() => iniciar(c ?? cenarioAleatorio(Date.now() % 100000))}>
              <span className="sim-ic"><Icone n={ic as NomeIcone} /></span>
              <span className="sim-tag">{tag}</span>
              <b>{c ? c.titulo.replace(/^(SAV|SBV \+ DAE|SAV pediátrico|SBV pediátrico) — /, "").replace(/^./, (m) => m.toUpperCase()) : "Cenário aleatório"}</b>
              <small>{c ? c.resumo : "Causa oculta por descobrir: ritmo e causa sorteados."}</small>
              <i>INICIAR ▸</i>
            </button>
          );
        })}
      </div>
    </div>
  );

  const go = (a: Action) => setS((x) => (x ? act(x, a) : x));
  // Gera um cenário novo do mesmo tipo (outro doente/apresentação); no aleatório sorteia outro ritmo e causa.
  const regenerar = () => {
    if (regen) return;
    if (!s.fim && s.ev.length > 1 && !window.confirm("Gerar um novo cenário? A sessão atual é descartada (não entra no desempenho).")) return;
    setRegen(true); setPausa(true);
    const novo = regenerarCenario(s.sc, Math.floor(Math.random() * 1e6));
    setTimeout(() => { iniciar(novo); setRegen(false); setNovoTitulo(true); setTimeout(() => setNovoTitulo(false), 1600); }, 900);
  };
  const B = ({ a, children, off }: { a: Action; children: string; off?: boolean }) => <button className="btn" disabled={!!s.fim || off} onClick={() => go(a)}>{children}</button>;
  const par = emParagem(s); const modo = s.sc.modo; const ligado = s.monitor || s.pads; const v = vitais(s);
  const ciclo = s.cpr && s.cicloInicio !== null ? Math.max(0, 120 - (s.t - s.cicloInicio)) : null;
  const P = s.sc.ped; const PD = P ? pedDoses(P.peso) : null;
  const energias = PD && P ? [...new Set([1, 2, 4, 6, 8].map((k) => Math.min(360, Math.round(k * P.peso))))] : [70, 120, 130, 150, 200, 360];
  const fimTexto = s.fim === "ROSC" ? "ROSC" : s.fim === "estavel" ? "Doente estabilizado" : "Fim da sessão";

  return (
    <div className="treino" ref={caixa}>
      <div className="card treino-barra">
        <strong className={novoTitulo ? "treino-novo" : ""}>{s.sc.titulo}</strong><span className="badge"><Icone n="relogio" /> {mmss(s.t)}</span>{P && PD && <span className="badge" title="Doses calculadas por peso (ERC PLS)">Pediátrico · {P.idade} · {P.peso} kg · choque {PD.energia} J · adrenalina {PD.adrenalina} µg</span>}
        {ciclo !== null && <span className={`badge ${devePesquisarRitmo(s) ? "err" : "ok"}`} role="status">{devePesquisarRitmo(s) ? "Ciclo de 2 min completo: ANALISAR RITMO" : `Próxima análise em ${mmss(ciclo)}`}</span>}
        {par && <span className="badge warn">Compressões {s.cpr ? "ativas" : "PARADAS"}</span>}
        <label className="hint">Velocidade <select style={{ color: "var(--text)", background: "rgba(2,11,31,.9)", border: "1px solid var(--border)", borderRadius: 6, padding: "4px 6px" }} value={vel} onChange={(e) => setVel(Number(e.target.value))}><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></label>
        <button className="btn" onClick={() => setPausa(!pausa)} disabled={!!s.fim}>{pausa ? "Retomar relógio" : "Pausar relógio"}</button>
        <button className="btn" onClick={() => window.open("#/monitor", "scc-monitor", "popup,width=1200,height=760")}><Icone n="monitor" /> Monitor do instrutor</button>
        <button className="btn" onClick={() => setS(null)}>Sair</button>
      </div>
      <details className="card eq-painel">
        <summary><strong><Icone n="equipa" /> Modo equipa</strong> <span className="hint">papéis e comunicação em circuito fechado{temEquipa(eq) ? ` · ${pontuacaoEquipa(eq)}/${CHECKLIST.length}` : ""}</span></summary>
        <p className="hint">Atribua os papéis (iniciais ou nomes de formandos, nunca de doentes). O formador assinala os comportamentos observados; entram no relatório de debriefing.</p>
        <div className="eq-papeis">{PAPEIS.map((p) => <label key={p.id}>{p.nome}<input value={eq.papeis[p.id] ?? ""} onChange={(e) => setEq({ ...eq, papeis: { ...eq.papeis, [p.id]: e.target.value } })} /></label>)}</div>
        <div className="eq-check">{CHECKLIST.map((c) => <label key={c.id}><input type="checkbox" checked={!!eq.check[c.id]} onChange={(e) => setEq({ ...eq, check: { ...eq.check, [c.id]: e.target.checked } })} /> {c.txt}</label>)}</div>
        <label className="eq-notas">Observações do formador<textarea rows={2} value={eq.notas} onChange={(e) => setEq({ ...eq, notas: e.target.value })} /></label>
      </details>
      <div className="treino-corpo">
      {regen && <div className="treino-regen" role="status" aria-live="polite"><div className="treino-regen-caixa"><span className="spinner" aria-hidden /><strong>A gerar novo cenário…</strong><span className="hint">Outro doente, outra apresentação</span></div></div>}
      <div className="treino-esq">
      <Monitor rhythm={s.rhythm} cpr={s.cpr} ligado={ligado} v={v} />
      <div className="card treino-registo"><div className="treino-registo-topo"><strong>Registo</strong><button className="ci-btn" onClick={regenerar} disabled={regen} aria-busy={regen} title={s.sc.id === "aleatorio" ? "Sorteia outro ritmo e outra causa oculta" : "Gera outro cenário do mesmo tipo (outro doente e apresentação)"}><Icone n="regenerar" className={regen ? "ico-gira" : ""} /> {regen ? "A gerar…" : "Regenerar cenário"}</button></div>
        <div ref={logRef} className="treino-log" aria-live="polite">
          {s.ev.map((e, i) => <div key={i} style={{ color: e.tipo === "erro" ? "#ff8a80" : e.tipo === "aviso" ? "#ffd180" : e.tipo === "ok" ? "#9be7a0" : undefined }}>{mmss(e.t)} · {e.texto}</div>)}</div></div>
      </div>
      <div className="treino-dir">
      {!s.fim && (
        <div className="card treino-acoes">
          {modo === "sbv" && <div className="tabs" style={{ padding: 0, flexWrap: "wrap" }}>
            <B a={{ a: "seguranca" }}>1. Segurança</B><B a={{ a: "estimular" }}>2. Estimular</B><B a={{ a: "via_aerea" }}>3. Abrir via aérea</B><B a={{ a: "respiracao" }}>4. Ver respiração (10 s)</B>{P && <B a={{ a: "resgate" }}>5 insuflações iniciais</B>}
            <B a={{ a: "ligar112" }}>5. Ligar 112</B><B a={{ a: "pedir_dae" }}>6. Pedir DAE</B><B a={{ a: "dae_ligar" }}>Ligar DAE + pás</B></div>}
          <div className="tabs" style={{ padding: 0, flexWrap: "wrap" }}>
            {(modo === "sav" || modo === "sbv") && <><B a={{ a: s.cpr ? "parar_cpr" : "iniciar_cpr" }}>{s.cpr ? "Parar compressões" : P ? "Iniciar compressões 15:2" : "Iniciar compressões 30:2"}</B>{modo === "sav" && <B a={{ a: "chamar_ajuda" }}>Chamar equipa/carro</B>}{modo === "sav" && P && <B a={{ a: "resgate" }}>5 insuflações iniciais</B>}</>}
            {modo !== "sbv" && <><B a={{ a: "monitor" }}>Ligar monitor</B><B a={{ a: "pads" }}>Colocar pás</B></>}
            <B a={{ a: "analisar" }}>Analisar ritmo</B>
            {modo !== "sbv" && <B a={{ a: "iv" }}>Acesso EV/IO</B>}
            {(modo === "sav" || modo === "sbv") && <B a={{ a: "pulso" }}>Pesquisar pulso (10 s)</B>}
          </div>
          <div className="tabs" style={{ padding: 0, flexWrap: "wrap", alignItems: "center" }}>
            <strong className="treino-grp">Desfibrilhador</strong>
            <select style={{ color: "var(--text)", background: "rgba(2,11,31,.9)", border: "1px solid var(--border)", borderRadius: 6, padding: "6px" }} aria-label="Energia" value={energia} onChange={(e) => setEnergia(Number(e.target.value))}>{energias.map((e) => <option key={e} value={e}>{e} J{P ? ` (${(e / P.peso).toFixed(1).replace(".", ",").replace(",0", "")} J/kg)` : ""}</option>)}</select>
            <label className="hint"><input type="checkbox" checked={sync} onChange={(e) => setSync(e.target.checked)} /> Sync</label>
            <B a={{ a: "carregar", energia }}>Carregar</B><B a={{ a: "afastar" }}>«Afastem-se!»</B>{modo === "sav" && <B a={{ a: "pads_ap" }}>Pás ântero-posteriores</B>}<B a={{ a: "choque", sync }} off={s.carga === null}>{`Choque${s.carga !== null ? ` (${s.carga} J)` : ""}`}</B>
          </div>
          {modo === "sav" && <div className="tabs" style={{ padding: 0, flexWrap: "wrap" }}>
            <B a={{ a: "adrenalina" }}>{PD ? `Adrenalina ${PD.adrenalina} µg (10 µg/kg)` : "Adrenalina 1 mg"}</B><B a={{ a: "amiodarona" }}>{PD ? `Amiodarona ${PD.amiodarona} mg (5 mg/kg)` : "Amiodarona (300/150 mg)"}</B><B a={{ a: "lidocaina" }}>{PD ? `Lidocaína ${PD.lidocaina} mg (1 mg/kg)` : "Lidocaína (100+50 mg)"}</B><B a={{ a: "ventilar" }}>Ventilar O₂ 100%</B><B a={{ a: "sga" }}>Via aérea supraglótica</B><B a={{ a: "tot" }}>Tubo endotraqueal</B><B a={{ a: "capnografia" }}>Capnografia</B><B a={{ a: "fluidos" }}>{PD ? `Bólus ${PD.fluidos} ml (10 ml/kg)` : "Fluidos EV"}</B><B a={{ a: "calcio" }}>Cálcio EV</B><B a={{ a: "bicarbonato" }}>Bicarbonato</B></div>}
          {(modo === "brady") && <div className="tabs" style={{ padding: 0, flexWrap: "wrap" }}>{P && <><B a={{ a: "ventilar" }}>Oxigenar e ventilar (O₂ 100%)</B><B a={{ a: "iniciar_cpr" }}>Iniciar compressões 15:2</B></>}<B a={{ a: "atropina" }}>{P ? `Atropina ${Math.max(100, Math.min(500, Math.round(20 * P.peso)))} µg` : "Atropina 500 µg"}</B><B a={{ a: "pacing" }}>Pacing transcutâneo</B><B a={{ a: "inf_adrenalina" }}>Perfusão de adrenalina</B><B a={{ a: "capnografia" }}>Capnografia</B></div>}
          {modo === "sav" && <details><summary className="hint">Causas reversíveis (4H/4T): tratar</summary><div className="tabs" style={{ padding: 0, flexWrap: "wrap", marginTop: 8 }}>
            {(Object.keys(CAUSAS) as Cause[]).map((c) => <button key={c} className="btn" disabled={s.causasTratadas.includes(c)} title={CAUSAS[c].pista} onClick={() => go({ a: "causa", causa: c })}>{CAUSAS[c].nome}</button>)}</div></details>}
        </div>
      )}
      {s.fim === "ROSC" && (
        <div className="card"><strong>Cuidados pós-reanimação</strong><p className="hint">Assinale o que faria (não termina a sessão; conta para o debriefing).</p>
          <div className="form" style={{ maxWidth: "none" }}>{POSROSC_ITENS.map((i) => <label key={i} className="hint" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={s.posRosc.includes(i)} onChange={() => go({ a: "posrosc", item: i })} /> {POS[i]}</label>)}</div></div>
      )}
      {s.fim && d && (
        <div className="card" style={{ borderColor: s.fim === "morte" ? "#ff5252" : "#39ff88" }}>
          <h3 style={{ marginTop: 0 }}>{fimTexto} — debriefing</h3>
          <p><strong>{d.pontos}/100 — {d.nota}</strong> <span className="hint">(pontuação do exercício, não é uma avaliação clínica)</span></p>
          <table style={{ width: "100%", fontSize: ".9rem" }}><tbody>{d.metricas.map((m) => <tr key={m.nome}><td>{m.nome}</td><td><strong>{m.valor}</strong></td><td className="hint">alvo: {m.alvo}</td><td>{m.ok === null ? "" : m.ok ? <Icone n="certoCirculo" className="ico-ok" titulo="cumprido" /> : <Icone n="alerta" className="ico-aviso" titulo="a melhorar" />}</td></tr>)}</tbody></table>
          {s.sc.modo === "sav" && s.fim === "ROSC" && <p className="hint">Pós-ROSC: {s.posRosc.length}/{POSROSC_ITENS.length} itens assinalados.</p>}
          {d.erros.length > 0 ? <><strong>Erros e porquê</strong><ul>{d.erros.map((e) => <li key={e.codigo}>{e.texto} {e.n > 1 ? `(×${e.n})` : ""} — <span className="hint">{e.ref}</span></li>)}</ul></> : <p>Sem erros assinalados. Muito bem!</p>}
          {d.causa && <p><strong>Causa oculta:</strong> {d.causa}</p>}
          <strong>Perguntas de reflexão</strong><ul>{d.perguntas.map((q) => <li key={q}>{q}</li>)}</ul>
          <div className="form" style={{ maxWidth: "none", margin: "10px 0" }}>
            <label>Participantes / equipa (opcional, aparece no relatório; não escreva dados de doentes)<input value={equipa} onChange={(e) => setEquipa(e.target.value)} placeholder="Ex.: Equipa B — turno da manhã" /></label>
          </div>
          <button className="btn" onClick={() => { setErroPdf(""); try { imprimir(`Debriefing — ${s.sc.titulo}`, relatorioMd(s, d, equipa, equipaMd(eq))); } catch (e: any) { setErroPdf(e.message); } }}><Icone n="imprimir" /> Relatório de debriefing (PDF)</button>{" "}
          <button className="btn" onClick={() => baixar(`debriefing-${nomeFicheiro(s.sc.titulo)}.md`, relatorioMd(s, d, equipa, equipaMd(eq)), "text/markdown")}><Icone n="descarregar" /> Relatório (Markdown)</button>{" "}
          {erroPdf && <span className="badge err" role="alert">{erroPdf}</span>}
          <button className="btn" onClick={() => onMentor(resumoTexto(s, d))}>Discutir com o mentor</button>{" "}
          <button className="btn" onClick={() => setS(null)}>Novo cenário</button>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}
