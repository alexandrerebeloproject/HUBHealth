import { describe, expect, it } from "vitest";
import { lerLicenca, modelosEm, nomeEEtiquetas, nomeFicheiro, resolverEm, fmtTam } from "../banco";
import { eGlb, empacotarGltf } from "../gltf";

const m = (...n: string[]) => new Map(n.map((x) => [x, new Blob([x])]));
const json = (b: Uint8Array) => { const n = new DataView(b.buffer).getUint32(12, true); return JSON.parse(new TextDecoder().decode(b.slice(20, 20 + n))); };

describe("banco 3D: escolha de ficheiros", () => {
  it("ignora acompanhantes e lixo, e fica com um só formato por modelo", () => {
    expect(modelosEm(m("a/coracao.stl", "a/coracao.glb", "a/aorta.obj", "a/aorta.mtl", "a/t.png", "__MACOSX/a/coracao.glb", "a/._x.stl")).map((e) => e.caminho)).toEqual(["a/coracao.glb", "a/aorta.obj"]);
  });
  it("título e etiquetas a partir da pasta e do nome", () => {
    expect(nomeEEtiquetas({ caminho: "3D/Válvulas/valvula_aortica.stl", origem: "" })).toEqual({ titulo: "valvula aortica", etiquetas: ["válvulas"] });
    expect(nomeEEtiquetas({ caminho: "rbg_coronary_artery_tree-nih3d.stl", origem: "" }).titulo).toBe("rbg coronary artery tree");
    expect(nomeEEtiquetas({ caminho: "scene.gltf", origem: "human-heart.zip" })).toEqual({ titulo: "human heart", etiquetas: [] });
    expect(nomeEEtiquetas({ caminho: "3D/Anatomia/coracao/scene.gltf", origem: "" })).toEqual({ titulo: "coracao", etiquetas: ["anatomia"] });
  });
  it("encontra texturas por caminho relativo ou só pelo nome", async () => {
    const r = resolverEm(m("x/tex/Cor 1.png", "x/s.bin"), "x/obj/");
    expect(await r("../tex/Cor%201.png")).not.toBeNull(); expect(await r("C:\\trabalho\\cor 1.png")).not.toBeNull(); expect(await r("nada.png")).toBeNull();
  });
  it("lê a licença do Sketchfab", () => {
    expect(lerLicenca("Model Information:\n* title:\tHeart\n* source:\thttps://sketchfab.com/3d-models/heart-1\n* author:\tAna (https://sketchfab.com/ana)\n\nModel License:\n* license type:\tCC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)"))
      .toEqual({ titulo: "Heart", autor: "Ana", licenca: "Ana, CC-BY-4.0", url: "https://sketchfab.com/3d-models/heart-1" });
    expect(lerLicenca("* source: javascript:alert(1)").url).toBeUndefined();
  });
  it("nomes e tamanhos", () => { expect(nomeFicheiro("Válvula aórtica (1)")).toBe("valvula-aortica-1"); expect(fmtTam(1.5 * 1024 * 1024)).toBe("1,5 MB"); });
});

describe("empacotar glTF em GLB", () => {
  const g = { asset: { version: "2.0" }, buffers: [{ uri: "a.bin", byteLength: 5 }, { uri: "data:application/octet-stream;base64,AQID", byteLength: 3 }], bufferViews: [{ buffer: 0, byteLength: 5 }, { buffer: 1, byteOffset: 1, byteLength: 2 }], images: [{ uri: "t.png" }],
    materials: [{ extensions: { KHR_materials_pbrSpecularGlossiness: { diffuseTexture: { index: 0 } } } }], extensionsUsed: ["KHR_materials_pbrSpecularGlossiness"] };
  const res = async (u: string) => (u === "a.bin" ? new Uint8Array([9, 8, 7, 6, 5]) : u === "t.png" ? new Uint8Array([0x89, 0x50, 1]) : null);
  it("junta buffers e imagens com os deslocamentos certos", async () => {
    const b = await empacotarGltf(JSON.stringify(g), res); const j = json(b);
    expect(eGlb(b)).toBe(true); expect(new DataView(b.buffer).getUint32(8, true)).toBe(b.length);
    expect(j.bufferViews.map((v: any) => [v.buffer, v.byteOffset, v.byteLength])).toEqual([[0, 0, 5], [0, 9, 2], [0, 12, 3]]);
    const bin = b.slice(20 + new DataView(b.buffer).getUint32(12, true) + 8);
    expect([...bin.slice(0, 5)]).toEqual([9, 8, 7, 6, 5]); expect([...bin.slice(9, 11)]).toEqual([2, 3]); expect([...bin.slice(12, 15)]).toEqual([0x89, 0x50, 1]);
    expect(j.images[0]).toEqual({ bufferView: 2, mimeType: "image/png" }); expect(j.buffers).toEqual([{ byteLength: bin.length }]);
    expect(j.materials[0].pbrMetallicRoughness.baseColorTexture).toEqual({ index: 0 }); expect(j.extensionsUsed).toBeUndefined();
  });
  it("diz que ficheiro falta", async () => { await expect(empacotarGltf(JSON.stringify(g), async () => null)).rejects.toThrow(/falta o ficheiro «a\.bin»/); });
});
