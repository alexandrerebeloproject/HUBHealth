// fetch com cache local (24 h) e limitação de ritmo por anfitrião.
const last = new Map<string, Promise<void>>();

export function throttle(key: string, minMs: number): Promise<void> {
  const prev = last.get(key) ?? Promise.resolve();
  const next = prev.then(() => new Promise<void>((r) => setTimeout(r, minMs)));
  last.set(key, next);
  return prev;
}

function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open("scc-cache", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("c");
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function cget(k: string): Promise<{ t: number; v: string } | undefined> {
  try { const d = await db(); return await new Promise((res) => { const q = d.transaction("c").objectStore("c").get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch { return undefined; }
}
async function cset(k: string, v: string) {
  try { const d = await db(); d.transaction("c", "readwrite").objectStore("c").put({ t: Date.now(), v }, k); } catch { /* sem cache */ }
}

export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

// Pedidos que precisam de resultados frescos (ex.: alertas de literatura) ignoram a cache enquanto correm.
let frescos = 0;
export async function semCache<T>(fn: () => Promise<T>): Promise<T> { frescos++; try { return await fn(); } finally { frescos--; } }

export async function getText(url: string, opts: { host: string; minMs: number; headers?: Record<string, string>; ttl?: number; cacheKey?: string; validar?: (t: string) => void }): Promise<string> {
  const key = opts.cacheKey ?? url;
  const hit = frescos ? undefined : await cget(key);
  if (hit && Date.now() - hit.t < (opts.ttl ?? 86_400_000)) return hit.v;
  await throttle(opts.host, opts.minMs);
  let r: Response;
  try { r = await fetch(url, { headers: opts.headers }); } catch { throw new HttpError(0, "sem ligação ou limite de pedidos (CORS)"); }
  if (!r.ok) throw new HttpError(r.status, r.status === 429 ? "limite de pedidos" : `erro ${r.status}`);
  const t = await r.text(); opts.validar?.(t); /* respostas inválidas não ficam em cache */ await cset(key, t); return t;
}
export const getJson = async (url: string, o: Parameters<typeof getText>[1]) => JSON.parse(await getText(url, o));
