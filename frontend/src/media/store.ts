import { ItemMedia } from "./itens";

const KEY = "scc.biblioteca.v1";
export function listar(): ItemMedia[] { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } }
function gravar(l: ItemMedia[]) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* quota */ } window.dispatchEvent(new Event("scc-biblioteca")); }
export const novoId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function adicionar(i: Omit<ItemMedia, "id" | "adicionado" | "marcas" | "visto" | "notas" | "etiquetas"> & Partial<ItemMedia>): ItemMedia {
  const it: ItemMedia = { etiquetas: [], notas: "", marcas: [], visto: false, ...i, id: novoId(), adicionado: Date.now() };
  const l = listar();
  const dup = l.find((x) => x.origem === it.origem && x.ref === it.ref && it.origem !== "ficheiro" && it.origem !== "glb");
  if (dup) return dup;
  gravar([it, ...l]); return it;
}
export function atualizar(id: string, p: Partial<ItemMedia>) { gravar(listar().map((x) => (x.id === id ? { ...x, ...p } : x))); }
export async function remover(id: string) { const it = listar().find((x) => x.id === id); gravar(listar().filter((x) => x.id !== id)); if (it && (it.origem === "ficheiro" || it.origem === "glb")) { await apagarBlob(it.ref).catch(() => {}); if (it.mini) await apagarBlob(it.mini).catch(() => {}); } }
export const normEtiquetas = (s: string) => [...new Set(s.split(/[,;]/).map((x) => x.trim().toLowerCase()).filter(Boolean))].slice(0, 12);
export function filtrar(l: ItemMedia[], tipo: ItemMedia["tipo"], q: string, tag: string): ItemMedia[] {
  const t = q.trim().toLowerCase();
  return l.filter((x) => x.tipo === tipo && (!tag || x.etiquetas.includes(tag)) && (!t || (x.titulo + " " + x.notas + " " + x.etiquetas.join(" ")).toLowerCase().includes(t)));
}

/* ----- ficheiros locais (vídeo / .glb) em IndexedDB ----- */
const DB = "scc-media", ST = "blobs";
function abrir(): Promise<IDBDatabase> {
  return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
export async function guardarBlob(f: Blob): Promise<string> {
  const db = await abrir(); const k = novoId();
  await new Promise<void>((res, rej) => { const t = db.transaction(ST, "readwrite"); t.objectStore(ST).put(f, k); t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error?.name === "QuotaExceededError" ? new Error("não há espaço livre neste browser") : t.error); });
  return k;
}
export async function lerBlob(k: string): Promise<Blob | null> {
  const db = await abrir();
  return new Promise((res, rej) => { const r = db.transaction(ST).objectStore(ST).get(k); r.onsuccess = () => res((r.result as Blob) ?? null); r.onerror = () => rej(r.error); });
}
export async function apagarBlob(k: string) {
  const db = await abrir();
  await new Promise<void>((res, rej) => { const t = db.transaction(ST, "readwrite"); t.objectStore(ST).delete(k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
