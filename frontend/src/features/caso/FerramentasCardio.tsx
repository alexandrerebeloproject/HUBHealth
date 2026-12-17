import { useState } from "react";
import { calcById } from "../../calc/calculators";
import { CARDIO_TOOLS } from "../../calc/cardio";
import { CalcForm } from "./Calculadora";

/** Painel recolhível de calculadoras por subaba de Cardiologia; "Enviar para o chat" insere o resultado na caixa de texto. */
export default function FerramentasCardio({ sub }: { sub: number }) {
  const ids = CARDIO_TOOLS[sub] ?? []; const [id, setId] = useState(ids[0]);
  const cur = ids.includes(id) ? id : ids[0];
  return (
    <details className="card" style={{ marginBottom: 12 }}>
      <summary><strong>Calculadoras e ferramentas</strong> <span className="hint">({ids.map((i) => calcById(i).nome).join(" · ")})</span></summary>
      <div className="tabs" style={{ padding: 0, margin: "10px 0" }}>{ids.map((i) => <button key={i} className={`tab ${cur === i ? "active" : ""}`} onClick={() => setId(i)} title={calcById(i).descricao}>{calcById(i).nome}</button>)}</div>
      <p className="hint">{calcById(cur).descricao}</p>
      <CalcForm key={`${sub}-${cur}`} id={cur} compact onChat={(t) => window.dispatchEvent(new CustomEvent("scc-insert", { detail: t }))} />
    </details>
  );
}
