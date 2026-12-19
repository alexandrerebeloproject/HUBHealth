import { Meta } from "./classify";

export interface DocRec extends Meta {
  id?: number; path: string; size: number; mtime: number; title: string;
  status: "ok" | "sem_texto" | "erro"; error?: string; chunks: number; pages: number | null;
  enabled?: boolean; customTitle?: boolean; prioritario?: boolean;
}
export interface ChunkRec { id?: number; docId: number; page: number | null; text: string }

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open("scc-rag", 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("docs", { keyPath: "id", autoIncrement: true }).createIndex("path", "path", { unique: true });
      d.createObjectStore("chunks", { keyPath: "id", autoIncrement: true }).createIndex("docId", "docId");
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const done = (t: IDBTransaction) => new Promise<void>((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
const req = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export async function allDocs(): Promise<DocRec[]> { const d = await open(); return req(d.transaction("docs").objectStore("docs").getAll()); }
export async function allChunks(): Promise<ChunkRec[]> { const d = await open(); return req(d.transaction("chunks").objectStore("chunks").getAll()); }

export async function putDoc(doc: DocRec, chunks: { page: number | null; text: string }[]): Promise<void> {
  const d = await open();
  // remove versão anterior
  const old = await req(d.transaction("docs").objectStore("docs").index("path").get(doc.path)) as DocRec | undefined;
  if (old?.id) {
    await removeDoc(old.id);
    // preserva as escolhas do utilizador ao reindexar
    if (old.enabled === false) doc.enabled = false;
    if (old.prioritario) doc.prioritario = true;
    if (old.customTitle) { doc.title = old.title; doc.customTitle = true; }
  }
  const t = d.transaction(["docs", "chunks"], "readwrite");
  const id = await req(t.objectStore("docs").add(doc)) as number;
  for (const c of chunks) t.objectStore("chunks").add({ docId: id, page: c.page, text: c.text });
  await done(t);
}
export async function removeDoc(id: number): Promise<void> {
  const d = await open();
  const t = d.transaction(["docs", "chunks"], "readwrite");
  t.objectStore("docs").delete(id);
  const idx = t.objectStore("chunks").index("docId");
  const keys = await req(idx.getAllKeys(IDBKeyRange.only(id)));
  keys.forEach((k) => t.objectStore("chunks").delete(k));
  await done(t);
}
export async function clearAll(): Promise<void> {
  const d = await open(); const t = d.transaction(["docs", "chunks"], "readwrite");
  t.objectStore("docs").clear(); t.objectStore("chunks").clear(); await done(t);
}

export async function updateDocs(ids: number[], patch: Partial<DocRec>): Promise<void> {
  const d = await open(); const t = d.transaction("docs", "readwrite"); const s = t.objectStore("docs");
  for (const id of ids) { const cur = await req(s.get(id)) as DocRec | undefined; if (cur) s.put({ ...cur, ...patch }); }
  await done(t);
}
