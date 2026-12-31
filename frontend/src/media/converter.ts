/** STL, OBJ e PLY → GLB. Carregado só quando é preciso (three.js é pesado). */
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { MTLLoader } from "three/examples/jsm/loaders/MTLLoader.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Resolver } from "./gltf";

const COR = 0xc4705f; // tom neutro para formatos sem cor própria
const texto = (b: Uint8Array) => new TextDecoder().decode(b);
const copia = (b: Uint8Array) => b.slice().buffer as ArrayBuffer;

function malha(g: THREE.BufferGeometry): THREE.Mesh {
  if (!g.getAttribute("position")?.count) throw new Error("o modelo não tem geometria");
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  const cores = !!g.getAttribute("color");
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cores ? 0xffffff : COR, vertexColors: cores, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }));
}

async function lerObj(b: Uint8Array, resolver: Resolver): Promise<THREE.Object3D> {
  const src = texto(b); const urls: string[] = []; const loader = new OBJLoader();
  const libs = [...src.matchAll(/^mtllib\s+(.+?)\s*$/gm)].map((m) => m[1]);
  let mtl = ""; for (const l of libs) { const x = await resolver(l); if (x) mtl += texto(x) + "\n"; }
  let comMtl = false;
  if (mtl) {
    comMtl = true; const mapa = new Map<string, string>();
    for (const m of mtl.matchAll(/^\s*map_Kd\s+(.+?)\s*$/gim)) {
      const nome = m[1].replace(/^(?:-\w+\s+(?:[\d.-]+\s+|on\s+|off\s+)*)+/, ""); const t = await resolver(nome);
      if (t) { const u = URL.createObjectURL(new Blob([copia(t)])); urls.push(u); mapa.set(m[1], u); }
    }
    // só a cor/textura de base; os restantes mapas são ignorados
    const limpo = mtl.split(/\r?\n/).filter((l) => !/^\s*(map_(?!Kd)\w+|bump|disp|norm|refl)\b/i.test(l)).flatMap((l) => {
      const k = l.match(/^\s*map_Kd\s+(.+?)\s*$/i); return k ? (mapa.has(k[1]) ? [`map_Kd ${mapa.get(k[1])}`] : []) : [l];
    }).join("\n");
    const man = new THREE.LoadingManager();
    const fim = new Promise<void>((r) => { man.onLoad = () => r(); });
    const mats = new MTLLoader(man).parse(limpo, ""); mats.preload(); loader.setMaterials(mats);
    if (mapa.size) await Promise.race([fim, new Promise((r) => setTimeout(r, 15000))]);
  }
  const o = loader.parse(src); let n = 0;
  o.traverse((x) => {
    const m = x as THREE.Mesh; if (!m.isMesh) return; n++;
    if (!m.geometry.getAttribute("normal")) m.geometry.computeVertexNormals();
    const trocar = (a: any) => new THREE.MeshStandardMaterial({ name: a.name, color: comMtl ? a.color : COR, map: a.map?.image ? a.map : null, transparent: a.transparent, opacity: a.opacity, vertexColors: a.vertexColors, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
    m.material = Array.isArray(m.material) ? m.material.map(trocar) : trocar(m.material);
  });
  if (!n) throw new Error("o modelo não tem superfícies");
  (o as any).__urls = urls; return o;
}

export async function converterParaGlb(ext: string, b: Uint8Array, resolver: Resolver): Promise<Uint8Array> {
  let o: THREE.Object3D;
  if (ext === "stl") {
    // as normais do STL vêm muitas vezes a zero ou por faceta: junta os vértices e recalcula-as, para o relevo se ver
    const g = new STLLoader().parse(copia(b)); g.deleteAttribute("normal"); o = malha(g.getAttribute("position")?.count ? mergeVertices(g) : g); o.rotation.x = -Math.PI / 2; // STL: eixo Z para cima
  }
  else if (ext === "ply") { const g = new PLYLoader().parse(copia(b)); if (!g.index) throw new Error("é uma nuvem de pontos, sem superfícies"); o = malha(g); }
  else if (ext === "obj") o = await lerObj(b, resolver);
  else throw new Error("formato não suportado");
  const cena = new THREE.Scene(); cena.add(o); cena.updateMatrixWorld(true);
  const cx = new THREE.Box3().setFromObject(cena).getSize(new THREE.Vector3()); const max = Math.max(cx.x, cx.y, cx.z);
  if (!(max > 0) || !isFinite(max)) throw new Error("o modelo não tem dimensões válidas");
  o.scale.multiplyScalar(1 / max); // estes formatos não têm unidades: normaliza o tamanho para a visualização
  try { return new Uint8Array((await new GLTFExporter().parseAsync(cena, { binary: true })) as ArrayBuffer); }
  finally { for (const u of (o as any).__urls ?? []) URL.revokeObjectURL(u); }
}
