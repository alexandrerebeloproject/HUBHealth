import { useEffect } from "react";

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" };
const ok = (t: string) => t in EXT;

/** Ficheiros (imagens/PDF) presentes numa transferência (colar ou arrastar). Os prints vêm todos com o nome "image.png": renomeia. */
export function filesFromTransfer(dt: Pick<DataTransfer, "files" | "items"> | null | undefined, agora = new Date()): File[] {
  if (!dt) return [];
  const list: File[] = Array.from(dt.files ?? []);
  if (!list.length && dt.items) for (const it of Array.from(dt.items)) if (it.kind === "file") { const f = it.getAsFile(); if (f) list.push(f); }
  const hhmmss = agora.toTimeString().slice(0, 8).replace(/:/g, "");
  return list.filter((f) => ok(f.type)).map((f, i) => (/^image\.(png|jpe?g|webp)$/i.test(f.name) || !f.name
    ? new File([f], `captura-${hhmmss}${list.length > 1 ? `-${i + 1}` : ""}.${EXT[f.type]}`, { type: f.type }) : f));
}

/** Liga Ctrl+V (e arrastar/largar) à página enquanto o componente estiver montado. */
export function usePasteFiles(onFiles: (files: File[]) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const paste = (e: ClipboardEvent) => {
      const files = filesFromTransfer(e.clipboardData); if (!files.length) return;
      if (!e.clipboardData?.getData("text/plain")) e.preventDefault(); // só imagem: não deixar o browser colar lixo
      onFiles(files);
    };
    const over = (e: DragEvent) => { if (e.dataTransfer?.types?.includes("Files")) e.preventDefault(); };
    const drop = (e: DragEvent) => { const files = filesFromTransfer(e.dataTransfer); if (files.length) { e.preventDefault(); onFiles(files); } };
    window.addEventListener("paste", paste); window.addEventListener("dragover", over); window.addEventListener("drop", drop);
    return () => { window.removeEventListener("paste", paste); window.removeEventListener("dragover", over); window.removeEventListener("drop", drop); };
  }, [onFiles, enabled]);
}
