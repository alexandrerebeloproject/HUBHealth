import Auditoria from "./Auditoria";
import { listGeminiModels } from "../../llm/gemini";
import { TesteOllama, testarOllama } from "../../llm/testarOllama";
import { useEffect, useState } from "react";
import { Settings, loadSettings, saveSettings, fsSupported, pickLibrary, libraryStatus, regrantLibrary, countFiles } from "../../api/client";

export default function Definicoes() {
  const [s, setS] = useState<Settings>(loadSettings());
  const [models, setModels] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [gem, setGem] = useState<{ ok: boolean; texto: string } | "espera" | null>(null); const [oll, setOll] = useState<TesteOllama | "espera" | null>(null); // cada resultado aparece junto do seu botão
  const [lib, setLib] = useState<{ name: string; granted: boolean } | null>(null);
  const [nfiles, setNfiles] = useState<number | null>(null);

  const refreshLib = async () => {
    const st = await libraryStatus(); setLib(st);
    setNfiles(st?.granted ? await countFiles() : null);
  };
  useEffect(() => { refreshLib().catch(() => {}); }, []);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });
  const save = () => { saveSettings(s); setMsg("Definições guardadas neste browser."); };
  const text = (k: keyof Settings, label: string, type = "text") => (
    <label>{label}
      <input type={type} value={String(s[k])} onChange={(e) => set(k, e.target.value as never)} autoComplete="off" />
    </label>
  );

  return (
    <div className="card">
      <div className="form">
        <label>Fornecedor de IA
          <select value={s.provider} onChange={(e) => set("provider", e.target.value as Settings["provider"])}>
            <option value="auto">Automático</option>
            <option value="gemini">Google Gemini (nuvem)</option>
            <option value="ollama">Ollama (local)</option>
          </select>
        </label>
        {text("gemini_api_key", "Chave API Gemini (Google AI Studio) — fica só neste browser", "password")}
        <button className="btn" disabled={gem === "espera"} onClick={async () => {
          setGem("espera");
          try { const m = await listGeminiModels(s.gemini_api_key); setModels(m); setGem({ ok: true, texto: `${m.length} modelos disponíveis. Escolha um na lista abaixo e guarde.` }); }
          catch (e: any) { setGem({ ok: false, texto: e.message }); }
        }}>{gem === "espera" ? "A carregar…" : "Carregar modelos Gemini"}</button>
        {gem && gem !== "espera" && <div className={`def-res ${gem.ok ? "ok" : "erro"}`} role="status">{gem.texto}</div>}
        {models.length > 0
          ? <label>Modelo Gemini<select value={s.gemini_model} onChange={(e) => set("gemini_model", e.target.value)}>
              <option value="">— escolher —</option>{models.map((m) => <option key={m}>{m}</option>)}</select></label>
          : text("gemini_model", "Modelo Gemini (ou carregue a lista acima)")}
        {text("ollama_url", "URL do Ollama")}
        <button className="btn" disabled={oll === "espera"} onClick={async () => { setOll("espera"); setOll(await testarOllama(s.ollama_url, { texto: s.ollama_model, visao: s.ollama_vision_model, embeddings: s.ollama_embed_model })); }}>{oll === "espera" ? "A testar…" : "Testar Ollama"}</button>
        {oll && <div className={`def-res ${oll === "espera" ? "" : oll.estado}`} role="status">{oll === "espera" ? "A ligar ao Ollama. Se o Chrome pedir acesso à rede local, escolha Permitir." : <>{oll.texto}{oll.comandos?.map((c) => <code key={c}>{c}</code>)}</>}</div>}
        {text("ollama_model", "Modelo Ollama (texto)")}
        {text("ollama_vision_model", "Modelo Ollama (visão)")}
        {text("ollama_embed_model", "Modelo de embeddings")}

        <div className="nav-sep" />
        <strong>Pasta de artigos (só leitura)</strong>
        {!fsSupported() && <span className="badge err">Este browser não suporta acesso a pastas. Use o Chrome ou o Edge.</span>}
        {lib && <span className={`badge ${lib.granted ? "ok" : "warn"}`}>
          {lib.name} {lib.granted ? `— ${nfiles ?? "…"} documentos (pdf/docx/txt/md)` : "— permissão por renovar"}</span>}
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" disabled={!fsSupported()} onClick={async () => { try { await pickLibrary(); await refreshLib(); } catch { /* cancelado */ } }}>
            Escolher pasta…</button>
          {lib && !lib.granted && <button className="btn" onClick={async () => { await regrantLibrary(); await refreshLib(); }}>Renovar permissão</button>}
        </div>
        <span className="hint">A app nunca altera nem apaga ficheiros. Escolha, por exemplo, «Biblioteca Clínica».</span>

        <div className="nav-sep" />
        <button className="btn" onClick={save}>Guardar</button>
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
      <Auditoria />
    </div>
  );
}
