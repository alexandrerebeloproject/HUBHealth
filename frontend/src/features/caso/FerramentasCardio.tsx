import { useState } from "react";
import { calcById } from "../../calc/calculators";
import { CARDIO_TOOLS } from "../../calc/cardio";
import { DIALISE_TOOLS } from "../../calc/dialise";
import { ACCEPT } from "../../lib/files";
import EcgEditavel from "./EcgEditavel";
import CompararEcg from "./CompararEcg";
import { CalcForm } from "./Calculadora";
import { promptFicheiro, TIPOS_DIALISE, TIPOS_FICHEIRO, TipoFicheiro } from "./ficheiroCardio";
import { Icone } from "../../lib/Icone";
import { pedirAbrir } from "../../lib/pedido";
import { irPara } from "../../layout/rota";

const emit = (name: string, detail: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }));

function AnalisarFicheiro({ tipos, titulo }: { tipos: readonly TipoFicheiro[]; titulo: string }) {
  const [tipo, setTipo] = useState<TipoFicheiro>(tipos[0]); const [pergunta, setPergunta] = useState("");
  return (
    <div className="form" style={{ maxWidth: "none", marginBottom: 12 }}>
      <strong>{titulo}</strong>
      <p className="hint">Escolha o ficheiro (imagem ou PDF desidentificado), ou cole um print com <strong>Ctrl+V</strong> / arraste para a página. Aparece como anexo no chat abaixo; depois carregue em «Analisar». A leitura é assistida: tem de a confirmar.</p>
      <label>Tipo de ficheiro<select value={tipo} onChange={(e) => setTipo(e.target.value as TipoFicheiro)}>{tipos.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label className="btn" style={{ cursor: "pointer", display: "inline-block" }}><Icone n="anexo" /> Escolher ficheiro(s)
        <input type="file" hidden multiple accept={ACCEPT} onChange={(e) => { emit("scc-attach", Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </label>
      <label>Pergunta específica (opcional)<input type="text" value={pergunta} placeholder="Ex.: Há critérios de TV? Qual a gravidade da estenose?" onChange={(e) => setPergunta(e.target.value)} /></label>
      <button className="btn" onClick={() => emit("scc-analisar", promptFicheiro(tipo, pergunta))}>Analisar anexos</button>
    </div>
  );
}

/** Atalhos para o Coração 3D, por subaba (procedimentos e fisiologia mais ligados a cada área). */
const EM_3D: [string, string][][] = [
  [["Condução elétrica", "fisio:eletrica"], ["Ablação de FA", "proc:abl_fa"], ["Ablação de flutter", "proc:abl_flutter"], ["Pacemaker e CDI", "proc:pacemaker"]],
  [["Estudo eletrofisiológico", "proc:eef"], ["Ablação de TRNAV", "proc:abl_trnav"], ["Ablação de flutter", "proc:abl_flutter"], ["Ablação de FA", "proc:abl_fa"]],
  [["Coronariografia", "proc:coronariografia"], ["ICP com stent", "proc:icp"], ["Swan-Ganz", "proc:cat_direito"], ["TAVI", "proc:tavi"], ["Trombectomia coronária", "proc:trombo_cor"]],
  [["Ciclo cardíaco", "fisio:ciclo"], ["Balão intra-aórtico", "proc:bia"], ["Swan-Ganz", "proc:cat_direito"], ["Trombectomia pulmonar", "proc:trombo_pulm"]],
];
function Ver3D({ sub }: { sub: number }) {
  return <div className="ver3d"><strong><Icone n="coracao" /> Ver no Coração 3D</strong>{(EM_3D[sub] ?? []).map(([n, id]) => <button key={id} type="button" className="badge" onClick={() => { irPara({ section: "biblioteca", sub: 0 }); setTimeout(() => pedirAbrir("coracao", id), 0); }}>{n}</button>)}</div>;
}

/** Painel de ferramentas por subaba de Cardiologia: análise de ficheiros + calculadoras. "Enviar para o chat" insere o resultado na caixa de texto. */
export default function FerramentasCardio({ sub, dialise = false }: { sub: number; dialise?: boolean }) {
  const ids = dialise ? DIALISE_TOOLS : CARDIO_TOOLS[sub] ?? []; const [id, setId] = useState(ids[0]);
  const cur = ids.includes(id) ? id : ids[0];
  return (
    <div className="card" style={{ marginBottom: 12 }} aria-label="Calculadoras e ferramentas">
      <h3 style={{ marginTop: 0 }}>Calculadoras e ferramentas</h3>
      {!dialise && <Ver3D sub={sub} />}
      <AnalisarFicheiro tipos={dialise ? TIPOS_DIALISE : TIPOS_FICHEIRO} titulo={dialise ? "Analisar ficheiro (folha de diálise, análises, relatório)" : "Analisar ficheiro (ECG ou relatório cardíaco)"} />
      {!dialise && (sub === 0 || sub === 3) && <EcgEditavel />}
      {!dialise && <CompararEcg />}
      <details open>
        <summary><strong>Calculadoras</strong></summary>
        <div className="tabs" style={{ padding: 0, margin: "10px 0" }}>{ids.map((i) => <button key={i} className={`tab ${cur === i ? "active" : ""}`} onClick={() => setId(i)} title={calcById(i).descricao}>{calcById(i).nome}</button>)}</div>
        <p className="hint">{calcById(cur).descricao}</p>
        <CalcForm key={`${dialise ? "d" : sub}-${cur}`} id={cur} compact onChat={(t) => emit("scc-insert", t)} />
      </details>
    </div>
  );
}
