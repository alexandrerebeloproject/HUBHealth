import { useState } from "react";
import { CALCS, calcById } from "../../calc/calculators";
import { Field, Result } from "../../calc/types";
import { addCalculo } from "./rascunho";

export function CalcForm({ id, compact = false, onChat }: { id: string; compact?: boolean; onChat?: (t: string) => void }) {
  const c = calcById(id); const [v, setV] = useState<Record<string, any>>({}); const [r, setR] = useState<Result | null>(null); const [added, setAdded] = useState(false);
  const set = (k: string, x: any) => { setV({ ...v, [k]: x }); setR(null); setAdded(false); };
  const input = (f: Field) => f.type === "bool"
    ? <label key={f.id} className="hint"><input type="checkbox" checked={!!v[f.id]} onChange={(e) => set(f.id, e.target.checked)} /> {f.label}</label>
    : f.type === "select"
      ? <label key={f.id}>{f.label}<select value={v[f.id] ?? ""} onChange={(e) => set(f.id, e.target.value)}><option value="">—</option>{f.options!.map((o) => <option key={String(o.v)} value={o.v}>{o.label}{typeof o.v === "number" ? ` (${o.v})` : ""}</option>)}</select></label>
      : <label key={f.id}>{f.label}{f.unit ? ` (${f.unit})` : ""}<input type="number" step={f.step ?? "any"} value={v[f.id] ?? ""} onChange={(e) => set(f.id, e.target.value)} /></label>;
  const resumo = r && r.score !== null ? `${c.nome}: ${r.score}${r.max ? `/${r.max}` : ""} — ${r.nivel}` : "";
  return (
    <div className="form" style={{ maxWidth: compact ? "none" : 640 }}>
      {c.campos.map(input)}
      <button className="btn" onClick={() => setR(c.calcula(v))}>Calcular {c.nome}</button>
      {r?.erro && <span className="badge err" role="alert">{r.erro}</span>}
      {r && r.score !== null && (
        <div className="card" style={{ padding: 12 }}>
          <strong>{r.score}{r.max ? ` / ${r.max}` : ""} — {r.nivel}</strong>{" "}
          {r.alerta && <span className={`badge ${r.alerta === "alto" ? "err" : r.alerta === "moderado" ? "warn" : "ok"}`}>{r.alerta}</span>}
          <p style={{ margin: "6px 0" }}>{r.interpretacao}</p>
          {r.detalhe && <p className="hint">{r.detalhe.join(" · ")}</p>}
          <button className="btn" disabled={added} onClick={() => { addCalculo(resumo); setAdded(true); }}>{added ? "Adicionado ao caso ✓" : "Adicionar ao caso atual"}</button>
          {onChat && <button className="btn" style={{ marginLeft: 8 }} onClick={() => onChat(resumo + (r.detalhe ? ` (${r.detalhe.join("; ")})` : ""))}>Enviar para o chat</button>}
          <p className="hint">Cálculo determinístico em código (não gerado pela IA). Confirme sempre com o protocolo da instituição.</p>
        </div>
      )}
    </div>
  );
}

export default function Calculadoras() {
  const [id, setId] = useState(CALCS[0].id);
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Calculadoras clínicas</h3>
      <div className="tabs" style={{ padding: 0, marginBottom: 12 }}>{CALCS.map((c) => <button key={c.id} className={`tab ${id === c.id ? "active" : ""}`} onClick={() => setId(c.id)} title={c.descricao}>{c.nome}</button>)}</div>
      <p className="hint">{calcById(id).descricao}</p>
      <CalcForm key={id} id={id} />
    </div>
  );
}
