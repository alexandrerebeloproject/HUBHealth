import { useEffect, useState } from "react";
import { CalcForm } from "./Calculadora";
import { addCalculo } from "./rascunho";

type Est = "" | "sim" | "nao" | "na";
const ITENS: { id: string; txt: string; calc?: string; critico?: boolean }[] = [
  { id: "ident", txt: "Identificação do doente confirmada com 2 identificadores (pulseira + verbal)", critico: true },
  { id: "alergias", txt: "Alergias verificadas e registadas (fármacos, látex, alimentos, contraste)", critico: true },
  { id: "recon", txt: "Reconciliação terapêutica efetuada (medicação habitual vs. prescrita)", critico: true },
  { id: "anticoag", txt: "Anticoagulantes / antiagregantes / insulina identificados e com plano" },
  { id: "news", txt: "Parâmetros vitais registados e NEWS2 calculado", calc: "news2", critico: true },
  { id: "queda", txt: "Risco de queda avaliado (Morse) e medidas aplicadas", calc: "morse" },
  { id: "ulcera", txt: "Risco de úlcera por pressão avaliado (Braden) e plano de reposicionamento", calc: "braden" },
  { id: "delirium", txt: "Rastreio de delirium (ex.: 4AT/CAM) e fatores de risco revistos" },
  { id: "dor", txt: "Dor avaliada (NRS) e plano analgésico", calc: "dor" },
  { id: "acessos", txt: "Acessos vasculares/dispositivos verificados (data, local, necessidade)" },
  { id: "isolamento", txt: "Necessidade de isolamento / precauções de contacto avaliada" },
  { id: "nutricao", txt: "Estado nutricional e risco de disfagia/aspiração avaliados" },
  { id: "comunicacao", txt: "Comunicação / passagem de turno (ISBAR) e continuidade de cuidados" },
];
const KEY = "scc.seguranca.v1";
const curto = (t: string) => t.split(" (")[0];

export default function Seguranca() {
  const [est, setEst] = useState<Record<string, Est>>(() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } });
  const [nota, setNota] = useState<Record<string, string>>({}); const [open, setOpen] = useState<string | null>(null); const [ok, setOk] = useState(false);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(est)), [est]);
  const pend = ITENS.filter((i) => est[i.id] === "nao"); const vazio = ITENS.filter((i) => !est[i.id]);
  const alertas = ITENS.filter((i) => i.critico && est[i.id] !== "sim" && est[i.id] !== "na");
  const resumo = () => `Checklist de segurança do doente: ${ITENS.filter((i) => est[i.id] === "sim").length}/${ITENS.length} cumpridos. Por resolver: ${pend.map((i) => curto(i.txt) + (nota[i.id] ? ` (${nota[i.id]})` : "")).join("; ") || "nenhum"}.${vazio.length ? ` Não avaliados: ${vazio.length}.` : ""}`;

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Checklist de segurança do doente</h3>
      <p className="hint">Marque cada item. Os itens críticos por confirmar aparecem em destaque. As escalas (NEWS2, Morse, Braden, dor) calculam-se aqui mesmo.</p>
      {alertas.length > 0 && <div className="msg err" role="alert"><strong>Itens críticos por confirmar:</strong> {alertas.map((i) => curto(i.txt)).join(" · ")}</div>}
      {ITENS.map((i) => (
        <div key={i.id} className="hit" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
          <span style={{ flex: 1, minWidth: 260 }}>{i.critico && <span className="badge warn">crítico</span>} {i.txt}</span>
          {(["sim", "nao", "na"] as Est[]).map((e) => <label key={e} className="hint"><input type="radio" name={i.id} checked={est[i.id] === e} onChange={() => setEst({ ...est, [i.id]: e })} /> {e === "sim" ? "Sim" : e === "nao" ? "Não" : "N/A"}</label>)}
          {i.calc && <button className="src" onClick={() => setOpen(open === i.id ? null : i.id)}>{open === i.id ? "fechar" : "calcular"}</button>}
          {est[i.id] === "nao" && <input className="search" style={{ flexBasis: "100%" }} placeholder="Motivo / ação planeada" value={nota[i.id] ?? ""} onChange={(e) => setNota({ ...nota, [i.id]: e.target.value })} />}
          {open === i.id && i.calc && <div style={{ flexBasis: "100%" }}><CalcForm id={i.calc} compact /></div>}
        </div>
      ))}
      <p className="hint">{ITENS.filter((i) => est[i.id] === "sim").length}/{ITENS.length} cumpridos · {pend.length} por resolver · {vazio.length} por avaliar</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={() => { addCalculo(resumo()); setOk(true); }}>{ok ? "Adicionado ao caso ✓" : "Adicionar resumo ao caso atual"}</button>
        <button className="btn" onClick={() => { setEst({}); setNota({}); setOk(false); }}>Limpar</button>
      </div>
    </div>
  );
}
