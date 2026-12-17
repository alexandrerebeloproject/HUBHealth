import { getLibraryHandle } from "../lib/store";

/** Abre o ficheiro original (PDF na página citada) num novo separador. */
export async function openCitation(path: string, page: number | null) {
  const root: any = await getLibraryHandle();
  if (!root) throw new Error("Pasta não configurada.");
  if ((await root.queryPermission({ mode: "read" })) !== "granted") await root.requestPermission({ mode: "read" });
  let h: any = root; const parts = path.split("/");
  for (const p of parts.slice(0, -1)) h = await h.getDirectoryHandle(p);
  const file: File = await (await h.getFileHandle(parts[parts.length - 1])).getFile();
  const url = URL.createObjectURL(file);
  window.open(page && /\.pdf$/i.test(path) ? `${url}#page=${page}` : url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
}
