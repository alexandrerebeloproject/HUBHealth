import { useEffect, useRef, useState } from "react";
import { callLLM } from "../../brain/llm";
import { parseJsonLoose } from "../../brain/schema";
import { loadSettings } from "../../lib/store";
import { listNotas } from "../../memoria/store";
import { listarSessoes } from "../../sim/sessoes";
import { adicionarCartoes, apagarBaralho, baralhos, cartoesDeJson, dasNotas, devidos, doQuiz, dosErros, listarCartoes, PROMPT_CARTOES, responder } from "../../formacao/flashcards";
import { registarAtividade } from "../../formacao/atividades";
import { useArmazem } from "../evidencia/usar";
import { Icone } from "../../lib/Icone";

export default function Flashcards() {
  const todos = useArmazem(listarCartoes); const [bar, setBar] = useState(""); const [virado, setVirado] = useState(false);
  const [msg, setMsg] = useState(""); const [estudo, setEstudo] = useState(false); const [feitos, setFeitos] = useState(0);
  const [txt, setTxt] = useState(""); const [busy, setBusy] = useState(false); const [manual, setManual] = useState({ frente: "", verso: "" });
  const ini = useRef<number | null>(null);
  const fila = devidos(todos, Date.now(), bar || undefined); const atual = estudo ? fila[0] : undefined;
  const terminar = () => { if (ini.current) registarAtividade({ tipo: "flashcards", titulo: `Revisão de ${feitos} cartões${bar ? ` (${bar})` : ""}`, data: Date.now(), segundos: Math.round((Date.now() - ini.current) / 1000) }); ini.current = null; setEstudo(false); };
  useEffect(() => { if (estudo && !atual) terminar(); }, [estudo, !!atual]);
  useEffect(() => () => { if (ini.current) registarAtividade({ tipo: "flashcards", titulo: "Revisão", data: Date.now(), segundos: Math.round((Date.now() - ini.current) / 1000) }); }, []);
  const add = (l: Parameters<typeof adicionarCartoes>[0], o: string) => { const n = adicionarCartoes(l); setMsg(n ? `${n} cartões adicionados (${o}).` : `Sem cartões novos (${o}).`); };
  const ia = async () => {
    setBusy(true); setMsg("");
    try { const r = await callLLM(loadSettings(), PROMPT_CARTOES, [{ role: "user", content: txt.slice(0, 12000) }], { json: true }); const l = cartoesDeJson(parseJsonLoose(r.text), "Gerados por IA"); if (!l.length) throw new Error("A IA não devolveu cartões válidos."); add(l, "IA — reveja-os"); setTxt(""); }
    catch (e: any) { setMsg(e?.message ?? "Erro"); } finally { setBusy(false); }
  };
  const q = (n: number) => { responder(atual!.id, n); setVirado(false); setFeitos(feitos + 1); };
  const bs = baralhos(todos);
  return (
    <div className="ev fc">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Flashcards (repetição espaçada)</h3>
        <p className="hint">Revê cada cartão no dia certo (algoritmo SM-2): o que sabe bem aparece cada vez menos, o que falha volta depressa. {todos.length} cartões · <strong>{devidos(todos).length} para hoje</strong>.</p>
        <div className="ev-barra">
          <select className="search" aria-label="Baralho" value={bar} onChange={(e) => setBar(e.target.value)}><option value="">Todos os baralhos</option>{bs.map((b) => <option key={b}>{b}</option>)}</select>
          <button className="btn primary" disabled={!fila.length} onClick={() => { setEstudo(true); setFeitos(0); setVirado(false); ini.current = Date.now(); }}><Icone n="reproduzir" /> Estudar ({fila.length})</button>
          {bar && <button className="ci-btn" onClick={() => window.confirm(`Apagar o baralho «${bar}»?`) && (apagarBaralho(bar), setBar(""))}>apagar baralho</button>}
          {msg && <span className="hint" role="status">{msg}</span>}
        </div>
      </div>
      {estudo && atual && (
        <div className="card fc-cartao" aria-live="polite">
          <p className="hint">{atual.baralho} · {fila.length} por rever</p>
          <p className="fc-frente">{atual.frente}</p>
          {virado ? <>
            <p className="fc-verso">{atual.verso}</p>
            <div className="ev-barra fc-q">
              <button className="btn" onClick={() => q(1)}>Errei</button><button className="btn" onClick={() => q(3)}>Difícil</button>
              <button className="btn primary" onClick={() => q(4)}>Bem</button><button className="btn" onClick={() => q(5)}>Fácil</button>
            </div>
          </> : <button className="btn primary" onClick={() => setVirado(true)}>Mostrar resposta</button>}
          <button className="ci-btn" onClick={terminar}>terminar</button>
        </div>
      )}
      {estudo && !atual && <div className="card"><p><Icone n="certoCirculo" /> Revisão concluída ({feitos} cartões).</p></div>}
      <div className="card">
        <h4 style={{ marginTop: 0 }}>Criar cartões</h4>
        <div className="ev-barra">
          <button className="btn" onClick={() => add(doQuiz(["SBV", "DAE"]), "quiz SBV/DAE")}>Do quiz SBV + DAE</button>
          <button className="btn" onClick={() => add(doQuiz(["SAV"]), "quiz SAV")}>Do quiz SAV</button>
          <button className="btn" onClick={() => add(dosErros(listarSessoes().flatMap((s) => s.codigos ?? [])), "erros das simulações")}>Dos meus erros nas simulações</button>
          <button className="btn" onClick={() => add(dasNotas(listNotas()), "notas com «pergunta :: resposta»")}>Das notas da Memória (pergunta :: resposta)</button>
        </div>
        <form className="ev-barra" onSubmit={(e) => { e.preventDefault(); add([{ ...manual, baralho: bar || "Manual", origem: "manual" }], "manual"); setManual({ frente: "", verso: "" }); }}>
          <input className="search" aria-label="Frente" placeholder="Frente (pergunta)" value={manual.frente} onChange={(e) => setManual({ ...manual, frente: e.target.value })} style={{ flex: 1 }} />
          <input className="search" aria-label="Verso" placeholder="Verso (resposta)" value={manual.verso} onChange={(e) => setManual({ ...manual, verso: e.target.value })} style={{ flex: 1 }} />
          <button className="btn" disabled={!manual.frente.trim() || !manual.verso.trim()}>＋ Adicionar</button>
        </form>
        <details><summary className="hint">Gerar com IA a partir de um texto (ex.: uma resposta do chat ou um resumo de guideline)</summary>
          <textarea className="search" rows={4} style={{ width: "100%", boxSizing: "border-box" }} aria-label="Texto para gerar cartões" value={txt} onChange={(e) => setTxt(e.target.value)} />
          <button className="btn" disabled={busy || txt.trim().length < 80} onClick={ia}>{busy ? "A gerar…" : <><Icone n="magia" /> Gerar cartões</>}</button> <span className="hint">O texto é enviado ao modelo escolhido nas Definições. Reveja sempre os cartões gerados.</span>
        </details>
      </div>
    </div>
  );
}
