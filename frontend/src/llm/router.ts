import { Settings } from "../lib/store";
import { geminiProvider } from "./gemini";
import { ollamaProvider } from "./ollama";
import { LLMProvider } from "./types";

/** Escolhe o fornecedor. Em "auto": Gemini se houver chave e modelo, senão Ollama. */
export function pickProvider(s: Settings): { primary: LLMProvider; fallback?: LLMProvider } {
  const g = geminiProvider(s.gemini_api_key, s.gemini_model);
  const o = ollamaProvider(s.ollama_url, s.ollama_model, s.ollama_vision_model);
  if (s.provider === "gemini") return { primary: g, fallback: o };
  if (s.provider === "ollama") return { primary: o };
  return s.gemini_api_key && s.gemini_model ? { primary: g, fallback: o } : { primary: o };
}
