import { getLibraryHandle } from "../lib/store";
import { chunkPages } from "./chunk";
import { classify } from "./classify";
import { allDocs, DocRec, putDoc, removeDoc } from "./db";
import { extract, guessTitle } from "./extract";
import { invalidateIndex } from "./search";

const EXT = /\.(pdf|docx|txt|md)$/i;
export interface Progress { total: number; done: number; current: string; errors: string[]; finished: boolean }

async function listFiles(dir: any, prefix = "", out: { path: string; handle: any }[] = []) {
  for await (const e of dir.values()) {
    if (e.kind === "directory") await listFiles(e, prefix + e.name + "/", out);
    else if (EXT.test(e.name)) out.push({ path: prefix + e.name, handle: e });
  }
  return out;
}

export async function reindex(onProgress: (p: Progress) => void, signal?: AbortSignal, full = false): Promise<void> {
  const root = await getLibraryHandle();
  if (!root) throw new Error("Escolha primeiro a pasta de artigos em Definições.");
  if ((await root.queryPermission({ mode: "read" })) !== "granted") throw new Error("Permissão da pasta por renovar (Definições).");
  const files = await listFiles(root);
  const existing = new Map((await allDocs()).map((d) => [d.path, d]));
  const present = new Set(files.map((f) => f.path));
  for (const d of existing.values()) if (!present.has(d.path) && d.id) await removeDoc(d.id);

  const p: Progress = { total: files.length, done: 0, current: "", errors: [], finished: false };
  onProgress({ ...p });
  for (const f of files) {
    if (signal?.aborted) break;
    p.current = f.path;
    try {
      const file: File = await f.handle.getFile();
      const prev = existing.get(f.path);
      if (!full && prev && prev.size === file.size && prev.mtime === file.lastModified) { p.done++; onProgress({ ...p }); continue; }
      const base = { path: f.path, size: file.size, mtime: file.lastModified };
      try {
        const ex = await extract(file);
        const text = ex.pages.map((x) => x.text).join("\n");
        if (text.replace(/\s/g, "").length < 100) {
          await putDoc({ ...base, title: file.name, status: "sem_texto", chunks: 0, pages: ex.pages.length, type: "outro", specialties: [], year: null, doi: null }, []);
          p.errors.push(`${f.path}: sem texto (digitalizado? é preciso OCR)`);
        } else {
          const title = guessTitle(ex, file.name);
          const meta = classify(f.path, title, text);
          const chunks = chunkPages(ex.pages);
          const rec: DocRec = { ...base, title, status: "ok", chunks: chunks.length, pages: f.path.toLowerCase().endsWith(".pdf") ? ex.pages.length : null, ...meta };
          await putDoc(rec, chunks);
        }
      } catch (e: any) {
        await putDoc({ ...base, title: file.name, status: "erro", error: String(e?.message ?? e), chunks: 0, pages: null, type: "outro", specialties: [], year: null, doi: null }, []);
        p.errors.push(`${f.path}: ${e?.message ?? e}`);
      }
    } catch (e: any) { p.errors.push(`${f.path}: ${e?.message ?? e}`); }
    p.done++; onProgress({ ...p });
    await new Promise((r) => setTimeout(r, 0)); // não bloquear a UI
  }
  invalidateIndex();
  onProgress({ ...p, finished: true });
}
