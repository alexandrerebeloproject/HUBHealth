/** Leitura e empacotamento de glTF sem dependências: junta .gltf + .bin + texturas num único .glb, sem perdas. */
export type Resolver = (uri: string) => Promise<Uint8Array | null>;

export function eGlb(b: Uint8Array): boolean {
  return b.length >= 20 && b[0] === 0x67 && b[1] === 0x6c && b[2] === 0x54 && b[3] === 0x46 && new DataView(b.buffer, b.byteOffset).getUint32(4, true) === 2;
}

function deDataUri(uri: string): Uint8Array {
  const v = uri.indexOf(","); const corpo = uri.slice(v + 1);
  const bin = /;base64$/i.test(uri.slice(0, v)) ? atob(corpo) : decodeURIComponent(corpo);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
const mimeImagem = (uri: string, b: Uint8Array) =>
  b[0] === 0x89 && b[1] === 0x50 ? "image/png" : b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : /webp/i.test(uri.slice(0, 40)) || /\.webp$/i.test(uri) ? "image/webp" : /\.ktx2$/i.test(uri) ? "image/ktx2" : "image/png";

/** Materiais antigos (especular/brilho, comuns em ficheiros do Sketchfab) deixaram de ser suportados: aproxima-os ao modelo atual. */
function modernizarMateriais(j: any) {
  const E = "KHR_materials_pbrSpecularGlossiness"; let mudou = false;
  for (const m of j.materials ?? []) {
    const s = m.extensions?.[E]; if (!s) continue;
    m.pbrMetallicRoughness = { baseColorFactor: s.diffuseFactor ?? [1, 1, 1, 1], ...(s.diffuseTexture ? { baseColorTexture: s.diffuseTexture } : {}), metallicFactor: 0, roughnessFactor: Math.min(1, Math.max(0.3, 1 - (s.glossinessFactor ?? 1) * 0.6)) };
    delete m.extensions[E]; if (!Object.keys(m.extensions).length) delete m.extensions; mudou = true;
  }
  if (mudou) for (const k of ["extensionsUsed", "extensionsRequired"]) { if (!j[k]) continue; j[k] = j[k].filter((x: string) => x !== E); if (!j[k].length) delete j[k]; }
}

export async function empacotarGltf(texto: string, resolver: Resolver): Promise<Uint8Array> {
  let j: any; try { j = JSON.parse(texto); } catch { throw new Error("o ficheiro .gltf está danificado"); }
  if (!String(j.asset?.version ?? "").startsWith("2")) throw new Error("só são suportados modelos glTF 2.0");
  if ((j.extensionsRequired ?? []).includes("EXT_meshopt_compression")) throw new Error("usa uma compressão (meshopt) que a app não abre; descarregue o modelo noutro formato");
  const obter = async (uri: string) => {
    const b = uri.startsWith("data:") ? deDataUri(uri) : await resolver(uri);
    if (!b) throw new Error(`falta o ficheiro «${decodeURIComponent(uri)}»; escolha a pasta inteira ou o .zip original`);
    return b;
  };
  const partes: Uint8Array[] = []; let total = 0;
  const juntar = (b: Uint8Array) => { const ini = total; partes.push(b); total += b.length; const f = (4 - (total % 4)) % 4; if (f) { partes.push(new Uint8Array(f)); total += f; } return ini; };

  const bases: number[] = [];
  for (const b of j.buffers ?? []) { if (!b.uri) throw new Error("o ficheiro .gltf não indica onde estão os dados"); bases.push(juntar(await obter(b.uri))); }
  for (const v of j.bufferViews ?? []) { v.byteOffset = (v.byteOffset ?? 0) + bases[v.buffer]; v.buffer = 0; }
  for (const im of j.images ?? []) {
    if (!im.uri) continue;
    const b = await obter(im.uri); const mime = mimeImagem(im.uri, b);
    (j.bufferViews ??= []).push({ buffer: 0, byteOffset: juntar(b), byteLength: b.length });
    im.bufferView = j.bufferViews.length - 1; im.mimeType = mime; delete im.uri;
  }
  modernizarMateriais(j);
  if (total) j.buffers = [{ byteLength: total }];

  let json = new TextEncoder().encode(JSON.stringify(j)); const falta = (4 - (json.length % 4)) % 4;
  if (falta) { const x = new Uint8Array(json.length + falta).fill(0x20); x.set(json); json = x; }
  const tam = 12 + 8 + json.length + (total ? 8 + total : 0);
  const out = new Uint8Array(tam); const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, tam, true);
  dv.setUint32(12, json.length, true); dv.setUint32(16, 0x4e4f534a, true); out.set(json, 20);
  if (total) { let p = 20 + json.length; dv.setUint32(p, total, true); dv.setUint32(p + 4, 0x004e4942, true); p += 8; for (const b of partes) { out.set(b, p); p += b.length; } }
  return out;
}
