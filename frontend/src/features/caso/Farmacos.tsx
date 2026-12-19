import { useMemo, useState } from "react";
import { reconhecer, relatorio, verificar } from "../../farmacos/regras";
import { addCalculo } from "./rascunho";

const num = (s: string) => { const n = Number(s.replace(",", ".")); return s.trim() && isFinite(n) ? n : undefined; };

export default function Farmacos() {
  const [txt, setTxt] = useState(() => localStorage.getItem("scc.farmacos.lista") ?? "");
  const [tfg, setTfg] = useState(""); const [k, setK] = useState(""); const [qtc, setQtc] = useState(""); const [msg, setMsg] = useState("");
  const { encontrados, desconhecidos } = useMemo(() => reconhecer(txt), [txt]);
  const ctx = { tfg: num(tfg), k: num(k), qtc: num(qtc) };
  const alertas = useMemo(() => verificar(encontrados, ctx), [encontrados, ctx.tfg, ctx.k, ctx.qtc]);
  const set = (v: string) => { setTxt(v); localStorage.setItem("scc.farmacos.lista", v); setMsg(""); };
  return (
    <div className="card farm">
      <h3 style={{ marginTop: 0 }}>Verificador de fármacos</h3>
      <div className="msg err" style={{ maxWidth: "none" }}><strong>Lista local curada e não exaustiva.</strong> Lembra riscos frequentes (QT, hipercaliémia, hemorragia, serotonina, bradicardia, sedação, CYP3A4, ajuste renal). A ausência de alertas não exclui interações: confirmar no RCM / Infomed e com o farmacêutico.</div>
      <label className="hint" htmlFor="farm-lista">Fármacos (um por linha ou separados por vírgulas; doses são ignoradas)</label>
      <textarea id="farm-lista" className="search" rows={5} style={{ width: "100%", boxSizing: "border-box" }} value={txt} placeholder={"ex.: ramipril 5 mg\nespironolactona 25 mg\nibuprofeno"} onChange={(e) => set(e.target.value)} />
      <div className="farm-ctx">
        <label>TFG (ml/min/1,73m²) <input className="search" inputMode="decimal" value={tfg} onChange={(e) => setTfg(e.target.value)} /></label>
        <label>K⁺ (mmol/L) <input className="search" inputMode="decimal" value={k} onChange={(e) => setK(e.target.value)} /></label>
        <label>QTc (ms) <input className="search" inputMode="decimal" value={qtc} onChange={(e) => setQtc(e.target.value)} /></label>
      </div>
      {encontrados.length > 0 && <p className="hint">Reconhecidos: {encontrados.map((f) => f.nome).join(" · ")}</p>}
      {desconhecidos.length > 0 && <p className="hint">Não reconhecidos (sem regras locais): {desconhecidos.join(", ")}</p>}
      <div aria-live="polite">
        {encontrados.length > 0 && !alertas.length && <p className="badge ok">Sem alertas nas regras locais</p>}
        {alertas.map((a, i) => (
          <div key={i} className={`farm-alerta ${a.nivel}`}>
            <span className={`badge ${a.nivel === "alto" ? "err" : "warn"}`}>{a.nivel === "alto" ? "alto" : "moderado"}</span> <strong>{a.titulo}</strong>
            <p>{a.texto}</p><p className="hint">{a.farmacos.join(" · ")}</p>
          </div>
        ))}
      </div>
      {encontrados.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={() => { addCalculo(relatorio(encontrados, alertas, ctx)); setMsg("Adicionado ao caso ✓"); }}>Adicionar ao caso atual</button>
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(relatorio(encontrados, alertas, ctx)); setMsg("Copiado ✓"); }}>Copiar</button>
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>}
    </div>
  );
}
