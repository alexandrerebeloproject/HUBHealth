import { useState } from "react";
import { calcById } from "../../calc/calculators";
import { CARDIO_TOOLS } from "../../calc/cardio";
import { ACCEPT } from "../../lib/files";
import EcgEditavel from "./EcgEditavel";
import { CalcForm } from "./Calculadora";
import { promptFicheiro, TIPOS_FICHEIRO, TipoFicheiro } from "./ficheiroCardio";

const emit = (name: string, detail: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }));

function AnalisarFicheiro() {
  const [tipo, setTipo] = useState<TipoFicheiro>(TIPOS_FICHEIRO[0]); const [pergunta, setPergunta] = useState("");
  return (
    <div className="form" style={{ maxWidth: "none", marginBottom: 12 }}>
      <strong>Analisar ficheiro (ECG ou relatório cardíaco)</strong>
      <p className="hint">Escolha o ficheiro (imagem ou PDF desidentificado), ou cole um print com <strong>Ctrl+V</strong> / arraste para a página. Aparece como anexo no chat abaixo; depois carregue em «Analisar». A leitura é assistida: tem de a confirmar.</p>
      <label>Tipo de ficheiro<select value={tipo} onChange={(e) => setTipo(e.target.value as TipoFicheiro)}>{TIPOS_FICHEIRO.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label className="btn" style={{ cursor: "pointer", display: "inline-block" }}>📎 Escolher ficheiro(s)
        <input type="file" hidden multiple accept={ACCEPT} onChange={(e) => { emit("scc-attach", Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </label>
      <label>Pergunta específica (opcional)<input type="text" value={pergunta} placeholder="Ex.: Há critérios de TV? Qual a gravidade da estenose?" onChange={(e) => setPergunta(e.target.value)} /></label>
      <button className="btn" onClick={() => emit("scc-analisar", promptFicheiro(tipo, pergunta))}>Analisar anexos</button>
    </div>
  );
}

/** Painel de ferramentas por subaba de Cardiologia: análise de ficheiros + calculadoras. "Enviar para o chat" insere o resultado na caixa de texto. */
export default function FerramentasCardio({ sub }: { sub: number }) {
  const ids = CARDIO_TOOLS[sub] ?? []; const [id, setId] = useState(ids[0]);
  const cur = ids.includes(id) ? id : ids[0];
  return (
    <div className="card" style={{ marginBottom: 12 }} aria-label="Calculadoras e ferramentas">
      <h3 style={{ marginTop: 0 }}>Calculadoras e ferramentas</h3>
      <AnalisarFicheiro />
      {(sub === 0 || sub === 3) && <EcgEditavel />}
      <details open>
        <summary><strong>Calculadoras</strong></summary>
        <div className="tabs" style={{ padding: 0, margin: "10px 0" }}>{ids.map((i) => <button key={i} className={`tab ${cur === i ? "active" : ""}`} onClick={() => setId(i)} title={calcById(i).descricao}>{calcById(i).nome}</button>)}</div>
        <p className="hint">{calcById(cur).descricao}</p>
        <CalcForm key={`${sub}-${cur}`} id={cur} compact onChat={(t) => emit("scc-insert", t)} />
      </details>
    </div>
  );
}
