/** Peças geradas por nós (tubos, stents, próteses) e materiais que acompanham o batimento. */
import * as THREE from "three";
import { P3 } from "./estruturas";
import { GLSL_DEFORMA } from "./geometria";

export const vec = (p: P3) => new THREE.Vector3(p[0], p[1], p[2]);
export type Unif = Record<string, THREE.IUniform>;
/** Curva suave que passa pelos pontos, com pontos igualmente espaçados. */
export const curvaDe = (p: P3[]) => { const c = new THREE.CatmullRomCurve3(p.map(vec), false, "centripetal"); c.arcLengthDivisions = Math.max(200, p.length * 12); return c; };

/** Tubo com raio variável. uv.x = fração do comprimento; aC = centro de cada anel (permite insuflar e encolher). */
export function tubo(curva: THREE.Curve<THREE.Vector3>, raio: number | ((u: number, a: number) => number), seg = 64, rad = 10, u0 = 0, u1 = 1, tampas = true): THREE.BufferGeometry {
  const fr = curva.computeFrenetFrames(seg, false); const pos: number[] = [], nor: number[] = [], uv: number[] = [], cen: number[] = [], idx: number[] = []; const n = new THREE.Vector3(), c = new THREE.Vector3();
  // os referenciais são calculados na curva toda; para um troço, usamos o mais próximo
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, uc = u0 + (u1 - u0) * u; curva.getPointAt(Math.min(1, Math.max(0, uc)), c); const f = Math.min(seg, Math.round(uc * seg)); const N = fr.normals[f], B = fr.binormals[f];
    for (let j = 0; j <= rad; j++) { const a = (j / rad) * 2 * Math.PI; const r = typeof raio === "number" ? raio : raio(u, a); n.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(u, j / rad); cen.push(c.x, c.y, c.z); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  if (tampas) for (const i of [0, seg]) { const k = pos.length / 3; const p = curva.getPointAt(Math.min(1, Math.max(0, u0 + (u1 - u0) * (i / seg)))); const t = curva.getTangentAt(Math.min(1, Math.max(0, u0 + (u1 - u0) * (i / seg)))).multiplyScalar(i ? 1 : -1); pos.push(p.x, p.y, p.z); nor.push(t.x, t.y, t.z); uv.push(i / seg, 0); cen.push(p.x, p.y, p.z); for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j; if (i) idx.push(k, a, a + 1); else idx.push(k, a + 1, a); } }
  return geo(pos, nor, uv, cen, idx);
}
function geo(pos: number[], nor: number[], uv: number[], cen: number[], idx: number[]) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aC", new THREE.Float32BufferAttribute(cen, 3)); g.setIndex(idx); return g;
}
export function juntar(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], cen: number[] = [], idx: number[] = [];
  for (const g of gs) { const b = pos.length / 3; const pa = g.attributes; for (const [k, o] of [["position", pos], ["normal", nor], ["uv", uv], ["aC", cen]] as [string, number[]][]) { const arr = pa[k].array; for (let i = 0; i < arr.length; i++) o.push(arr[i]); } const ix = g.index!.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + b); g.dispose(); }
  return geo(pos, nor, uv, cen, idx);
}
/** Malha metálica em ziguezague à volta de uma curva (stent, armação da TAVI, oclusor). */
export function rede(curva: THREE.Curve<THREE.Vector3>, raio: number | ((u: number) => number), aneis: number, dentes: number, fio: number, u0 = 0, u1 = 1): THREE.BufferGeometry {
  const gs: THREE.BufferGeometry[] = []; const N = 60; const fr = curva.computeFrenetFrames(N, false); const passo = (u1 - u0) / aneis;
  for (let k = 0; k < aneis; k++) {
    const pts: THREE.Vector3[] = [], cs: THREE.Vector3[] = []; const m = dentes * 2;
    for (let i = 0; i < m; i++) { const a = (i / m) * 2 * Math.PI + (k % 2 ? Math.PI / dentes : 0); const u = Math.min(1, Math.max(0, u0 + passo * (k + 0.5 + (i % 2 ? 0.5 : -0.5)))); const c = curva.getPointAt(u); const f = Math.round(u * N); const r = typeof raio === "number" ? raio : raio((u - u0) / (u1 - u0)); cs.push(c); pts.push(c.clone().addScaledVector(fr.normals[f], Math.cos(a) * r).addScaledVector(fr.binormals[f], Math.sin(a) * r)); }
    const cc = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.15); const cen = new THREE.CatmullRomCurve3(cs, true, "catmullrom", 0.15); const s = m * 3; const g = new THREE.TubeGeometry(cc, s, fio, 4, true); const q = g.attributes.position.count; const ac = new Float32Array(q * 3);
    for (let i = 0; i < q; i++) { const u = Math.floor(i / 5) / s; const p = cen.getPoint(u % 1); ac.set([p.x, p.y, p.z], i * 3); } g.setAttribute("aC", new THREE.BufferAttribute(ac, 3)); gs.push(g);
  }
  return juntar(gs);
}

/** Material das peças esquemáticas: segue o batimento (uV, uA) e aceita insuflação (uInfl). */
export function materialPeca(partilha: Unif, cor: number, o: { emissivo?: number; brilho?: number; alfa?: number; metal?: number; rug?: number; infl?: THREE.IUniform; dupla?: boolean; semProf?: boolean } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: cor, emissive: o.emissivo ?? cor, emissiveIntensity: o.brilho ?? 0.25, metalness: o.metal ?? 0, roughness: o.rug ?? 0.4, transparent: (o.alfa ?? 1) < 1, opacity: o.alfa ?? 1, side: o.dupla ? THREE.DoubleSide : THREE.FrontSide, depthWrite: (o.alfa ?? 1) >= 1 && !o.semProf });
  const infl = o.infl;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, partilha, infl ? { uInfl: infl } : {});
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${GLSL_DEFORMA}\n${infl ? "attribute vec3 aC; uniform float uInfl;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${infl ? "transformed=mix(aC,transformed,uInfl);" : ""}\ntransformed=deforma(transformed);`);
  };
  m.customProgramCacheKey = () => `peca${infl ? 1 : 0}`;
  return m;
}
/** Impulso ou contraste que corre ao longo de um tubo (uv.x), por cima de tudo. */
export function materialCorrente(partilha: Unif, cor: number, u: Unif, frag: string, porCima = true, somar = true) {
  return new THREE.ShaderMaterial({
    uniforms: { ...partilha, ...u, uCor: { value: new THREE.Color(cor) } }, transparent: true, depthWrite: false, depthTest: !porCima, blending: somar ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `${GLSL_DEFORMA}\nvarying float vU; varying vec3 vN; varying vec3 vV; void main(){ vU=uv.x; vec4 mv=modelViewMatrix*vec4(deforma(position),1.); vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uCor; varying float vU; varying vec3 vN; varying vec3 vV; ${Object.keys(u).map((k) => `uniform float ${k};`).join(" ")}\nvoid main(){ float a=0.; ${frag}\n float f=.55+.45*abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(uCor*f,a); #include <colorspace_fragment>\n}`.replace(" #include", "\n#include"),
  });
}
