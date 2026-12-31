import { unzipSync, strFromU8 } from "fflate";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Page } from "./chunk";

let workerSet = false;
function initPdf() { if (!workerSet) { pdfjs.GlobalWorkerOptions.workerSrc = workerUrl; workerSet = true; } }

/** Abre um PDF para mostrar páginas ou figuras (quem chama deve fazer `loadingTask.destroy()`). */
export async function abrirPdf(file: File) { initPdf(); return pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; }
export const OPS = pdfjs.OPS;

export function docxToText(xml: string): string {
  return xml.replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, " ").replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

export interface Extracted { pages: Page[]; title?: string }

export async function extract(file: File): Promise<Extracted> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    initPdf();
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    const pdf = await task.promise;
    const pages: Page[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const tc = await (await pdf.getPage(i)).getTextContent();
      let s = "";
      for (const it of tc.items as any[]) { s += it.str ?? ""; s += it.hasEOL ? "\n" : " "; }
      pages.push({ page: i, text: s });
    }
    let title: string | undefined;
    try { const m: any = await pdf.getMetadata(); const t = m?.info?.Title; if (t && String(t).trim().length > 8) title = String(t).trim(); } catch { /* sem metadados */ }
    await task.destroy();
    return { pages, title };
  }
  if (name.endsWith(".docx")) {
    const z = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => f.name === "word/document.xml" });
    const xml = z["word/document.xml"]; if (!xml) throw new Error("DOCX inválido");
    return { pages: [{ page: null, text: docxToText(strFromU8(xml)) }] };
  }
  return { pages: [{ page: null, text: await file.text() }] };
}

export function guessTitle(ex: Extracted, filename: string): string {
  if (ex.title) return ex.title;
  const first = ex.pages[0]?.text.split("\n").map((l) => l.trim()).find((l) => l.length > 15 && l.length < 180);
  return first ?? filename.replace(/\.[^.]+$/, "");
}
