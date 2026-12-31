import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Estado, FASES, curva, estado, inicios } from "../../coracao/ciclo";

export interface CicloRef { por(t: number, e: Estado): void }
const W = 320, ESQ = 34, DIR = 40, L = W - ESQ - DIR;
const COR = { ve: "#d95926", ao: "#3987e5", ae: "#199e70" };
const PAINEIS = [{ id: "ecg", nome: "ECG", y: 14, h: 34, min: -0.35, max: 1.15, marcas: [] as number[] }, { id: "p", nome: "Pressão (mmHg)", y: 66, h: 74, min: 0, max: 130, marcas: [0, 60, 120] }, { id: "vol", nome: "Volume do VE (ml)", y: 158, h: 40, min: 40, max: 130, marcas: [50, 120] }];
const H = 214;

/** Ciclo cardíaco: ECG, pressões e volume em painéis alinhados no tempo (diagrama de Wiggers simplificado). */
const CicloGrafico = forwardRef<CicloRef, { bpm: number; pausa: boolean; onIr: (t: number) => void }>(function CicloGrafico({ bpm, onIr }, ref) {
  const pts = useMemo(() => curva(bpm), [bpm]); const ini = useMemo(() => inicios(bpm), [bpm]); const cur = useRef<SVGLineElement>(null), val = useRef<HTMLDivElement>(null), ult = useRef(0); const [fase, setFase] = useState(0); const [tabela, setTabela] = useState(false);
  const pinta = (t: number, e: Estado) => { ult.current = t; const x = ESQ + t * L; cur.current?.setAttribute("x1", String(x)); cur.current?.setAttribute("x2", String(x)); if (val.current) val.current.innerHTML = [["VE", e.pVE, COR.ve], ["Aorta", e.pAo, COR.ao], ["AE", e.pAE, COR.ae]].map(([n, v, c]) => `<span><i style="background:${c}"></i>${n} <b>${Math.round(v as number)}</b></span>`).join("") + `<span>Volume <b>${Math.round(e.vol)}</b> ml</span>`; setFase((f) => (f === e.i ? f : e.i)); };
  useImperativeHandle(ref, () => ({ por: pinta })); useEffect(() => { pinta(ult.current, estado(ult.current, bpm)); }, [bpm]);
  const cam = (p: (typeof PAINEIS)[number], f: (e: Estado) => number) => pts.map((e, i) => `${i ? "L" : "M"}${(ESQ + (i / (pts.length - 1)) * L).toFixed(1)} ${(p.y + p.h - ((f(e) - p.min) / (p.max - p.min)) * p.h).toFixed(1)}`).join("");
  const f = FASES[fase]; const ir = (d: number) => onIr(Math.min(0.999, ini[(fase + d + 7) % 7] + 0.004)); const [e, p, v] = PAINEIS;
  const clicar = (ev: React.PointerEvent<SVGSVGElement>) => { if (ev.type === "pointermove" && !ev.buttons) return; const b = ev.currentTarget.getBoundingClientRect(); onIr(Math.min(0.999, Math.max(0, (((ev.clientX - b.left) / b.width) * W - ESQ) / L))); };
  return (
    <div className="c3d-ciclo">
      <div className="c3d-fase"><button type="button" className="c3d-ib" aria-label="Fase anterior" onClick={() => ir(-1)}>‹</button><b>{f.nome}</b><button type="button" className="c3d-ib" aria-label="Fase seguinte" onClick={() => ir(1)}>›</button></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ECG, pressões e volume ao longo do ciclo. Arraste para percorrer." onPointerDown={clicar} onPointerMove={clicar}>
        <rect x={ESQ + ini[1] * L} y={6} width={(ini[4] - ini[1]) * L} height={H - 22} className="sist" />
        <text x={ESQ + ((ini[1] + ini[4]) / 2) * L} y={H - 4} textAnchor="middle">Sístole</text><text x={ESQ + ((ini[4] + 1) / 2) * L} y={H - 4} textAnchor="middle">Diástole</text>
        {PAINEIS.map((k) => <g key={k.id}><text x={ESQ} y={k.y - 4} className="tit">{k.nome}</text>{k.marcas.map((m) => { const y = k.y + k.h - ((m - k.min) / (k.max - k.min)) * k.h; return <g key={m}><line x1={ESQ} x2={ESQ + L} y1={y} y2={y} className="gr" /><text x={ESQ - 5} y={y + 3} textAnchor="end">{m}</text></g>; })}</g>)}
        <path d={cam(e, (x) => x.ecg)} stroke="#cfe3ff" /><path d={cam(p, (x) => x.pAo)} stroke={COR.ao} /><path d={cam(p, (x) => x.pAE)} stroke={COR.ae} /><path d={cam(p, (x) => x.pVE)} stroke={COR.ve} /><path d={cam(v, (x) => x.vol)} stroke="#cfe3ff" />
        <text x={ESQ + L + 5} y={p.y + p.h - (pts[pts.length - 1].pAo / 130) * p.h + 3} className="rot">Aorta</text><text x={ESQ + L + 5} y={p.y + p.h - 14} className="rot">AE</text><text x={ESQ + L + 5} y={p.y + p.h + 1} className="rot">VE</text>
       
        <line ref={cur} y1={6} y2={H - 16} x1={ESQ} x2={ESQ} className="cur" />
      </svg>
      <div className="c3d-vals" ref={val} aria-hidden="true" />
      <p>{f.texto}</p>
      <button type="button" className="c3d-tab" aria-expanded={tabela} onClick={() => setTabela((x) => !x)}>{tabela ? "Esconder tabela" : "Ver em tabela"}</button>
      {tabela && <table><thead><tr><th>Fase</th><th>VE</th><th>Aorta</th><th>AE</th><th>Volume</th></tr></thead><tbody>{FASES.map((x, i) => { const a = estado(Math.min(0.999, ini[i] + 0.0005), bpm); return <tr key={x.id}><td>{x.curto}</td><td>{Math.round(a.pVE)}</td><td>{Math.round(a.pAo)}</td><td>{Math.round(a.pAE)}</td><td>{Math.round(a.vol)}</td></tr>; })}</tbody></table>}
      <p className="hint">{tabela && "Tabela: valores no início de cada fase. "}Curvas aproximadas de um adulto em repouso, para ensino.</p>
    </div>
  );
});
export default CicloGrafico;
