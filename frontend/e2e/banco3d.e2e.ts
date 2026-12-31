import { readFileSync } from "node:fs";
import { strToU8, unzipSync, zipSync } from "fflate";
import { expect, test } from "./ajuda";

const tri = [[0, 0, 0], [10, 0, 0], [0, 10, 0], [0, 0, 10]]; const faces = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];
const stl = "solid t\n" + faces.map((f) => `facet normal 0 0 0\nouter loop\n${f.map((i) => `vertex ${tri[i].join(" ")}`).join("\n")}\nendloop\nendfacet`).join("\n") + "\nendsolid t";
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
function sketchfab() {
  const pos = new Float32Array(tri.flat()), uv = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), idx = new Uint16Array(faces.flat());
  const bin = Buffer.concat([pos, uv, idx].map((x) => Buffer.from(x.buffer)));
  const g = { asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: 2, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }], textures: [{ source: 0 }], images: [{ uri: "textures/cor.png" }], buffers: [{ uri: "scene.bin", byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteLength: 48 }, { buffer: 0, byteOffset: 48, byteLength: 32 }, { buffer: 0, byteOffset: 80, byteLength: 24 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 4, type: "VEC3", min: [0, 0, 0], max: [10, 10, 10] }, { bufferView: 1, componentType: 5126, count: 4, type: "VEC2" }, { bufferView: 2, componentType: 5123, count: 12, type: "SCALAR" }] };
  return Buffer.from(zipSync({ "scene.gltf": strToU8(JSON.stringify(g)), "scene.bin": new Uint8Array(bin), "textures/cor.png": new Uint8Array(png), "license.txt": strToU8("* title:\tCoração de teste\n* source:\thttps://sketchfab.com/3d-models/x\n* author:\tAna (https://x)\n* license type:\tCC-BY-4.0 (http://y)") }));
}
const obj = `mtllib a.mtl\n${tri.map((v) => `v ${v.join(" ")}`).join("\n")}\nvt 0 0\nvt 1 0\nvt 0 1\nusemtl m\n${faces.map((f) => `f ${f.map((i, k) => `${i + 1}/${k + 1}`).join(" ")}`).join("\n")}`;
const f = (name: string, b: string | Buffer) => ({ name, mimeType: "application/octet-stream", buffer: Buffer.from(b as any) });

test("banco 3D local: importar vários formatos, ver, copiar, apagar e repor", async ({ page }) => {
  test.setTimeout(120_000);
  const fora: string[] = []; page.on("request", (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith("http://localhost:4173")) fora.push(r.url()); });
  await page.goto("./#/biblioteca"); await page.getByRole("tab", { name: "Modelos 3D" }).click();
  const banco = page.getByRole("region", { name: "Banco local de modelos 3D" }); const entrada = page.getByLabel("Ficheiros de modelos 3D");
  await expect(banco).toContainText("Ainda vazio");
  await entrada.setInputFiles([f("aorta.stl", stl), f("stent.obj", obj), f("a.mtl", "newmtl m\nKd 1 1 1\nmap_Kd cor.png"), f("cor.png", png), f("heart.zip", sketchfab()), f("draco.glb", readFileSync(new URL("./fixtures/draco.glb", import.meta.url))), f("mau.glb", "isto não é um modelo")]);
  await expect(banco).toContainText("4 modelos guardados", { timeout: 60_000 });
  await expect(banco.locator(".mb-erros li")).toHaveText(["mau.glb: não é um ficheiro .glb válido (glTF 2.0)"]);
  await expect(page.locator(".mb-mini img")).toHaveCount(4);
  expect((await page.locator(".bib-item").first().boundingBox())!.height).toBeLessThan(420);

  await page.getByRole("button", { name: /Coração de teste/ }).click();
  await expect(page.getByLabel(/Autor \/ licença/)).toHaveValue("Ana, CC-BY-4.0");
  await expect.poll(() => page.locator("model-viewer").evaluate((e: any) => e.loaded)).toBe(true);
  await page.getByRole("button", { name: "Parar rotação" }).click();
  await expect(page.getByRole("button", { name: "Rodar" })).toBeVisible();
  await page.getByRole("button", { name: "Fechar" }).click();

  await entrada.setInputFiles(f("outra-aorta.stl", stl));
  await expect(banco).toContainText("Já existiam: aorta");

  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Cópia de segurança \(4\)/ }).click()]);
  const copia = readFileSync(await dl.path()); expect(Object.keys(unzipSync(new Uint8Array(copia)))).toContain("banco3d.json");

  page.on("dialog", (d) => d.accept());
  await page.locator(".sim-card", { hasText: "Coração de teste" }).click();
  await page.getByRole("button", { name: "Remover da biblioteca" }).click();
  await expect(page.locator(".mb-mini")).toHaveCount(3);
  await entrada.setInputFiles(f("banco.zip", copia));
  await expect(banco).toContainText("1 modelo guardado");
  await page.reload(); await page.getByRole("tab", { name: "Modelos 3D" }).click();
  await expect(page.locator(".mb-mini img")).toHaveCount(4);
  await page.locator(".sim-card", { hasText: "Coração de teste" }).click();
  await expect(page.getByLabel(/Autor \/ licença/)).toHaveValue("Ana, CC-BY-4.0");
  expect(fora).toEqual([]);
});
