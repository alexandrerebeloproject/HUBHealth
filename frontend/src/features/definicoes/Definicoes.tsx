import { useEffect, useState } from "react";
import { api, Settings } from "../../api/client";

export default function Definicoes() {
  const [s, setS] = useState<Settings | null>(null);
  const [msg, setMsg] = useState("");
  const [paths, setPaths] = useState<{ library_exists: boolean; data_exists: boolean } | null>(null);

  useEffect(() => {
    api.getSettings().then(setS).catch(() => setMsg("Não foi possível contactar o backend."));
    api.checkPaths().then(setPaths).catch(() => {});
  }, []);

  if (!s) return <div className="card">{msg || "A carregar…"}</div>;

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });
  const save = async () => {
    try { setS(await api.putSettings(s)); setPaths(await api.checkPaths()); setMsg("Definições guardadas localmente."); }
    catch { setMsg("Erro ao guardar."); }
  };
  const text = (k: keyof Settings, label: string, type = "text") => (
    <label>{label}
      <input type={type} value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} autoComplete="off" />
    </label>
  );

  return (
    <div className="card">
      <div className="form">
        <label>Fornecedor de IA
          <select value={s.provider} onChange={(e) => set("provider", e.target.value as Settings["provider"])}>
            <option value="auto">Automático (privacidade decide)</option>
            <option value="gemini">Google Gemini (nuvem)</option>
            <option value="ollama">Ollama (só local)</option>
          </select>
        </label>
        {text("gemini_api_key", "Chave API Gemini (Google AI Studio) — guardada só neste computador", "password")}
        {s.has_gemini_key && <span className="badge ok">Chave configurada</span>}
        {text("gemini_model", "Modelo Gemini (escolhido da lista na Fase 2)")}
        {text("ollama_url", "URL do Ollama")}
        {text("ollama_model", "Modelo Ollama (texto)")}
        {text("ollama_vision_model", "Modelo Ollama (visão)")}
        {text("ollama_embed_model", "Modelo de embeddings")}
        {text("library_path", "Pasta de artigos (só leitura)")}
        {paths && <span className={`badge ${paths.library_exists ? "ok" : "warn"}`}>{paths.library_exists ? "Pasta encontrada" : "Pasta não encontrada"}</span>}
        {text("data_path", "Pasta de dados da app")}
        {text("export_path", "Pasta de exportações")}
        <button className="btn" onClick={save}>Guardar</button>
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
    </div>
  );
}
