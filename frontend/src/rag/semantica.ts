// Pesquisa por significado (embeddings do Ollama, no próprio PC). Vetores normalizados e quantizados em Int8
// (≈1 KB por excerto com bge-m3), guardados numa base IndexedDB separada ("scc-emb").
import { allChunks, allDocs } from "./db";

export interface VetRec { chunkId: number; model: string; v: ArrayBuffer }

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open("scc-emb", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("v", { keyPath: "chunkId" });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const req = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function todos(): Promise<VetRec[]> { const d = await open(); return req(d.transaction("v").objectStore("v").getAll()); }
async function gravar(l: VetRec[]) { const d = await open(); const t = d.transaction("v", "readwrite"); l.forEach((x) => t.objectStore("v").put(x)); await new Promise<void>((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
async function apagar(ids: number[]) { if (!ids.length) return; const d = await open(); const t = d.transaction("v", "readwrite"); ids.forEach((k) => t.objectStore("v").delete(k)); await new Promise<void>((res) => { t.oncomplete = () => res(); }); }
export async function limparVetores() { const d = await open(); const t = d.transaction("v", "readwrite"); t.objectStore("v").clear(); await new Promise<void>((res) => { t.oncomplete = () => res(); }); invalidarVetores(); }

/** Normaliza (norma 1) e quantiza para Int8. */
export function quantizar(v: number[]): Int8Array {
  const n = Math.sqrt(v.reduce((a, x) => a + x * x, 0)) || 1; const q = new Int8Array(v.length);
  for (let i = 0; i < v.length; i++) q[i] = Math.max(-127, Math.min(127, Math.round((v[i] / n) * 127)));
  return q;
}
/** Semelhança de cosseno aproximada entre dois vetores quantizados (−1…1). */
export function cosseno(a: Int8Array, b: Int8Array): number {
  let s = 0; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) s += a[i] * b[i]; return s / (127 * 127);
}
/** Fusão por posição recíproca (RRF): junta duas listas ordenadas sem precisar de escalas comparáveis. */
export function rrf(listas: number[][], k = 60): { id: number; score: number }[] {
  const m = new Map<number, number>();
  for (const l of listas) l.forEach((id, i) => m.set(id, (m.get(id) ?? 0) + 1 / (k + i + 1)));
  return [...m.entries()].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}

/** Pede embeddings ao Ollama (/api/embed). */
export async function embeddings(url: string, model: string, textos: string[], signal?: AbortSignal): Promise<number[][]> {
  let r: Response;
  try { r = await fetch(`${url.replace(/\/$/, "")}/api/embed`, { method: "POST", signal, body: JSON.stringify({ model, input: textos, truncate: true }) }); }
  catch (e: any) { if (e?.name === "AbortError") throw e; throw new Error("Ollama inacessível: confirme que está a correr e que permite este site (OLLAMA_ORIGINS)."); }
  if (r.status === 404) throw new Error(`Modelo de embeddings «${model}» não encontrado. No terminal: ollama pull ${model}`);
  if (!r.ok) throw new Error(`Erro do Ollama (${r.status}) ao gerar embeddings.`);
  const j = await r.json(); if (!Array.isArray(j.embeddings) || j.embeddings.length !== textos.length) throw new Error("Resposta inesperada do Ollama (embeddings).");
  return j.embeddings;
}

let cache: { model: string; m: Map<number, Int8Array> } | null = null;
export const invalidarVetores = () => { cache = null; };
async function vetores(model: string) {
  if (cache?.model === model) return cache.m;
  const m = new Map<number, Int8Array>(); for (const r of await todos()) if (r.model === model) m.set(r.chunkId, new Int8Array(r.v));
  cache = { model, m }; return m;
}

export async function estadoVetores(model: string): Promise<{ feitos: number; total: number }> {
  const [docs, chunks, m] = await Promise.all([allDocs(), allChunks(), vetores(model)]);
  const on = new Set(docs.filter((d) => d.enabled !== false && d.status === "ok").map((d) => d.id));
  const ids = chunks.filter((c) => on.has(c.docId)).map((c) => c.id!);
  return { feitos: ids.filter((id) => m.has(id)).length, total: ids.length };
}

/** Gera os vetores em falta (lotes de 16). Apaga os de excertos que já não existem. */
export async function gerarVetores(url: string, model: string, onProg: (feitos: number, total: number) => void, signal?: AbortSignal) {
  const [docs, chunks] = await Promise.all([allDocs(), allChunks()]);
  const on = new Set(docs.filter((d) => d.enabled !== false && d.status === "ok").map((d) => d.id));
  const existentes = await todos(); const vivos = new Set(chunks.map((c) => c.id!));
  await apagar(existentes.filter((r) => !vivos.has(r.chunkId) || r.model !== model).map((r) => r.chunkId));
  const feitos = new Set(existentes.filter((r) => r.model === model && vivos.has(r.chunkId)).map((r) => r.chunkId));
  const falta = chunks.filter((c) => on.has(c.docId) && !feitos.has(c.id!)); const total = feitos.size + falta.length; let n = feitos.size;
  onProg(n, total);
  for (let i = 0; i < falta.length; i += 16) {
    if (signal?.aborted) break;
    const lote = falta.slice(i, i + 16);
    const e = await embeddings(url, model, lote.map((c) => c.text.slice(0, 2000)), signal);
    await gravar(lote.map((c, k) => ({ chunkId: c.id!, model, v: quantizar(e[k]).buffer as ArrayBuffer })));
    n += lote.length; onProg(n, total);
  }
  invalidarVetores();
}

/** Ids dos excertos mais próximos da pergunta (por significado). Vazio se não houver vetores. */
export async function maisProximos(url: string, model: string, pergunta: string, permitidos: Set<number>, k = 60): Promise<number[]> {
  const m = await vetores(model); if (!m.size) return [];
  const [q] = await embeddings(url, model, [pergunta]); const qv = quantizar(q);
  const out: { id: number; s: number }[] = [];
  for (const [id, v] of m) if (permitidos.has(id)) out.push({ id, s: cosseno(qv, v) });
  return out.sort((a, b) => b.s - a.s).slice(0, k).map((x) => x.id);
}
