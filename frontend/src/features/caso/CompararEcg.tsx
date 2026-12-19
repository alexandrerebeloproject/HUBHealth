import { useState } from "react";
import { compararEcg, qtc, resumoComparacao } from "../../analise/compararEcg";
import { ECG_VAZIO, EcgCampos } from "./ecgExtract";
import { OPC, ROT } from "./EcgEditavel";
import { addCalculo } from "./rascunho";

const emit = (name: string, detail?: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }));

function Coluna({ titulo, c, set }: { titulo: string; c: EcgCampos; set: (c: EcgCampos) => void }) {
  const q = qtc(Number(c.qt) || null, Number(c.fc) || null);
  return (
    <fieldset className="cmp-col"><legend>{titulo}</legend>
      {(Object.keys(ROT) as (keyof EcgCampos)[]).map((k) => OPC[k]
        ? <label key={k}>{ROT[k]}<select aria-label={`${titulo} ${ROT[k]}`} value={c[k]} onChange={(e) => set({ ...c, [k]: e.target.value })}>{OPC[k]!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        : <label key={k}>{ROT[k]}<input aria-label={`${titulo} ${ROT[k]}`} type="number" value={c[k]} onChange={(e) => set({ ...c, [k]: e.target.value })} /></label>)}
      {q && <p className="hint">QTc (Bazett): {q} ms</p>}
    </fieldset>
  );
}

/** Compara dois ECG preenchidos/confirmados pelo utilizador (regras fixas, sem IA). */
export default function CompararEcg() {
  const [a, setA] = useState<EcgCampos>(ECG_VAZIO); const [b, setB] = useState<EcgCampos>(ECG_VAZIO);
  const [da, setDa] = useState("anterior"); const [db, setDb] = useState("atual"); const [msg, setMsg] = useState("");
  const preenchido = (c: EcgCampos) => !!(c.fc || c.qrs || c.qt || c.pr);
  const m = preenchido(a) && preenchido(b) ? compararEcg(a, b) : [];
  const resumo = resumoComparacao(m, da, db);
  return (
    <details className="form cmp-ecg" style={{ maxWidth: "none", marginBottom: 12 }}>
      <summary><strong>Comparar dois ECG (anterior vs atual)</strong></summary>
      <p className="hint">Preencha os valores medidos nos dois traçados (pode usar a leitura assistida acima para cada um). As diferenças são assinaladas por regras fixas.</p>
      <div className="cmp-datas"><label>Rótulo A<input value={da} onChange={(e) => setDa(e.target.value)} /></label><label>Rótulo B<input value={db} onChange={(e) => setDb(e.target.value)} /></label></div>
      <div className="cmp-grid"><Coluna titulo={`A (${da})`} c={a} set={setA} /><Coluna titulo={`B (${db})`} c={b} set={setB} /></div>
      {m.length > 0 && <div aria-live="polite">
        {m.map((x, i) => <div key={i} className={`farm-alerta ${x.nivel === "alto" ? "alto" : ""}`}>{x.nivel !== "info" && <span className={`badge ${x.nivel === "alto" ? "err" : "warn"}`}>{x.nivel === "alto" ? "alto" : "moderado"}</span>} {x.texto}</div>)}
        <button className="btn" onClick={() => { addCalculo(resumo); setMsg("Adicionado ao caso ✓"); }}>Adicionar ao caso atual</button>{" "}
        <button className="btn" onClick={() => emit("scc-insert", resumo)}>Enviar para o chat</button> {msg && <span className="hint">{msg}</span>}
      </div>}
    </details>
  );
}
