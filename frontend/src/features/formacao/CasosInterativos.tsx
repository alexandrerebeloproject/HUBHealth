import { useRef, useState } from "react";
import { callLLM } from "../../brain/llm";
import { parseJsonLoose } from "../../brain/schema";
import { loadSettings } from "../../lib/store";
import { CASOS_PRONTOS, CasoInt, pontuar, PROMPT_CASO, validarCaso } from "../../formacao/casos";
import { registarAtividade } from "../../formacao/atividades";
import { casosGuardados, guardarCaso } from "../../formacao/pacotes";
import { Icone } from "../../lib/Icone";

export default function CasosInterativos() {
  const [c, setC] = useState<CasoInt | null>(null); const [resp, setResp] = useState<number[]>([]);
  const [tema, setTema] = useState(""); const [nivel, setNivel] = useState("intermédio"); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const ini = useRef(0); const ac = useRef<AbortController | null>(null);
  const comecar = (x: CasoInt) => { setC(x); setResp([]); ini.current = Date.now(); setMsg(""); };
  const gerar = async () => {
    setBusy(true); setMsg(""); ac.current = new AbortController();
    try { const r = await callLLM(loadSettings(), PROMPT_CASO(tema, nivel), [{ role: "user", content: `Gera o caso sobre: ${tema}` }], { json: true, signal: ac.current.signal }); const x = validarCaso(parseJsonLoose(r.text)); if (!x) throw new Error("O caso gerado não tinha o formato esperado. Tente de novo."); comecar(x); }
    catch (e: any) { setMsg(e?.message ?? "Erro"); } finally { setBusy(false); }
  };
  const escolher = (i: number) => {
    const n = [...resp, i]; setResp(n);
    if (n.length === c!.passos.length) registarAtividade({ tipo: "caso interativo", titulo: c!.titulo, data: Date.now(), segundos: Math.round((Date.now() - ini.current) / 1000), pontos: pontuar(n, c!) });
  };
  if (!c) return (
    <div className="ev"><div className="card">
      <h3 style={{ marginTop: 0 }}>Casos clínicos interativos</h3>
      <p className="hint">Casos fictícios que evoluem com as suas decisões: em cada etapa escolhe o passo seguinte e recebe a explicação.</p>
      <h4>Casos prontos (sem IA)</h4>
      <div className="calc-chips">{CASOS_PRONTOS.map((x) => <button key={x.titulo} className="calc-chip" onClick={() => comecar(x)}><span className="calc-nome">{x.titulo}</span></button>)}</div>
      {casosGuardados().length > 0 && <><h4>Casos guardados / importados</h4><div className="calc-chips">{casosGuardados().map((x) => <button key={x.titulo} className="calc-chip" onClick={() => comecar(x)}><span className="calc-nome">{x.titulo}</span></button>)}</div></>}
      <h4>Gerar um caso novo com IA</h4>
      <form className="ev-barra" onSubmit={(e) => { e.preventDefault(); gerar(); }}>
        <input className="search" style={{ flex: 1 }} aria-label="Tema do caso" placeholder="ex.: sépsis com origem urinária no idoso; FA rápida; hipoglicemia" value={tema} onChange={(e) => setTema(e.target.value)} />
        <select className="search" aria-label="Nível" value={nivel} onChange={(e) => setNivel(e.target.value)}><option>básico</option><option>intermédio</option><option>avançado</option></select>
        <button className="btn primary" disabled={busy || !tema.trim()}>{busy ? "A gerar…" : <><Icone n="magia" /> Gerar</>}</button>
        {busy && <button type="button" className="btn" onClick={() => ac.current?.abort()}>Parar</button>}
      </form>
      {msg && <p className="msg err">{msg}</p>}
      <p className="hint">Casos gerados por IA podem conter erros: as explicações são para discutir, não para seguir sem verificar.</p>
    </div></div>
  );
  const k = resp.length; const fim = k === c.passos.length;
  return (
    <div className="ev"><div className="card ci">
      <div className="ev-barra"><h3 style={{ margin: 0, flex: 1 }}>{c.titulo}</h3>{c.ia && <span className="badge warn">gerado por IA</span>}<button className="btn" onClick={() => setC(null)}>Sair</button></div>
      <p className="hint">{c.area} · etapa {Math.min(k + 1, c.passos.length)}/{c.passos.length}</p>
      <p>{c.apresentacao}</p>
      {c.passos.slice(0, Math.min(k + 1, c.passos.length)).map((p, i) => (
        <div key={i} className="ci-passo">
          {p.info && <p className="ci-info"><Icone n="modelos" /> {p.info}</p>}
          <p><strong>{p.pergunta}</strong></p>
          <div className="ci-op">{p.opcoes.map((o, j) => {
            const r = resp[i]; const cls = r === undefined ? "" : j === p.correta ? "certa" : j === r ? "errada" : "";
            return <button key={j} className={`btn ci-btn-op ${cls}`} disabled={r !== undefined} onClick={() => escolher(j)}>{o}</button>;
          })}</div>
          {resp[i] !== undefined && <p className={`ci-exp ${resp[i] === p.correta ? "ok" : "err"}`}>{resp[i] === p.correta ? <><Icone n="certo" /> Certo. </> : <><Icone n="errado" /> Não é a melhor opção. </>}{p.explicacao}</p>}
        </div>
      ))}
      {fim && <div className="ci-fim">
        <h4>Desfecho · {pontuar(resp, c)}%</h4><p>{c.conclusao}</p>
        {c.pontosChave.length > 0 && <><strong>Pontos-chave</strong><ul>{c.pontosChave.map((x) => <li key={x}>{x}</li>)}</ul></>}
        <button className="btn" onClick={() => { guardarCaso(c); setMsg("Caso guardado ✓ (pode juntá-lo a um pacote)"); }}><Icone n="guardar" /> Guardar caso</button> {msg && <span className="hint" role="status">{msg}</span>}{" "}
        <button className="btn" onClick={() => comecar(c)}>Repetir</button> <button className="btn" onClick={() => setC(null)}>Outro caso</button>
      </div>}
    </div></div>
  );
}
