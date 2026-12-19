import { useMemo, useState } from "react";
import { addCalculo } from "../caso/rascunho";
import { alertas, ANALITOS, Def, lerTexto, Ponto, resumoLT, serie } from "../../analise/linhaTemporal";
import { Icone } from "../../lib/Icone";

const K = "scc.linhatemporal.v1";
const EXEMPLO = "01/03 08:00 Cr 1.0 K 4.8 Hb 11.2 Na 128\n02/03 08:00 Cr 1.5 K 5.6 Hb 10.9 Na 131\n02/03 20:00 K 6.2 trop 12\n02/03 22:00 trop 38\n03/03 08:00 Cr 2.2 K 5.4 Hb 8.8 Na 141 lactato 2.6";
const ANO2000 = Date.UTC(2000, 0, 1);
const fmt = (t: number) => (t < Date.UTC(2001, 0, 1) ? (() => { const d = Math.floor((t - ANO2000) / 86_400_000); const h = new Date(t).getUTCHours(), m = new Date(t).getUTCMinutes(); return `D${d}${h || m ? ` ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` : ""}`; })()
  : new Date(t).toLocaleString("pt-PT", { timeZone: "UTC", day: "2-digit", month: "2-digit", ...(new Date(t).getUTCHours() || new Date(t).getUTCMinutes() ? { hour: "2-digit", minute: "2-digit" } : {}) }));

/** Pequeno gráfico de uma série (um analito): linha 2px, faixa de referência a cinzento, pontos fora da faixa assinalados. */
function Grafico({ d, pts, t0, t1, alerta }: { d: Def; pts: Ponto[]; t0: number; t1: number; alerta: Set<number> }) {
  const W = 320, H = 120, L = 40, R = 46, T = 12, B = 22;
  const vs = pts.map((p) => p.v); let lo = Math.min(...vs, d.ref[0]), hi = Math.max(...vs, d.ref[1]); const pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
  const x = (t: number) => L + (t1 === t0 ? (W - L - R) / 2 : ((t - t0) / (t1 - t0)) * (W - L - R)); const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ult = pts[pts.length - 1]; const fora = (v: number) => v < d.ref[0] || v > d.ref[1];
  return (
    <figure className="lt-g">
      <figcaption><strong>{d.nome}</strong> <span className="hint">{d.un} · ref. {d.ref[0]}–{d.ref[1]}</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${d.nome}: ${pts.map((p) => `${p.v} em ${fmt(p.t)}`).join(", ")}`}>
        <rect x={L} y={y(d.ref[1])} width={W - L - R} height={Math.max(0, y(d.ref[0]) - y(d.ref[1]))} className="lt-ref" />
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="lt-eixo" />
        <text x={L - 6} y={y(hi - pad) + 4} className="lt-tx" textAnchor="end">{+(hi - pad).toFixed(2)}</text>
        <text x={L - 6} y={y(lo + pad) + 4} className="lt-tx" textAnchor="end">{+(lo + pad).toFixed(2)}</text>
        <text x={L} y={H - 6} className="lt-tx">{fmt(t0)}</text>
        {t1 !== t0 && <text x={W - R} y={H - 6} className="lt-tx" textAnchor="end">{fmt(t1)}</text>}
        <polyline points={pts.map((p) => `${x(p.t)},${y(p.v)}`).join(" ")} className="lt-linha" />
        {pts.map((p, i) => (
          <g key={i} className="lt-pt">
            <circle cx={x(p.t)} cy={y(p.v)} r={12} className="lt-alvo"><title>{`${d.nome} ${p.v} ${d.un} — ${fmt(p.t)}${fora(p.v) ? " (fora da referência)" : ""}`}</title></circle>
            <circle cx={x(p.t)} cy={y(p.v)} r={4.5} className={`lt-marca ${fora(p.v) ? "fora" : ""} ${alerta.has(p.t) ? "alerta" : ""}`} />
          </g>
        ))}
        <text x={x(ult.t) + 8} y={y(ult.v) + 4} className="lt-val">{ult.v}</text>
      </svg>
    </figure>
  );
}

export default function LinhaTemporal() {
  const [txt, setTxt] = useState(() => localStorage.getItem(K) ?? ""); const [msg, setMsg] = useState("");
  const pts = useMemo(() => lerTexto(txt), [txt]); const al = useMemo(() => alertas(pts), [pts]);
  const set = (v: string) => { setTxt(v); localStorage.setItem(K, v); setMsg(""); };
  const presentes = ANALITOS.filter((d) => serie(pts, d.id).length);
  const t0 = pts.length ? pts[0].t : 0, t1 = pts.length ? pts[pts.length - 1].t : 0;
  return (
    <div className="lt">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Linha temporal de análises</h3>
        <p className="hint">Uma linha por momento: data/hora no início (12/03 08:00, 2025-03-12, D2…) seguida dos valores (Cr 1.4 K 5.6 Hb 9.8 Na 132 trop 45 lactato 2.1…). Creatinina em µmol/L e Hb em g/L são convertidas. Use dados desidentificados. Tudo é calculado neste computador (sem IA).</p>
        <textarea className="search" rows={7} aria-label="Valores datados" style={{ width: "100%", boxSizing: "border-box", fontFamily: "ui-monospace, monospace" }} value={txt} placeholder={EXEMPLO} onChange={(e) => set(e.target.value)} />
        <div className="ev-barra">
          {!txt && <button className="btn" onClick={() => set(EXEMPLO)}>Ver exemplo</button>}
          {pts.length > 0 && <>
            <button className="btn" onClick={() => { addCalculo(resumoLT(pts, al, fmt)); setMsg("Adicionado ao caso ✓"); }}>Adicionar ao caso atual</button>
            <button className="btn" onClick={() => { navigator.clipboard?.writeText(resumoLT(pts, al, fmt)); setMsg("Copiado ✓"); }}>Copiar resumo</button>
            <button className="btn" onClick={() => set("")}>Limpar</button>
          </>}
          {msg && <span className="hint" role="status">{msg}</span>}
          {txt && !pts.length && <span className="hint">Nenhum valor reconhecido.</span>}
        </div>
      </div>
      {al.length > 0 && <div className="card lt-al" aria-live="polite">
        <h4 style={{ marginTop: 0 }}>Alertas ({al.length})</h4>
        {al.map((a, i) => <div key={i} className={`farm-alerta ${a.nivel}`}><span className={`badge ${a.nivel === "alto" ? "err" : "warn"}`}>{a.nivel === "alto" ? <><Icone n="alerta" /> alto</> : "moderado"}</span> <span className="hint">{fmt(a.t)}</span> {a.texto}</div>)}
        <p className="hint">Regras fixas (KDIGO 2012, limiares habituais). Não substituem o juízo clínico nem os protocolos locais.</p>
      </div>}
      {presentes.length > 0 && <div className="card">
        <p className="hint lt-leg"><span className="lt-k" /> dentro da referência · <span className="lt-k fora" /> fora da referência · <span className="lt-k alerta" /> com alerta · faixa cinzenta = intervalo de referência (adulto, indicativo). Passe o rato sobre um ponto para ver o valor.</p>
        <div className="lt-grid">{presentes.map((d) => <Grafico key={d.id} d={d} pts={serie(pts, d.id)} t0={t0} t1={t1} alerta={new Set(al.filter((a) => a.analito === d.id).map((a) => a.t))} />)}</div>
        <details><summary className="hint">Ver como tabela</summary>
          <div className="md-table"><table><thead><tr><th>Momento</th>{presentes.map((d) => <th key={d.id}>{d.nome}</th>)}</tr></thead>
            <tbody>{[...new Set(pts.map((p) => p.t))].map((t) => <tr key={t}><td>{fmt(t)}</td>{presentes.map((d) => <td key={d.id}>{pts.find((p) => p.t === t && p.analito === d.id)?.v ?? ""}</td>)}</tr>)}</tbody></table></div>
        </details>
      </div>}
    </div>
  );
}
