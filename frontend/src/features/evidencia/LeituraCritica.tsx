import { useEffect, useRef, useState } from "react";
import { baixar, nomeFicheiro } from "../../lib/baixar";
import { addNota } from "../../memoria/store";
import { certeza, Desenho, DESCE, DOMINIOS, Ficha, fichaMd, fichaVazia, Juizo, ROB_TXT, robGlobal, SOBE } from "../../evidencia/grade";
import { extrairFicha } from "../../evidencia/ia";
import { atualizarRef, listarRefs } from "../../evidencia/refs";
import { useArmazem } from "./usar";
import { Icone } from "../../lib/Icone";

const desenhoDe = (tipo: string): Desenho => (/RCT/i.test(tipo) ? "RCT" : /revis|meta/i.test(tipo) ? "revisão sistemática" : /coorte|observ|caso/i.test(tipo) ? "observacional" : "RCT");

export default function LeituraCritica({ refId, setRefId }: { refId: string; setRefId: (id: string) => void }) {
  const refs = useArmazem(listarRefs);
  const r = refs.find((x) => x.id === refId) ?? refs[0];
  const [f, setF] = useState<Ficha>(() => r?.ficha ?? fichaVazia(r ? desenhoDe(r.tipo) : "RCT"));
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const ac = useRef<AbortController | null>(null);
  useEffect(() => { setF(r?.ficha ?? fichaVazia(r ? desenhoDe(r.tipo) : "RCT")); setMsg(""); }, [r?.id]);
  if (!r) return <div className="card"><h3 style={{ marginTop: 0 }}>Leitura crítica</h3><p className="hint">Guarde primeiro um artigo nas Referências (a partir de uma pesquisa, BibTeX/RIS ou à mão).</p></div>;
  const set = (p: Partial<Ficha>) => setF({ ...f, ...p });
  const guardar = () => { atualizarRef(r.id, { ficha: f }); setMsg("Ficha guardada ✓"); };
  const ia = async () => {
    ac.current = new AbortController(); setBusy(true); setMsg("");
    try { setF(await extrairFicha(r.titulo, r.resumo, f, ac.current.signal)); setMsg("Pré-preenchido pela IA a partir do resumo: confirme no texto integral."); }
    catch (e: any) { setMsg(e?.message ?? "Erro"); } finally { setBusy(false); }
  };
  const campo = (k: "P" | "I" | "C" | "O" | "n" | "seguimento" | "resultado", l: string) => <label className={k === "resultado" ? "largo" : ""}>{l}<textarea className="search" rows={k === "resultado" ? 3 : 2} value={f[k]} onChange={(e) => set({ [k]: e.target.value } as any)} /></label>;
  const md = () => fichaMd(r.titulo, f);
  return (
    <div className="card ev-ficha">
      <h3 style={{ marginTop: 0 }}>Leitura crítica</h3>
      <select className="search" aria-label="Artigo" value={r.id} onChange={(e) => setRefId(e.target.value)} style={{ width: "100%" }}>{refs.map((x) => <option key={x.id} value={x.id}>{x.ficha ? "✓ " : ""}{x.titulo.slice(0, 110)}{x.ano ? ` (${x.ano})` : ""}</option>)}</select>
      {r.resumo && <details><summary className="hint">Resumo</summary><p className="hint">{r.resumo}</p></details>}
      <div className="ev-barra">
        <label>Desenho <select className="search" value={f.desenho} onChange={(e) => set({ desenho: e.target.value as Desenho, rob: {} })}>{(["RCT", "observacional", "revisão sistemática", "outro"] as Desenho[]).map((d) => <option key={d}>{d}</option>)}</select></label>
        <button className="btn" disabled={busy} onClick={ia} title="Envia o título e o resumo ao modelo escolhido nas Definições">{busy ? "A extrair…" : <><Icone n="magia" /> Pré-preencher com IA (resumo)</>}</button>
        {busy && <button className="btn" onClick={() => ac.current?.abort()}>Parar</button>}
      </div>
      <h4>PICO e resultados</h4>
      <div className="ev-grid">{campo("P", "P — População")}{campo("I", "I — Intervenção/exposição")}{campo("C", "C — Comparador")}{campo("O", "O — Resultado(s)")}{campo("n", "n (participantes)")}{campo("seguimento", "Seguimento")}{campo("resultado", "Resultado principal (efeito, IC 95%)")}</div>
      <h4>Risco de viés — {f.desenho === "RCT" ? "RoB 2" : f.desenho === "observacional" ? "ROBINS-I" : f.desenho === "revisão sistemática" ? "AMSTAR 2 (domínios críticos)" : "global"} (simplificado) · <span className={`rob r-${robGlobal(f) || "na"}`}>{ROB_TXT[robGlobal(f)]}</span></h4>
      <table className="ev-rob"><tbody>{DOMINIOS[f.desenho].map((d) => (
        <tr key={d.id}><td><strong>{d.nome}</strong><br /><span className="hint">{d.ajuda}</span></td>
          <td>{(["baixo", "algumas", "alto"] as Juizo[]).map((j) => <label key={j} className={`rob-op r-${j}`}><input type="radio" name={`rob-${d.id}`} checked={f.rob[d.id] === j} onChange={() => set({ rob: { ...f.rob, [d.id]: j } })} /> {ROB_TXT[j]}</label>)}</td></tr>
      ))}</tbody></table>
      <h4>Certeza da evidência (GRADE) · <span className={`grade g-${certeza(f).replace(" ", "-")}`}>{certeza(f)}</span></h4>
      <p className="hint">Começa em {f.desenho === "observacional" || f.desenho === "outro" ? "baixa (observacional)" : "alta (ensaios aleatorizados)"}. Para um resultado concreto.</p>
      <div className="ev-grade">
        {DESCE.map((d) => <label key={d.id}>↓ {d.nome}<select className="search" value={f.desce[d.id] ?? 0} onChange={(e) => set({ desce: { ...f.desce, [d.id]: Number(e.target.value) as 0 | 1 | 2 } })}><option value={0}>sem problema</option><option value={1}>grave (−1)</option><option value={2}>muito grave (−2)</option></select></label>)}
        {f.desenho === "observacional" && SOBE.map((d) => <label key={d.id}>↑ {d.nome}<select className="search" value={f.sobe[d.id] ?? 0} onChange={(e) => set({ sobe: { ...f.sobe, [d.id]: Number(e.target.value) as 0 | 1 | 2 } })}><option value={0}>não</option><option value={1}>+1</option><option value={2}>+2</option></select></label>)}
      </div>
      <label className="largo">Notas / aplicabilidade<textarea className="search" rows={3} value={f.notas} onChange={(e) => set({ notas: e.target.value })} /></label>
      <div className="ev-barra">
        <button className="btn primary" onClick={guardar}>Guardar ficha</button>
        <button className="btn" onClick={() => baixar(`ficha-${nomeFicheiro(r.titulo)}.md`, md(), "text/markdown")}><Icone n="descarregar" /> Markdown</button>
        <button className="btn" onClick={() => { addNota({ escopo: "global", texto: md(), tags: ["leitura-critica"] }); setMsg("Guardada na Memória ✓"); }}>Guardar na Memória</button>
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
    </div>
  );
}
