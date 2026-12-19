import { useEffect, useState } from "react";
import { ecgLeitura } from "../../calc/cardio";
import { Result } from "../../calc/types";
import { addCalculo } from "./rascunho";
import { ECG_VAZIO, EcgCampos, EcgExtraido } from "./ecgExtract";
import { Icone } from "../../lib/Icone";

const emit = (name: string, detail?: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }));
type Estado = "idle" | "a-extrair" | "erro";
export const ROT: Record<keyof EcgCampos, string> = { fc: "FC (bpm)", regular: "Ritmo", ondaP: "Onda P", pr: "PR (ms)", qrs: "QRS (ms)", qt: "QT (ms)", eixo: "Eixo", st: "Segmento ST" };
export const OPC: Partial<Record<keyof EcgCampos, [string, string][]>> = {
  regular: [["regular", "Regular"], ["irregular", "Irregular"]], ondaP: [["presente", "Presente antes de cada QRS"], ["ausente", "Ausente / não identificável"]],
  eixo: [["normal", "Normal"], ["esquerdo", "Desvio esquerdo"], ["direito", "Desvio direito"], ["extremo", "Extremo (noroeste)"]], st: [["normal", "Sem desvio"], ["supra", "Supradesnivelamento"], ["infra", "Infradesnivelamento / T invertida"]],
};

/** Leitura de ECG assistida: a IA propõe valores a partir do anexo, o utilizador edita e confirma, e só depois se calcula (regras fixas). */
export default function EcgEditavel() {
  const [c, setC] = useState<EcgCampos>(ECG_VAZIO); const [estado, setEstado] = useState<Estado>("idle"); const [msg, setMsg] = useState("");
  const [ex, setEx] = useState<EcgExtraido | null>(null); const [ok, setOk] = useState(false); const [r, setR] = useState<Result | null>(null); const [added, setAdded] = useState(false);
  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent<{ ok: boolean; ex?: EcgExtraido; erro?: string }>).detail;
      if (d.ok && d.ex) { setEx(d.ex); setC(d.ex.campos); setEstado("idle"); setMsg(""); setOk(false); setR(null); } else { setEstado("erro"); setMsg(d.erro ?? "Não foi possível extrair."); }
    };
    window.addEventListener("scc-extraido", h); return () => window.removeEventListener("scc-extraido", h);
  }, []);
  const set = (k: keyof EcgCampos, v: string) => { setC({ ...c, [k]: v }); setOk(false); setR(null); setAdded(false); };
  const ilegivel = (k: keyof EcgCampos) => ex?.ilegiveis.some((x) => x.toLowerCase().startsWith(k === "pr" || k === "qrs" || k === "qt" ? k : k.toLowerCase()));
  const resumo = r && r.score !== null ? `Leitura de ECG (confirmada pelo utilizador): FC ${c.fc} bpm, ${r.nivel}${r.detalhe?.length ? ` — ${r.detalhe.join(" ")}` : ""}` : "";
  return (
    <div className="form" style={{ maxWidth: "none", marginBottom: 12 }}>
      <strong>Leitura de ECG assistida (campos editáveis)</strong>
      <p className="hint">1) Anexe o ECG no chat. 2) A IA propõe os valores. 3) Corrija o que estiver errado e confirme. 4) Só então a app calcula as sinalizações (regras fixas, sem IA). Pode também preencher tudo à mão.</p>
      <div>
        <button className="btn" disabled={estado === "a-extrair"} onClick={() => { setEstado("a-extrair"); setMsg(""); emit("scc-extrair"); }}>{estado === "a-extrair" ? "A ler o ECG…" : "Extrair medidas do ECG anexado"}</button>
        {estado === "erro" && <span className="badge err" role="alert" style={{ marginLeft: 8 }}>{msg}</span>}
      </div>
      {ex && ex.observacoes.length > 0 && <div className="card" style={{ padding: 10 }}><strong>Observações da IA (não confirmadas)</strong><ul style={{ margin: "6px 0" }}>{ex.observacoes.map((o, i) => <li key={i}>{o}</li>)}</ul>
        {ex.ilegiveis.length > 0 && <p className="hint">Não conseguiu medir com segurança: {ex.ilegiveis.join(", ")}. Meça no traçado.</p>}</div>}
      {(Object.keys(ROT) as (keyof EcgCampos)[]).map((k) => OPC[k]
        ? <label key={k}>{ROT[k]}<select value={c[k]} onChange={(e) => set(k, e.target.value)}>{OPC[k]!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        : <label key={k}>{ROT[k]}{ex && !c[k] ? " — por preencher" : ""}{ilegivel(k) ? <> <Icone n="alerta" /></> : ""}<input type="number" value={c[k]} onChange={(e) => set(k, e.target.value)} /></label>)}
      <label className="hint"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> Confirmo que revi o traçado e que estes valores estão corretos</label>
      <button className="btn" disabled={!ok} onClick={() => setR(ecgLeitura({ fc: c.fc, regular: c.regular, ondaP: c.ondaP, pr: c.pr, qrs: c.qrs, qt: c.qt, eixo: c.eixo, st: c.st }))}>Calcular sinalizações</button>
      {r?.erro && <span className="badge err" role="alert">{r.erro}</span>}
      {r && r.score !== null && (
        <div className="card" style={{ padding: 12 }}>
          <strong>{r.nivel}</strong> {r.alerta && <span className={`badge ${r.alerta === "alto" ? "err" : r.alerta === "moderado" ? "warn" : "ok"}`}>{r.alerta}</span>}
          <ul style={{ margin: "6px 0" }}>{r.detalhe?.map((d, i) => <li key={i}>{d}</li>)}</ul>
          <button className="btn" disabled={added} onClick={() => { addCalculo(resumo); setAdded(true); }}>{added ? "Adicionado ao caso ✓" : "Adicionar ao caso atual"}</button>
          <button className="btn" style={{ marginLeft: 8 }} onClick={() => emit("scc-insert", resumo)}>Enviar para o chat</button>
          <p className="hint">Sinalizações por regras fixas a partir dos valores que confirmou. Não substitui a avaliação do traçado.</p>
        </div>
      )}
    </div>
  );
}
