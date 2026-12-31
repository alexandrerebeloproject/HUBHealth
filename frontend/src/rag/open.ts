import { getLibraryHandle } from "../lib/store";

/** Lê um ficheiro da pasta de artigos. Com `pedir`, pede a permissão ao utilizador se estiver por renovar (só dentro de um clique). */
export async function ficheiroLocal(path: string, pedir = false): Promise<File> {
  const root: any = await getLibraryHandle();
  if (!root) throw new Error("Pasta não configurada.");
  if ((await root.queryPermission({ mode: "read" })) !== "granted") { if (!pedir) throw new Error("Permissão da pasta por renovar."); await root.requestPermission({ mode: "read" }); }
  let h: any = root; const parts = path.split("/");
  for (const p of parts.slice(0, -1)) h = await h.getDirectoryHandle(p);
  return (await h.getFileHandle(parts[parts.length - 1])).getFile();
}
/** Abre o ficheiro original (PDF na página citada) num novo separador. */
export async function openCitation(path: string, page: number | null) {
  const file = await ficheiroLocal(path, true);
  const url = URL.createObjectURL(file);
  window.open(page && /\.pdf$/i.test(path) ? `${url}#page=${page}` : url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
}
