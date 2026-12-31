// Armazenamento local no browser (nada sai do computador).
export interface Settings {
  provider: "gemini" | "ollama" | "auto";
  gemini_api_key: string;
  gemini_model: string;
  ollama_url: string;
  ollama_model: string;
  ollama_vision_model: string;
  ollama_embed_model: string;
  semantic_search: boolean;
  use_library: boolean;
  use_external: boolean;
  imagens_web: boolean;
  sources: Record<string, boolean>;
  ncbi_key: string;
  s2_key: string;
  youtube_key: string;
}

export const DEFAULTS: Settings = {
  provider: "auto",
  gemini_api_key: "",
  gemini_model: "",
  ollama_url: "http://localhost:11434",
  ollama_model: "qwen2.5:7b",
  ollama_vision_model: "gemma3:4b",
  ollama_embed_model: "bge-m3",
  semantic_search: false,
  use_library: true,
  use_external: false,
  imagens_web: true,
  sources: { pubmed: true, pmc: false, clinicaltrials: false, semanticscholar: true, openalex: true, youtube: false },
  ncbi_key: "",
  s2_key: "",
  youtube_key: "",
};

const KEY = "scc.settings.v1";

export function loadSettings(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
export function saveSettings(s: Settings) { localStorage.setItem(KEY, JSON.stringify(s)); }

// ---- Pasta de artigos (File System Access API, Chrome/Edge) ----
const DB = "scc", STORE = "handles";
function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbSet(k: string, v: unknown) {
  const d = await db();
  return new Promise<void>((res, rej) => {
    const t = d.transaction(STORE, "readwrite"); t.objectStore(STORE).put(v, k);
    t.oncomplete = () => res(); t.onerror = () => rej(t.error);
  });
}
async function idbGet<T>(k: string): Promise<T | undefined> {
  const d = await db();
  return new Promise((res, rej) => {
    const q = d.transaction(STORE).objectStore(STORE).get(k);
    q.onsuccess = () => res(q.result as T); q.onerror = () => rej(q.error);
  });
}

export async function getLibraryHandle(): Promise<any | undefined> { return idbGet<any>("library"); }

export const fsSupported = () => "showDirectoryPicker" in window;

export async function pickLibrary(): Promise<string> {
  // @ts-expect-error API ainda sem tipos no TS DOM lib
  const h: FileSystemDirectoryHandle = await window.showDirectoryPicker({ id: "biblioteca", mode: "read" });
  await idbSet("library", h);
  return h.name;
}

export async function libraryStatus(): Promise<{ name: string; granted: boolean } | null> {
  const h = await idbGet<any>("library");
  if (!h) return null;
  const granted = (await h.queryPermission({ mode: "read" })) === "granted";
  return { name: h.name, granted };
}

export async function regrantLibrary(): Promise<boolean> {
  const h = await idbGet<any>("library");
  return !!h && (await h.requestPermission({ mode: "read" })) === "granted";
}

export async function countFiles(): Promise<number> {
  const h = await idbGet<any>("library");
  let n = 0;
  async function walk(d: any) {
    for await (const e of d.values()) {
      if (e.kind === "directory") await walk(e);
      else if (/\.(pdf|docx|txt|md)$/i.test(e.name)) n++;
    }
  }
  if (h) await walk(h);
  return n;
}

// ---- Conversas (IndexedDB) ----
export interface Conversation { id: string; profile: string; title: string; updated: number; pinned?: boolean; messages: Mensagem[] }
export interface Mensagem { role: "user" | "assistant"; content: string; sources?: SourceRef[]; caso?: any; log?: any[]; attachments?: any[]; anexos?: string[]; provider?: string; modelo?: string; t?: number; segunda?: { provider: string; modelo: string; texto: string; t: number }; excertos?: { n: number; texto: string }[]; imagens?: import("../features/imagens/Galeria").ImagensMsg }
export interface SourceRef { n: number; title: string; year: number | null; page: number | null; path: string; doi: string | null; type: string; url?: string; origin?: "local" | "externa"; protocolo?: boolean }

async function convDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open("scc-conv", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("c", { keyPath: "id" });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function saveConversation(c0: Conversation) {
  // os anexos (base64) não são guardados: só os nomes
  const c: Conversation = { ...c0, messages: c0.messages.map(({ attachments, ...m }) => (attachments?.length ? { ...m, anexos: attachments.map((a: any) => a.name) } : m)) };
  const d = await convDb();
  return new Promise<void>((res, rej) => { const t = d.transaction("c", "readwrite"); t.objectStore("c").put(c); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
export async function listConversations(profile: string): Promise<Conversation[]> {
  const d = await convDb();
  return new Promise((res, rej) => {
    const q = d.transaction("c").objectStore("c").getAll();
    q.onsuccess = () => res((q.result as Conversation[]).filter((c) => c.profile === profile).sort((a, b) => b.updated - a.updated));
    q.onerror = () => rej(q.error);
  });
}
export async function deleteConversation(id: string) {
  const d = await convDb();
  return new Promise<void>((res, rej) => { const t = d.transaction("c", "readwrite"); t.objectStore("c").delete(id); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}

export async function listAllConversations(): Promise<Conversation[]> {
  const d = await convDb();
  return new Promise((res, rej) => { const q = d.transaction("c").objectStore("c").getAll(); q.onsuccess = () => res((q.result as Conversation[]).sort((a, b) => b.updated - a.updated)); q.onerror = () => rej(q.error); });
}
