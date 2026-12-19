import { useEffect, useState } from "react";
import { CALCS, calcById } from "../../calc/calculators";
import { CARDIO_CALCS } from "../../calc/cardio";
import { DIALISE_CALCS } from "../../calc/dialise";
import { GASO_CALCS } from "../../calc/gasometria";
import { ESTAT_CALCS } from "../../calc/estatistica";
import { alternarFavorito, favoritos, historico, limparHistorico, registar } from "../../calc/historico";
import { usePedido } from "../../lib/pedido";
import { Field, Result } from "../../calc/types";
import { addCalculo } from "./rascunho";
import { Icone } from "../../lib/Icone";

export function CalcForm({ id, compact = false, onChat }: { id: string; compact?: boolean; onChat?: (t: string) => void }) {
  const c = calcById(id); const [v, setV] = useState<Record<string, any>>({}); const [r, setR] = useState<Result | null>(null); const [added, setAdded] = useState(false); const [cop, setCop] = useState(false);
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
      <button className="btn" onClick={() => { const x = c.calcula(v); setR(x); setCop(false); if (x.score !== null) registar({ id, nome: c.nome, resumo: `${c.nome}: ${x.score}${x.max ? `/${x.max}` : ""} — ${x.nivel}` }); }}>Calcular {c.nome}</button>
      {r?.erro && <span className="badge err" role="alert">{r.erro}</span>}
      {r && r.score !== null && (
        <div className="card" style={{ padding: 12 }}>
          <strong>{r.score}{r.max ? ` / ${r.max}` : ""} — {r.nivel}</strong>{" "}
          {r.alerta && <span className={`badge ${r.alerta === "alto" ? "err" : r.alerta === "moderado" ? "warn" : "ok"}`}>{r.alerta}</span>}
          <p style={{ margin: "6px 0" }}>{r.interpretacao}</p>
          {r.detalhe && <p className="hint">{r.detalhe.join(" · ")}</p>}
          <button className="btn" disabled={added} onClick={() => { addCalculo(resumo); setAdded(true); }}>{added ? "Adicionado ao caso ✓" : "Adicionar ao caso atual"}</button>
          <button className="btn" style={{ marginLeft: 8 }} onClick={() => navigator.clipboard?.writeText(resumo + (r.detalhe ? ` (${r.detalhe.join("; ")})` : "")).then(() => setCop(true)).catch(() => {})}>{cop ? "Copiado ✓" : "Copiar"}</button>
          {onChat && <button className="btn" style={{ marginLeft: 8 }} onClick={() => onChat(resumo + (r.detalhe ? ` (${r.detalhe.join("; ")})` : ""))}>Enviar para o chat</button>}
          <p className="hint">Cálculo determinístico em código (não gerado pela IA). Confirme sempre com o protocolo da instituição.</p>
        </div>
      )}
    </div>
  );
}

const GRUPOS = [{ nome: "Geral", l: CALCS }, { nome: "Cardiologia", l: CARDIO_CALCS }, { nome: "Diálise / Nefrologia", l: DIALISE_CALCS }, { nome: "Gasometria", l: GASO_CALCS }, { nome: "Estatística clínica (ler artigos)", l: ESTAT_CALCS }];
const useCalcLS = () => { const [, f] = useState(0); useEffect(() => { const h = () => f((x) => x + 1); window.addEventListener("scc-calc", h); return () => window.removeEventListener("scc-calc", h); }, []); };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Todas as calculadoras (geral, cardio, diálise), com favoritos, pesquisa e histórico dos últimos cálculos. */
export default function Calculadoras() {
  useCalcLS();
  const [id, setId] = useState(() => favoritos()[0] ?? CALCS[0].id); const [q, setQ] = useState("");
  usePedido("calc", (x) => setId(x));
  const fav = favoritos(); const hist = historico();
  const bate = (c: { nome: string; descricao: string }) => !q || norm(c.nome + " " + c.descricao).includes(norm(q));
  const chip = (c: { id: string; nome: string; descricao: string }) => (
    <span key={c.id} className={`calc-chip ${id === c.id ? "active" : ""}`}>
      <button className="calc-nome" onClick={() => setId(c.id)} title={c.descricao}>{c.nome}</button>
      <button className="calc-fav" aria-label={fav.includes(c.id) ? `Tirar ${c.nome} dos favoritos` : `Marcar ${c.nome} como favorita`} title={fav.includes(c.id) ? "Tirar dos favoritos" : "Marcar como favorita"} onClick={() => alternarFavorito(c.id)}><Icone n="estrela" cheio={fav.includes(c.id)} /></button>
    </span>
  );
  const favs = fav.map(calcById).filter((c) => c && bate(c));
  return (
    <div className="calc-pag">
      <div className="card calc-lista">
        <h3 style={{ marginTop: 0 }}>Calculadoras clínicas</h3>
        <input className="search" type="search" value={q} placeholder="Procurar (ex.: sépsis, QTc, Kt/V)…" aria-label="Procurar calculadora" onChange={(e) => setQ(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
        {favs.length > 0 && <><h4><Icone n="estrela" cheio /> Favoritas</h4><div className="calc-chips">{favs.map(chip)}</div></>}
        {GRUPOS.map((g) => { const l = g.l.filter(bate); return l.length ? <div key={g.nome}><h4>{g.nome}</h4><div className="calc-chips">{l.map(chip)}</div></div> : null; })}
      </div>
      <div className="card calc-form">
        <h3 style={{ marginTop: 0 }}>{calcById(id).nome}</h3>
        <p className="hint">{calcById(id).descricao}</p>
        <CalcForm key={id} id={id} />
      </div>
      <div className="card calc-hist">
        <h3 style={{ marginTop: 0 }}>Últimos cálculos</h3>
        {!hist.length && <p className="hint">Ainda sem cálculos. Os resultados ficam aqui (só neste computador).</p>}
        <ul>{hist.map((h, i) => <li key={i}><button className="calc-nome" onClick={() => setId(h.id)}>{h.resumo}</button><span className="hint">{new Date(h.t).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></li>)}</ul>
        {hist.length > 0 && <button className="ci-btn" onClick={() => { if (window.confirm("Limpar o histórico de cálculos?")) limparHistorico(); }}>Limpar histórico</button>}
      </div>
    </div>
  );
}
