// OCR 100% local (Tesseract em WebAssembly, num worker). A imagem nunca sai do computador.
// Na 1.ª utilização descarrega ≈7 MB (motor + português + inglês) do próprio site; depois fica em cache.
type Prog = (p: number, estado: string) => void;
let worker: Promise<any> | null = null; let prog: Prog | undefined;

const ESTADOS: Record<string, string> = {
  "loading tesseract core": "A carregar o motor de OCR", "initializing tesseract": "A iniciar", "loading language traineddata": "A carregar português/inglês",
  "initializing api": "A preparar", "recognizing text": "A ler o texto",
};

async function obter() {
  if (!worker) worker = (async () => {
    const T = await import("tesseract.js");
    const base = new URL("./ocr/", document.baseURI).href;
    return T.createWorker(["por", "eng"], 1, {
      workerPath: base + "worker.min.js", corePath: base + "tesseract-core-simd-lstm.js", langPath: base, workerBlobURL: false,
      logger: (m: { status: string; progress: number }) => prog?.(m.progress, ESTADOS[m.status] ?? m.status),
    });
  })().catch((e) => { worker = null; throw e; });
  return worker;
}

/** Extrai o texto de uma imagem (PNG/JPEG/WebP). */
export async function ocrImagem(img: Blob, onProg?: Prog): Promise<string> {
  prog = onProg; const w = await obter();
  try { const r = await w.recognize(img); return limparOcr(r.data.text ?? ""); } finally { prog = undefined; }
}

/** Limpa o resultado: junta hífens de fim de linha, tira linhas vazias repetidas e espaços a mais. */
export function limparOcr(t: string): string {
  return t.replace(/\r/g, "").replace(/(\w)-\n(\w)/g, "$1$2").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export const base64ParaBlob = (b64: string, mime: string) => new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: mime });
