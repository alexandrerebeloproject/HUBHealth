import { useRef, useState } from "react";
import { callLLM } from "../../brain/llm";
import { parseJsonLoose } from "../../brain/schema";
import { detectIdentifiers, redact } from "../../caso/deidentify";
import { loadSettings } from "../../lib/store";
import { addCalculo } from "../caso/rascunho";
import { BotaoDitado } from "../chat/Extras";
import { Formato, notaDeJson, notaMd, notaVazia, promptNota, SECOES } from "../../analise/notas";
import { Icone } from "../../lib/Icone";

export default function Notas() {
  const [f, setF] = useState<Formato>(() => (localStorage.getItem("scc.notas.formato") as Formato) || "SBAR");
  const [livre, setLivre] = useState(""); const [n, setN] = useState<Record<string, string>>(() => notaVazia(f));
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const ac = useRef<AbortController | null>(null);
  const mudar = (x: Formato) => { setF(x); localStorage.setItem("scc.notas.formato", x); setN(notaVazia(x)); setMsg(""); };
  const ids = detectIdentifiers(livre);
  const organizar = async () => {
    setBusy(true); setMsg(""); ac.current = new AbortController();
    try {
      const r = await callLLM(loadSettings(), promptNota(f), [{ role: "user", content: redact(livre) }], { json: true, signal: ac.current.signal });
      const o = parseJsonLoose(r.text); if (!o) throw new Error("A IA não devolveu a nota no formato esperado. Tente de novo.");
      setN(notaDeJson(f, o)); setMsg("Organizado pela IA: reveja e corrija antes de usar.");
    } catch (e: any) { setMsg(e?.message ?? "Erro"); } finally { setBusy(false); }
  };
  const md = notaMd(f, n);
  return (
    <div className="card notas">
      <h3 style={{ marginTop: 0 }}>Notas estruturadas</h3>
      <div className="tabs" role="tablist" style={{ padding: 0 }}>{(Object.keys(SECOES) as Formato[]).map((x) => <button key={x} role="tab" aria-selected={f === x} className={`tab ${f === x ? "active" : ""}`} onClick={() => mudar(x)}>{x}</button>)}</div>
      <p className="hint">Escreva as notas soltas (ou dite-as) e a IA organiza-as em {f}. Os identificadores detetados (nomes, n.º de processo, datas de nascimento, telefones) são substituídos antes do envio. Também pode preencher as secções à mão.</p>
      <textarea className="search" rows={5} aria-label="Notas soltas" style={{ width: "100%", boxSizing: "border-box" }} value={livre} placeholder="ex.: 72 anos, DRC 4, em HD 3x/sem. Hoje dispneia e K 6.4, ECG com T apiculadas. Fez gluconato de cálcio e insulina+glicose. Pedir HD urgente, repetir K em 1 h." onChange={(e) => setLivre(e.target.value)} />
      {ids.length > 0 && <p className="badge warn">Possíveis identificadores ({ids.map((i) => i.tipo).join(", ")}) — vão ser substituídos antes do envio.</p>}
      <div className="ev-barra">
        <BotaoDitado set={(f) => setLivre(f)} disabled={busy} />
        <button className="btn primary" disabled={busy || !livre.trim()} onClick={organizar}>{busy ? "A organizar…" : <><Icone n="magia" /> Organizar em {f}</>}</button>
        {busy && <button className="btn" onClick={() => ac.current?.abort()}>Parar</button>}
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
      <div className="notas-sec">{SECOES[f].map((s) => <label key={s.k}>{s.t} <span className="hint">({s.ajuda})</span><textarea className="search" rows={3} value={n[s.k] ?? ""} onChange={(e) => setN({ ...n, [s.k]: e.target.value })} /></label>)}</div>
      <div className="ev-barra">
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(md.replace(/\*\*/g, "")); setMsg("Copiado ✓"); }}>Copiar</button>
        <button className="btn" onClick={() => { addCalculo(md.replace(/\*\*/g, "")); setMsg("Adicionado ao caso ✓"); }}>Adicionar ao caso atual</button>
        <button className="btn" onClick={() => setN(notaVazia(f))}>Limpar secções</button>
      </div>
    </div>
  );
}
