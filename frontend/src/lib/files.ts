import { Attachment } from "../llm/types";

export const MAX_TOTAL_BYTES = 18 * 1024 * 1024; // limite do pedido inline do Gemini ≈ 20 MB
export const ACCEPT = "image/png,image/jpeg,image/webp,application/pdf";

const toB64 = (buf: ArrayBuffer) => { let s = ""; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

/** Reduz imagens grandes (lado máx. 1600 px, JPEG) para poupar tamanho e tempo. */
async function downscale(file: File, max = 1600): Promise<Attachment> {
  const bmp = await createImageBitmap(file); const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.9);
  return { name: file.name, mime: "image/jpeg", data: url.split(",")[1] };
}

export async function fileToAttachment(file: File): Promise<Attachment> {
  if (file.type === "application/pdf") {
    if (file.size > 15 * 1024 * 1024) throw new Error(`${file.name}: PDF demasiado grande (máx. 15 MB).`);
    return { name: file.name, mime: "application/pdf", data: toB64(await file.arrayBuffer()) };
  }
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error(`${file.name}: formato não suportado (use PNG, JPG, WEBP ou PDF).`);
  return downscale(file);
}

export const attachmentBytes = (a: Attachment) => Math.floor(a.data.length * 0.75);
export const totalOk = (l: Attachment[]) => l.reduce((n, a) => n + attachmentBytes(a), 0) <= MAX_TOTAL_BYTES;
export const dataUrl = (a: Attachment) => `data:${a.mime};base64,${a.data}`;
