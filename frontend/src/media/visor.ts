/** Carrega o visualizador 3D uma só vez, com os descompressores (Draco, Basis) servidos pela própria app e não pela Google. */
let p: Promise<unknown> | null = null;
export function carregarVisor(): Promise<unknown> {
  if (p) return p;
  const url = (x: string) => new URL(x, document.baseURI).href;
  // tem de estar definido antes de o módulo carregar: cada <model-viewer> volta a ler esta variável global
  (self as any).ModelViewerElement = { ...(self as any).ModelViewerElement, dracoDecoderLocation: url("./draco/"), ktx2TranscoderLocation: url("./basis/") };
  // resolução fixa: com a redução automática em PCs lentos, a miniatura saía cortada
  return (p = import("@google/model-viewer").then((m) => { (m.ModelViewerElement as any).minimumRenderScale = 1; }).catch((e) => { p = null; throw e; }));
}

/** O ficheiro em si não abre (não é só a miniatura que falhou). */
export class ModeloInvalido extends Error { name = "ModeloInvalido"; }

/** Abre o modelo num visualizador invisível e tira-lhe uma fotografia. Falha se o modelo não abrir. */
export async function gerarMiniatura(glb: Blob): Promise<Blob | null> {
  await carregarVisor();
  const url = URL.createObjectURL(glb); const v: any = document.createElement("model-viewer");
  Object.assign(v.style, { position: "fixed", right: "0", bottom: "0", width: "400px", height: "240px", opacity: "0.01", pointerEvents: "none", zIndex: "-1" });
  v.setAttribute("aria-hidden", "true"); v.setAttribute("loading", "eager"); v.setAttribute("reveal", "auto"); v.setAttribute("interaction-prompt", "none"); v.setAttribute("shadow-intensity", "0"); v.setAttribute("environment-image", "legacy");
  try {
    const pronto = new Promise<void>((res, rej) => {
      v.addEventListener("load", () => res()); v.addEventListener("error", (e: any) => { console.warn("Modelo 3D:", e.detail?.sourceError); rej(new ModeloInvalido("o modelo está danificado ou usa uma funcionalidade não suportada")); });
      setTimeout(() => rej(new Error("tempo esgotado")), 60000);
    });
    v.src = url; document.body.appendChild(v); await pronto;
    await new Promise((r) => setTimeout(r, 200));
    return await v.toBlob({ mimeType: "image/webp", qualityArgument: 0.8 });
  } finally { v.remove(); URL.revokeObjectURL(url); }
}
