export interface Settings {
  provider: "gemini" | "ollama" | "auto";
  gemini_api_key: string;
  gemini_model: string;
  ollama_url: string;
  ollama_model: string;
  ollama_vision_model: string;
  ollama_embed_model: string;
  library_path: string;
  data_path: string;
  export_path: string;
  has_gemini_key?: boolean;
}

async function j<T>(r: Response): Promise<T> {
  if (!r.ok) throw new Error(`Erro ${r.status}`);
  return r.json();
}

export const api = {
  health: () => fetch("/health").then((r) => j<{ status: string }>(r)),
  getSettings: () => fetch("/api/settings").then((r) => j<Settings>(r)),
  putSettings: (s: Settings) =>
    fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(s),
    }).then((r) => j<Settings>(r)),
  checkPaths: () =>
    fetch("/api/settings/check-paths").then((r) =>
      j<{ library_exists: boolean; data_exists: boolean }>(r)
    ),
};
