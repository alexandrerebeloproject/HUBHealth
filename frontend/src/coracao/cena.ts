/** Cena 3D do coração (three.js). Não conhece o React: recebe opções, desenha, e avisa por callbacks. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CAMADAS, Camada, ESTRUTURAS, Estrutura, LINHAS, Linha, P3, VALVULAS, porId } from "./estruturas";
import { CORTES, Corte, VISTAS, deforma, naLinha, pontosDe } from "./geometria";
import { Procedimento, Vista } from "./procedimentos";
import { Estado, estado } from "./ciclo";
import { Gota, avancar, criarGotas, lugar, TRAJETOS } from "./sangue";
import { Unif, curvaDe, juntar, materialCorrente, materialPeca, tubo, vec } from "./pecas";
import { UnifTecido, materialId, materialTecido, unifTecido } from "./tecido";
import { EfeitoVivo, criarEfeito } from "./efeitos";

export interface Opcoes {
  camadas: Camada[]; ocultas: string[]; expandir: number; expCamadas: Camada[] | null; afastadas: string[];
  corte: Corte; desvio: number; transparencia: number; legendas: "nenhuma" | "principais" | "todas"; selecionada: string | null; isolar: boolean;
  bater: boolean; bpm: number; vel: number; pausa: boolean; fluxo: boolean; eletrica: boolean; perfusao: boolean;
  proc: { p: Procedimento; passo: number; vez: number } | null;
}
export const OPCOES: Opcoes = { camadas: ["camaras", "valvulas", "papilares", "arterias", "veias", "vasos"], ocultas: [], expandir: 0, expCamadas: null, afastadas: [], corte: "nenhum", desvio: 0, transparencia: 0, legendas: "principais", selecionada: null, isolar: false, bater: false, bpm: 70, vel: 1, pausa: false, fluxo: false, eletrica: false, perfusao: false, proc: null };
export interface Rotulo { id: string; n: number; nome: string; cor: string }
export interface Avisos { selecionar(id: string | null): void; quadro?(t: number, e: Estado): void; rotulos?(r: Rotulo[]): void }

interface Peca { e: Estrutura; malhas: THREE.Mesh[]; rx: THREE.Mesh[]; u: UnifTecido; visivel: boolean; fant: number; fantAlvo: number; pos: THREE.Vector3; alvo: THREE.Vector3; plano: THREE.Plane; centro: THREE.Vector3; mats: Record<string, THREE.Material>; ancora: THREE.Vector3 | null; id: number; op: number }
export const LINHA_ESTRUTURA: Record<Linha, string> = { tce: "tce", da: "da", cx: "cx", diagonal: "diag", marginal: "marg", cd: "cd", marginal_dta: "marg_d", dp: "dp", seio: "seio", grande_veia: "gveia", aorta: "ao_asc", tbc: "tbc", tp: "tp", ape: "ape", apd: "apd", vcs: "vcs", vci: "vci", vpse: "vpse", vpie: "vpie", vpsd: "vpsd", vpid: "vpid" } as Record<Linha, string>;
const FECHADAS = new Set(["left_ventricle", "right_ventricle", "interventricular_septum", "left_cardiac_atrium", "right_cardiac_atrium", "mitral_valve", "tricuspid_valve", "pulmonary_valve", "papillary_muscle_of_heart_anterolateral", "papillary_muscle_of_heart_posteromedial", "pulmonary_artery_L", "pulmonary_artery_R", "pulmonary_trunk", "superior_vena_cava", "brachiocephalic_vein_L", "brachiocephalic_vein_R", "pulmonary_vein_L_inf", "pulmonary_vein_L_sup", "pulmonary_vein_R_inf", "pulmonary_vein_R_sup", "small_cardiac_vein"]);
const INTERNAS = new Set(["septo", "mitral", "tricuspide", "aortica", "pap_al", "pap_pm", "pap_a", "pap_m", "pap_p", "cordas"]);
const semMovimento = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

export class CenaCoracao {
  o: Opcoes = { ...OPCOES }; t = 0.6; estado: Estado = estado(0.6, 70);
  private r: THREE.WebGLRenderer; private cena = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 1, 0.5, 200); private ctl: OrbitControls;
  private pecas: Peca[] = []; private porMalha = new Map<string, Peca>(); private grupo = new THREE.Group(); private extra = new THREE.Group();
  private uV: THREE.IUniform<number> = { value: 0 }; private uA: THREE.IUniform<number> = { value: 0 }; private uEl: THREE.IUniform<number> = { value: -1 };
  private partilha: Unif; private quadro = 0; private ultimo = 0; private vivoAte = 0; private morta = false;
  private anim: { t0: number; dur: number; deDir: THREE.Vector3; paraDir: THREE.Vector3; deAlvo: THREE.Vector3; paraAlvo: THREE.Vector3; deD: number; paraD: number } | null = null;
  private alvoId = new THREE.WebGLRenderTarget(4, 4); private idSujo = true; private idEm = 0; private bufA = new Uint8Array(0); private bufB = new Uint8Array(0);
  private rot: HTMLDivElement; private svg: SVGSVGElement; private dica: HTMLDivElement; private dom = new Map<string, { el: HTMLButtonElement; li: SVGPolylineElement; pt: SVGCircleElement }>();
  private lista: { key: string; nome: string; cor: string; sel: boolean; p: () => THREE.Vector3 | null; id: string | null }[] = [];
  private gotas: Gota[] = []; private inst: THREE.InstancedMesh | null = null; private conducao: { m: THREE.Mesh; mat: THREE.ShaderMaterial }[] = [];
  private cateteres: { nome: string; cor: number; curva: THREE.CatmullRomCurve3; m: THREE.Mesh[]; ponta: THREE.Mesh; el: THREE.Mesh[]; de: number; ate: number; f: number; total: number; comp: number }[] = []; private efeitos: EfeitoVivo[] = []; private procT = 0; private chaveProc = "";
  private pr = Math.min(2, window.devicePixelRatio || 1); private prMax = this.pr; private lento = 0; private obs: ResizeObserver; private W = 1; private H = 1; private perf: EfeitoVivo | null = null; private luz: THREE.DirectionalLight; private chaveRot = "";

  constructor(private caixa: HTMLElement, private avisos: Avisos) {
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.r.setPixelRatio(this.pr); this.r.localClippingEnabled = true; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 0.95;
    this.r.domElement.className = "c3d-tela"; this.r.domElement.setAttribute("role", "img"); this.r.domElement.setAttribute("aria-label", "Modelo 3D do coração. Arraste para rodar; use a lista de estruturas para escolher com o teclado."); caixa.appendChild(this.r.domElement);
    this.partilha = { uV: this.uV, uA: this.uA, uEl: this.uEl };
    const pm = new THREE.PMREMGenerator(this.r); this.cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.cena.environmentIntensity = 0.4; pm.dispose();
    this.luz = new THREE.DirectionalLight(0xfff2e6, 2); this.cam.add(this.luz); this.luz.position.set(-4, 7, 6); const l2 = new THREE.DirectionalLight(0x86b7ff, 0.6); l2.position.set(6, -2, 2); this.cam.add(l2); this.cena.add(this.cam, this.grupo, this.extra);
    this.ctl = new OrbitControls(this.cam, this.r.domElement); Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.12, minDistance: 6, maxDistance: 90, rotateSpeed: 0.85, zoomToCursor: false }); this.ctl.addEventListener("change", () => { this.idSujo = true; this.pedir(); }); this.ctl.addEventListener("start", () => { this.anim = null; this.pedir(600); });
    this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); this.svg.setAttribute("class", "c3d-fios"); this.svg.setAttribute("aria-hidden", "true"); this.rot = document.createElement("div"); this.rot.className = "c3d-rots"; this.dica = document.createElement("div"); this.dica.className = "c3d-dica"; caixa.append(this.svg, this.rot, this.dica);
    this.colocar(VISTAS.anterior.dir, [0, 1, 0], this.distancia(1)); this.eventos(); this.obs = new ResizeObserver(() => this.redimensionar()); this.obs.observe(caixa); this.redimensionar();
  }

  // ---------- carregar
  async carregar(url = "./modelos/coracao.glb") {
    const d = new DRACOLoader().setDecoderPath("./draco/"); const g = await new GLTFLoader().setDRACOLoader(d).loadAsync(url); d.dispose(); if (this.morta) return;
    const ms = new Map<string, THREE.Mesh>(); g.scene.traverse((x) => { if ((x as THREE.Mesh).isMesh) ms.set(x.name, x as THREE.Mesh); });
    ESTRUTURAS.forEach((e, k) => {
      const tipo = ["camaras", "papilares"].includes(e.camada) ? (["ae", "ad"].includes(e.id) ? 0 : 1) : -1; const u = unifTecido(tipo);
      const p: Peca = { e, malhas: [], rx: [], u, visivel: true, fant: 0, fantAlvo: 0, pos: new THREE.Vector3(), alvo: new THREE.Vector3(), plano: new THREE.Plane(), centro: new THREE.Vector3(), mats: {}, ancora: null, id: k + 1, op: 1 };
      for (const n of e.malhas) { const m = ms.get(n); if (!m) { console.warn("Malha em falta:", n); continue; } this.preparar(p, m, n); }
      if (e.linha) { const gs = e.linha.map((l) => { const c = curvaDe(l.p); return tubo(c, l.r, Math.max(8, Math.round(c.getLength() * 7)), 9); }); const geo = juntar(gs); this.esquematica(p, geo, 0.55); }
      else if (e.camada === "pontos") { const geo = new THREE.SphereGeometry(0.2, 20, 14); geo.translate(...e.ancora!); this.esquematica(p, geo, 0.7); }
      const cx = new THREE.Box3(); p.malhas.forEach((m) => { m.geometry.computeBoundingBox(); cx.union(m.geometry.boundingBox!); }); cx.getCenter(p.centro); if (e.ancora) p.ancora = vec(e.ancora);
      this.pecas.push(p);
    });
    this.cordas(); this.fluxoInit(); this.conducaoInit(); this.aplicar(true); if (this.foco) this.focar(this.foco); this.pedir(1500);
  }
  private esquematica(p: Peca, geo: THREE.BufferGeometry, brilho: number) {
    p.mats.normal = materialPeca(this.partilha, p.e.cor, { brilho, rug: 0.35 }); const m = new THREE.Mesh(geo, p.mats.normal); const rx = materialPeca(this.partilha, p.e.cor, { brilho: 0.8, alfa: 0.42 }); rx.depthFunc = THREE.GreaterDepth; rx.depthWrite = false; const m2 = new THREE.Mesh(geo, rx); m2.renderOrder = 6;
    p.malhas.push(m); p.rx.push(m2); this.grupo.add(m, m2);
  }
  private preparar(p: Peca, m: THREE.Mesh, nome: string) {
    const g = m.geometry; virarSeInvertida(g); g.computeVertexNormals(); const pos = g.attributes.position as THREE.BufferAttribute; const musculo = p.e.camada === "camaras"; m.name = nome;
    if (musculo) { // gordura epicárdica à volta das coronárias
      const pts: number[] = []; for (const l of ["tce", "da", "cx", "cd", "dp", "seio", "marginal", "diagonal", "marginal_dta"] as Linha[]) LINHAS[l].forEach((q, i) => { if (i % 2 === 0) pts.push(...q); });
      const nn = g.attributes.normal; const a = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); let d = 1e9, b = 0; for (let k = 0; k < pts.length; k += 3) { const e = (x - pts[k]) ** 2 + (y - pts[k + 1]) ** 2 + (z - pts[k + 2]) ** 2; if (e < d) { d = e; b = k; } } /* só na face externa: o vaso fica para o lado de fora da superfície */ const fora = nn.getX(i) * (pts[b] - x) + nn.getY(i) * (pts[b + 1] - y) + nn.getZ(i) * (pts[b + 2] - z); a[i] = Math.exp(-d / 0.42) * Math.min(1, Math.max(0, fora / (Math.sqrt(d) + 1e-3) * 2.5 + 0.6)); } g.setAttribute("aGord", new THREE.BufferAttribute(a, 1));
    }
    if (p.e.camada === "valvulas") this.folhetos(p.e.id as keyof typeof VALVULAS, g);
    p.malhas.push(m); this.porMalha.set(nome, p); this.grupo.add(m);
  }
  /** Calcula para cada vértice da válvula o deslocamento de fecho e de abertura (o modelo vem semiaberto). */
  private folhetos(id: keyof typeof VALVULAS, g: THREE.BufferGeometry) {
    const v = VALVULAS[id]; const c = vec(v.c), n = vec(v.n).normalize(); const u = new THREE.Vector3(0.31, 0.52, 0.79).cross(n).normalize(), w = n.clone().cross(u); const pos = g.attributes.position as THREE.BufferAttribute; const N = 36; const q = new THREE.Vector3();
    const min = new Float32Array(N).fill(1e9), max = new Float32Array(N).fill(0); const pol: [number, number, number][] = [];
    // centro do orifício: média dos vértices mais próximos do eixo, em duas voltas
    let cx = 0, cy = 0; for (let volta = 0; volta < 3; volta++) { min.fill(1e9); max.fill(0); for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).sub(c); const x = q.dot(u) - cx, y = q.dot(w) - cy; const b = Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * N) % N; const ro = Math.hypot(x, y); min[b] = Math.min(min[b], ro); max[b] = Math.max(max[b], ro); } if (volta < 2) { let sx = 0, sy = 0, k = 0; for (let b = 0; b < N; b++) if (min[b] < 1e8) { const a = ((b + 0.5) / N) * 2 * Math.PI - Math.PI; sx += Math.cos(a) * min[b]; sy += Math.sin(a) * min[b]; k++; } cx += sx / k; cy += sy / k; } }
    for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).sub(c); const x = q.dot(u) - cx, y = q.dot(w) - cy; pol.push([Math.atan2(y, x), Math.hypot(x, y), q.dot(n)]); }
    const le = (a: Float32Array, ang: number) => { const x = ((ang + Math.PI) / (2 * Math.PI)) * N - 0.5; const i = Math.floor(x), f = x - i; const A = a[(i + N) % N], B = a[(i + 1 + N) % N]; return A + (B - A) * f; };
    // eixo da fenda (só na mitral, que fecha em linha; as outras fecham para o centro)
    let fenda = 0; if (id === "mitral") { let s2 = 0, c2 = 0; for (let b = 0; b < N; b++) { const a = ((b + 0.5) / N) * 2 * Math.PI; s2 += min[b] * Math.sin(2 * a); c2 += min[b] * Math.cos(2 * a); } fenda = Math.atan2(s2, c2) / 2; }
    const fe = new Float32Array(pos.count * 3), ab = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const [a, ro] = pol[i]; const r0 = le(min, a), r1 = le(max, a); const k = 1 - Math.min(1, Math.max(0, (ro - r0) / Math.max(0.05, (r1 - r0) * 0.85))); const s = k * k * (3 - 2 * k);
      let x = ro * Math.cos(a), y = ro * Math.sin(a); let dx = -x, dy = -y; if (id === "mitral") { const l = x * Math.cos(fenda) + y * Math.sin(fenda); dx = l * Math.cos(fenda) - x; dy = l * Math.sin(fenda) - y; }
      const F = 0.97 * s; const A = s * Math.min(0.75, Math.max(0, (r1 * 0.86) / Math.max(0.05, ro) - 1)); x *= A; y *= A;
      for (const [arr, X, Y, Z] of [[fe, dx * F, dy * F, -0.12 * v.r * s], [ab, x, y, 0]] as [Float32Array, number, number, number][]) { arr[i * 3] = u.x * X + w.x * Y + n.x * Z; arr[i * 3 + 1] = u.y * X + w.y * Y + n.y * Z; arr[i * 3 + 2] = u.z * X + w.z * Y + n.z * Z; }
    }
    g.setAttribute("aFecha", new THREE.BufferAttribute(fe, 3)); g.setAttribute("aAbre", new THREE.BufferAttribute(ab, 3)); g.userData.livre = pol.map(([a, ro], i) => ({ i, a, k: ro - le(min, a) })).filter((x) => x.k < 0.06);
  }
  /** Cordas tendinosas (o atlas não as tem): do topo dos papilares ao bordo livre dos folhetos. */
  private cordas() {
    const p = this.pecas.find((x) => x.e.id === "cordas"); if (!p) return;
    const fazer = (val: string, paps: string[], quantas: number) => {
      const V = this.pecas.find((x) => x.e.id === val)!; const g = V.malhas[0].geometry; const pos = g.attributes.position as THREE.BufferAttribute; const c = vec(VALVULAS[val as keyof typeof VALVULAS].c);
      const topos = paps.map((id) => { const P = this.pecas.find((x) => x.e.id === id)!.malhas[0].geometry.attributes.position as THREE.BufferAttribute; const l: THREE.Vector3[] = []; for (let i = 0; i < P.count; i++) l.push(new THREE.Vector3().fromBufferAttribute(P, i)); l.sort((a, b) => a.distanceTo(c) - b.distanceTo(c)); return l.slice(0, Math.max(4, Math.round(l.length * 0.06))); });
      const livres = (g.userData.livre as { i: number; a: number }[]).slice().sort((a, b) => a.a - b.a); const gs: THREE.BufferGeometry[] = [], fe: number[] = [], ab: number[] = []; const F = g.attributes.aFecha, A = g.attributes.aAbre;
      for (let k = 0; k < quantas; k++) {
        const alvoA = -Math.PI + ((k + 0.5) / quantas) * 2 * Math.PI; const v = livres.reduce((m, x) => (Math.abs(x.a - alvoA) < Math.abs(m.a - alvoA) ? x : m), livres[0]); const fim = new THREE.Vector3().fromBufferAttribute(pos, v.i);
        const T = topos.reduce((m, l) => (l[0].distanceTo(fim) < m[0].distanceTo(fim) ? l : m), topos[0]); const ini = T[k % T.length]; if (ini.distanceTo(fim) < 0.1) continue;
        const cv = new THREE.LineCurve3(ini, fim); const t = tubo(cv, (u) => 0.022 + 0.02 * Math.pow(Math.abs(u * 2 - 1), 4), 6, 5, 0, 1, false); const uv = t.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); for (const j of [0, 1, 2]) { fe.push(F.array[v.i * 3 + j] * u); ab.push(A.array[v.i * 3 + j] * u); } } gs.push(t);
      }
      const geo = juntar(gs); geo.setAttribute("aFecha", new THREE.Float32BufferAttribute(fe, 3)); geo.setAttribute("aAbre", new THREE.Float32BufferAttribute(ab, 3)); const m = new THREE.Mesh(geo); m.name = `cordas_${val}`; m.userData.valvula = V; p.malhas.push(m); this.grupo.add(m);
    };
    fazer("mitral", ["pap_al", "pap_pm"], 14); fazer("tricuspide", ["pap_a", "pap_p", "pap_m"], 14);
    const cx = new THREE.Box3(); p.malhas.forEach((m) => { m.geometry.computeBoundingBox(); cx.union(m.geometry.boundingBox!); }); cx.getCenter(p.centro);
  }
  private fluxoInit() {
    this.gotas = criarGotas(640); const g = new THREE.IcosahedronGeometry(0.11, 1); this.inst = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.35, emissiveIntensity: 1 }), this.gotas.length); this.inst.frustumCulled = false; this.inst.visible = false; this.inst.renderOrder = 1;
    this.gotas.forEach((x, i) => this.inst!.setColorAt(i, new THREE.Color(TRAJETOS[x.t].venoso ? 0x3f8cff : 0xff3b30))); this.grupo.add(this.inst);
  }
  /** Impulso luminoso no sistema de condução: cada ramo tem o seu instante de início e de fim (s após o disparo do nó sinusal). */
  private conducaoInit() {
    const T: Record<string, [number, number][]> = { no_sa: [[-0.01, 0.01]], internodais: [[0, 0.045], [0, 0.045], [0, 0.05], [0, 0.05]], no_av: [[0.045, 0.135]], his: [[0.135, 0.15]], ramo_d: [[0.15, 0.178]], ramo_e: [[0.15, 0.158], [0.158, 0.18], [0.158, 0.18]] };
    for (const [id, tempos] of Object.entries(T)) { const e = porId.get(id)!; e.linha!.forEach((l, i) => {
      const c = curvaDe(l.p); const geo = tubo(c, l.r * 1.3 + 0.02, Math.max(8, Math.round(c.getLength() * 6)), 8); const [a, b] = tempos[i];
      const mat = materialCorrente({ ...this.partilha }, 0xfff0a0, { uEl: this.uEl, uIni: { value: a }, uFim: { value: b } }, "float q=(uEl-uIni)/(uFim-uIni); float d=vU-q; a=uEl<0.?0.:.95*exp(-d*d/.03)+(q>1.?.5*exp(-(uEl-uFim)*14.):(vU<q?.45:0.));"); const m = new THREE.Mesh(geo, mat); m.renderOrder = 9; m.visible = false; this.grupo.add(m); this.conducao.push({ m, mat }); }); }
  }

  // ---------- opções
  definir(n: Partial<Opcoes>) { const a = this.o; this.o = { ...a, ...n }; if (n.bpm && n.bpm !== a.bpm) this.estado = estado(this.t, this.o.bpm); if (!this.pecas.length) return; if (!this.anim && this.o.expandir !== a.expandir && !this.o.proc) this.cam.position.sub(this.ctl.target).multiplyScalar((1 + 0.5 * this.o.expandir) / (1 + 0.5 * a.expandir)).add(this.ctl.target); this.aplicar(false); this.pedir(900); }
  private aplicar(ja: boolean) {
    const o = this.o; const proc = o.proc; const sel = o.selecionada; const base = o.corte === "nenhum" ? null : CORTES[o.corte];
    for (const p of this.pecas) {
      const e = p.e; let vis = o.camadas.includes(e.camada) && !o.ocultas.includes(e.id); let f = e.camada === "conducao" || e.camada === "pontos" ? 0 : o.transparencia; const parede = ["camaras", "vasos", "valvulas", "papilares", "veias"].includes(e.camada);
      if (proc) { const P = proc.p, passo = P.passos[proc.passo]; const op = P.opacas.includes(e.id), des = passo.destaque?.includes(e.id); vis = !P.ocultas?.includes(e.id) && !o.ocultas.includes(e.id) && (["conducao", "pontos"].includes(e.camada) ? op || !!des : e.camada === "papilares" ? false : o.camadas.includes(e.camada) || op); f = op ? (["valvulas", "vasos"].includes(e.camada) ? 0.75 : 0) : 1; }
      else {
        if (o.fluxo && parede) f = Math.max(f, e.camada === "valvulas" ? 0 : base ? 0 : 0.93);
        if (o.perfusao && parede) f = Math.max(f, 0.55);
        if (o.eletrica && !base) f = Math.max(f, e.camada === "camaras" ? 0.8 : parede || e.camada === "arterias" ? 1 : 0);
        if (e.camada !== "conducao" && e.camada !== "pontos" && !base && o.expandir < 0.15 && !o.fluxo && !o.eletrica && (o.camadas.includes("conducao") || o.camadas.includes("pontos"))) f = Math.max(f, 0.72);
        if (sel && o.selecionada !== e.id) { if (o.isolar) vis = false; else if (INTERNAS.has(sel) && !base && o.expandir < 0.3) f = Math.max(f, 0.9); }
        if (sel === e.id) { vis = true; f = Math.min(f, o.fluxo ? 0.8 : 0); }
      }
      p.visivel = vis; p.fantAlvo = f; const k = o.afastadas.includes(e.id) ? 1 : !proc && (!o.expCamadas || o.expCamadas.includes(e.camada)) ? o.expandir : 0; p.alvo.copy(vec(e.exp ?? [0, 0, 0])).multiplyScalar(k * 1.12); p.u.uSel.value = sel === e.id || proc?.p.passos[proc.passo].destaque?.includes(e.id) ? (proc ? 0.55 : 1) : 0;
      if (ja) { p.pos.copy(p.alvo); p.fant = p.fantAlvo; }
      if (base) { p.plano.normal.set(...base.n); }
    }
    this.materiais(); this.fazerProc(); this.fazerPerfusao(); if (this.inst) this.inst.visible = o.fluxo && !proc; for (const c of this.conducao) c.m.visible = o.eletrica && !proc; this.idSujo = true;
  }
  private materiais() {
    const corte = this.o.corte !== "nenhum" && !this.o.proc;
    for (const p of this.pecas) {
      const fantasma = p.fant > 0.01 || p.fantAlvo > 0.01;
      for (const m of p.malhas) {
        m.visible = p.visivel; if (["conducao", "pontos"].includes(p.e.camada)) continue; const valvula = !!m.geometry.attributes.aFecha, fechada = FECHADAS.has(m.name); const ch = `${fantasma ? 1 : 0}${corte ? 1 : 0}${valvula ? 1 : 0}${fechada ? 1 : 0}`; const u = m.userData.valvula ? { ...p.u, uValv: (m.userData.valvula as Peca).u.uValv } : p.u; const chv = ch + (m.userData.valvula ? m.name : "");
        m.material = p.mats[chv] ??= materialTecido(this.partilha, u as UnifTecido, p.e.cor, { musculo: p.e.camada === "camaras", valvula, fechada, corte, fantasma }); (m.material as THREE.Material).clippingPlanes = corte ? [p.plano] : null; m.renderOrder = fantasma ? (p.e.camada === "camaras" ? 4 : 3) : 0;
      }
      p.rx.forEach((m) => (m.visible = p.visivel));
    }
  }
  private planos() { const o = this.o; if (o.corte === "nenhum") return; const b = CORTES[o.corte]; for (const p of this.pecas) { p.plano.constant = b.d + o.desvio - p.plano.normal.dot(p.pos); p.u.uPlano.value.set(...b.n, p.plano.constant); } }

  // ---------- procedimentos
  private limparProc() { for (const c of this.cateteres) for (const m of [...c.m, c.ponta, ...c.el]) { this.extra.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.cateteres = []; this.limparEf(); }
  private limparEf() { this.efeitos.forEach((e) => e.destruir()); this.efeitos = []; for (const p of this.pecas) p.u.uLes.value.x = 0; }
  private fazerProc() {
    const pr = this.o.proc; const ch = pr ? `${pr.p.id}/${pr.passo}/${pr.vez}` : ""; if (ch === this.chaveProc) return; const antes = this.chaveProc.split("/")[0]; this.chaveProc = ch;
    if (!pr) { this.limparProc(); return; }
    if (antes !== pr.p.id) { this.limparProc(); for (const c of pr.p.cateteres) {
      const curva = curvaDe(pontosDe(c.caminho)); const comp = curva.getLength(); const seg = Math.round(comp * 9); const geo = tubo(curva, c.r, seg, 10); const total = seg * 10 * 6; const m1 = new THREE.Mesh(geo, materialPeca(this.partilha, c.cor, { brilho: 0.35 })); const mx = materialPeca(this.partilha, c.cor, { brilho: 0.7, alfa: 0.5 }); mx.depthFunc = THREE.GreaterDepth; mx.depthWrite = false; const m2 = new THREE.Mesh(geo, mx); m2.renderOrder = 7;
      const ponta = new THREE.Mesh(new THREE.SphereGeometry(Math.max(c.r * 1.25, 0.05), 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c.cor, emissiveIntensity: 0.7, roughness: 0.3 })); const el = Array.from({ length: c.eletrodos ?? 0 }, () => new THREE.Mesh(new THREE.CylinderGeometry(c.r * 1.32, c.r * 1.32, c.r * 1.7, 14), new THREE.MeshStandardMaterial({ color: 0xf2f5fa, metalness: 0.9, roughness: 0.25, emissive: 0x556070 })));
      this.extra.add(m1, m2, ponta, ...el); this.cateteres.push({ nome: c.nome, cor: c.cor, curva, m: [m1, m2], ponta, el, de: 0, ate: 0, f: 0, total, comp });
    } }
    this.limparEf(); const passo = pr.p.passos[pr.passo]; this.procT = semMovimento() ? 1e3 : 0; pr.p.cateteres.forEach((c, i) => { const x = passo.cat?.[c.id]; const k = this.cateteres[i]; k.de = x ? x[0] : 0; k.ate = x ? x[1] : 0; k.f = k.de; });
    const atraso = Object.values(passo.cat ?? {}).some(([a, b]) => a !== b) ? 2.2 : 0;
    for (const e of passo.efeitos ?? []) this.efeitos.push(criarEfeito(e, { cena: this.extra, partilha: this.partilha, raio: (l, f) => this.raioDe(l, f), colar: (p) => this.colar(p), lesao: (l, em, g) => this.lesao(l, em, g), cateter: (id) => this.cateteres[pr.p.cateteres.findIndex((c) => c.id === id)] ?? null, atraso: ["placa", "trombo", "sinal"].includes(e.t) || e.t === "bia" ? 0 : atraso, estado: () => this.estado }));
    this.vista(passo.vista, passo.zoom ?? 1, passo.alvo);
  }
  private lesao(l: Linha, em: number, grau: number) { const p = this.pecas.find((x) => x.e.id === LINHA_ESTRUTURA[l]); if (!p) return; p.u.uLesC.value.set(...naLinha(LINHAS[l], em)); p.u.uLesT.value.copy(vec(naLinha(LINHAS[l], em + 0.02))).sub(vec(naLinha(LINHAS[l], em - 0.02))).normalize(); p.u.uLes.value.set(grau, 0.42); }
  private raios = new Map<string, number>();
  private raioDe(l: Linha, f: number): number {
    const k = `${l}${Math.round(f * 40)}`; const h = this.raios.get(k); if (h) return h; const q = vec(naLinha(LINHAS[l], f)); let d = 1e9; const v = new THREE.Vector3(); const ids = l === "aorta" ? ["ao_asc", "ao_arco", "ao_desc"] : [LINHA_ESTRUTURA[l]];
    for (const p of this.pecas) if (ids.includes(p.e.id)) for (const m of p.malhas) { const a = m.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); d = Math.min(d, v.distanceToSquared(q)); } } const r = Math.sqrt(d); this.raios.set(k, r); return r;
  }
  /** Encosta um ponto à parede auricular ou venosa mais próxima. */
  private colar(p: P3): THREE.Vector3 { const q = vec(p); const v = new THREE.Vector3(), b = q.clone(); let d = 1; for (const x of this.pecas) if (["ae", "ad", "vpse", "vpie", "vpsd", "vpid"].includes(x.e.id)) for (const m of x.malhas) { const a = m.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const e = v.distanceToSquared(q); if (e < d) { d = e; b.copy(v); } } } return b; }
  private fazerPerfusao() { const q = this.o.perfusao && !this.o.proc; if (q && !this.perf) this.perf = criarEfeito({ t: "contraste", linhas: ["tce", "da", "diagonal", "cx", "marginal", "cd", "marginal_dta", "dp"] }, { cena: this.extra, partilha: this.partilha, raio: (l, f) => this.raioDe(l, f), colar: (p) => vec(p), lesao: () => {}, cateter: () => null, atraso: 0, estado: () => this.estado, coronario: true }); if (!q && this.perf) { this.perf.destruir(); this.perf = null; } }

  // ---------- câmara
  private distancia(zoom: number) { const v = Math.tan((this.cam.fov * Math.PI) / 360); return Math.max(8.6 / v, 7.2 / (v * this.cam.aspect)) / zoom; }
  private colocar(dir: P3, alvo: P3, d: number) { this.ctl.target.set(...alvo); this.cam.position.copy(vec(dir).normalize().multiplyScalar(d)).add(this.ctl.target); this.cam.lookAt(this.ctl.target); }
  /** Já houve um pedido de enquadramento? (a abertura não o pode substituir pela vista inicial) */
  enquadrada = false; private foco: string | null = null;
  vista(v: Vista | THREE.Vector3, zoom = 1, alvo: P3 = [0, 1, 0]) {
    this.enquadrada = true;
    const para = v instanceof THREE.Vector3 ? v.clone().normalize() : vec(VISTAS[v].dir).normalize(); const deDir = this.cam.position.clone().sub(this.ctl.target); const deD = deDir.length(); deDir.normalize(); if (deDir.dot(para) < -0.999) deDir.x += 0.05;
    const paraD = this.distancia(zoom) * (1 + 0.5 * (this.o.proc ? 0 : this.o.expandir)); this.anim = { t0: performance.now(), dur: semMovimento() ? 1 : 900, deDir, paraDir: para, deAlvo: this.ctl.target.clone(), paraAlvo: vec(alvo), deD, paraD }; this.pedir(1500);
  }
  zoom(k: number) { const d = this.cam.position.clone().sub(this.ctl.target); const dir = d.clone().normalize(); this.anim = { t0: performance.now(), dur: 250, deDir: dir, paraDir: dir, deAlvo: this.ctl.target.clone(), paraAlvo: this.ctl.target.clone(), deD: d.length(), paraD: Math.min(80, Math.max(7, d.length() / k)) }; this.pedir(600); }
  /** Roda até a estrutura ficar de frente. */
  focar(id: string) {
    if (!this.pecas.length) { this.foco = id; return; } // ainda a carregar: fica para o fim de carregar()
    const p = this.pecas.find((x) => x.e.id === id); if (!p) return; const cx = new THREE.Box3(); p.malhas.forEach((m) => cx.union(m.geometry.boundingBox ?? new THREE.Box3())); const tam = cx.getSize(new THREE.Vector3()).length(); const c = (p.e.ancora ? vec(p.e.ancora) : p.centro.clone()).add(p.alvo);
    const corte = this.o.corte !== "nenhum" ? CORTES[this.o.corte] : null; const dir = corte ? vec(corte.n).negate() : INTERNAS.has(id) ? new THREE.Vector3(id === "tricuspide" || id.startsWith("pap_") && !["pap_al", "pap_pm"].includes(id) ? -0.35 : 0.75, 0.15, 1) : c.clone().sub(new THREE.Vector3(-0.5, 0.2, -0.3)).setY((c.y - 0.2) * 0.35).normalize(); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    const alvo = c.clone().lerp(new THREE.Vector3(0, 0.8, 0), 0.4); this.vista(dir, Math.min(1.7, Math.max(1, 13 / (tam + 4))), alvo.toArray() as P3);
  }

  // ---------- ciclo de desenho
  pedir(ms = 0) { this.vivoAte = Math.max(this.vivoAte, performance.now() + ms); if (!this.quadro && !this.morta) { this.ultimo = performance.now(); this.quadro = requestAnimationFrame(this.passo); } }
  private get continuo() { const o = this.o; return ((o.bater || o.fluxo || o.eletrica || o.perfusao) && !o.pausa) || (!!o.proc && (this.procT < 5 || this.efeitos.some((e) => e.continuo) || this.cateteres.some((c) => c.f !== c.ate))); }
  irPara(t: number) { this.t = ((t % 1) + 1) % 1; this.estado = estado(this.t, this.o.bpm); this.avisos.quadro?.(this.t, this.estado); this.pedir(50); }
  private passo = (agora: number) => {
    this.quadro = -1; /* a desenhar: um pedir() feito daqui de dentro não pode lançar um segundo ciclo */ if (this.morta) return; const dt = Math.min(0.1, Math.max(0, (agora - this.ultimo) / 1000)); this.ultimo = agora; const o = this.o; const mov = o.bater || o.fluxo || o.eletrica || o.perfusao || this.efeitos.some((e) => e.ciclo);
    if (mov && !o.pausa) { this.t = (this.t + (dt * o.vel * o.bpm) / 60) % 1; }
    this.estado = estado(this.t, o.bpm); const e = this.estado; if (mov) this.avisos.quadro?.(this.t, e);
    this.uV.value = o.bater ? e.V : 0; this.uA.value = o.bater ? e.A : 0; const T = 60 / o.bpm; const el = e.s + 0.095; this.uEl.value = o.eletrica && !o.proc ? (el >= T ? el - T : el) : -1;
    const abre = (x: number) => 1 - 2 * x; for (const p of this.pecas) if (p.e.camada === "valvulas") p.u.uValv.value = o.bater || o.fluxo ? abre(["mitral", "tricuspide"].includes(p.e.id) ? e.av : e.semi) : o.corte === "nenhum" && !o.proc ? 0.55 : 0;
    if (this.anim) { const a = this.anim; const u = Math.min(1, (performance.now() - a.t0) / a.dur); const k = u * u * (3 - 2 * u); const d = a.deDir.clone().lerp(a.paraDir, k).normalize().multiplyScalar(a.deD + (a.paraD - a.deD) * k); this.ctl.target.copy(a.deAlvo).lerp(a.paraAlvo, k); this.cam.position.copy(this.ctl.target).add(d); this.idSujo = true; if (u >= 1) this.anim = null; }
    this.ctl.update();
    const s = semMovimento() ? 1 : 1 - Math.exp(-dt * 7); let mexe = false, trocar = false;
    for (const p of this.pecas) { if (p.pos.distanceToSquared(p.alvo) > 1e-5) { p.pos.lerp(p.alvo, s); mexe = true; } else p.pos.copy(p.alvo); const a = p.fant; if (Math.abs(p.fant - p.fantAlvo) > 0.004) { p.fant += (p.fantAlvo - p.fant) * s; mexe = true; } else p.fant = p.fantAlvo; if (a > 0.01 !== p.fant > 0.01) trocar = true; p.u.uFant.value = p.fant; for (const m of [...p.malhas, ...p.rx]) m.position.copy(p.pos); }
    if (mexe) this.idSujo = true; if (trocar) this.materiais(); this.planos();
    if (o.fluxo && this.inst?.visible) { if (!o.pausa) for (const g of this.gotas) avancar(g, e, dt * o.vel); this.porGotas(); }
    if (o.proc) this.procPasso(dt); this.perf?.passo(dt, e);
    const mais = this.continuo || !!this.anim || mexe; this.resolucao(dt, mais); this.r.setRenderTarget(null); this.r.render(this.cena, this.cam);
    const parado = !this.anim && !mexe; if (this.idSujo && (parado ? agora - this.idEm > 90 : agora - this.idEm > 450)) { this.passagemId(); this.idEm = agora; if (parado) this.idSujo = false; }
    this.legendas();
    this.quadro = this.continuo || this.anim || mexe || this.idSujo || performance.now() < this.vivoAte ? requestAnimationFrame(this.passo) : 0;
  };
  /** Resolução adaptativa: baixa se o movimento estiver lento (PC sem placa gráfica) e volta ao máximo quando a imagem para. */
  private resolucao(dt: number, emMovimento: boolean) {
    if (!emMovimento) { this.lento = 0; if (this.pr !== this.prMax && performance.now() > this.vivoAte - 300) { this.pr = this.prMax; this.r.setPixelRatio(this.pr); } return; }
    this.lento = this.lento * 0.7 + dt * 0.3; if (this.lento > 0.05 && this.pr > 0.5) { this.pr = Math.max(0.5, this.pr * 0.75); this.r.setPixelRatio(this.pr); this.lento = 0.02; }
  }
  private porGotas() { const m = new THREE.Matrix4(); const corte = this.o.corte === "nenhum" ? null : CORTES[this.o.corte]; this.gotas.forEach((g, i) => { let p = lugar(g); if (this.o.bater) p = deforma(p, this.uV.value, this.uA.value); const k = corte && p[0] * corte.n[0] + p[1] * corte.n[1] + p[2] * corte.n[2] + corte.d + this.o.desvio < -0.6 ? 0 : 1; m.makeScale(k, k, k).setPosition(p[0], p[1], p[2]); this.inst!.setMatrixAt(i, m); }); this.inst!.instanceMatrix.needsUpdate = true; }
  private procPasso(dt: number) {
    this.procT += dt; const q = Math.min(1, this.procT / 2.1); const k = q * q * (3 - 2 * q); const eixoY = new THREE.Vector3(0, 1, 0); const V = this.uV.value, A = this.uA.value;
    for (const c of this.cateteres) { c.f = q >= 1 ? c.ate : c.de + (c.ate - c.de) * k; const vis = c.f > 0.002; const n = Math.floor((c.total * c.f) / 60) * 60; for (const m of c.m) { m.visible = vis; m.geometry.setDrawRange(0, n); }
      const por = (m: THREE.Mesh, f: number) => { const p = c.curva.getPointAt(Math.min(1, Math.max(0, f))); m.position.set(...deforma(p.toArray() as P3, V, A)); return f; }; c.ponta.visible = vis; if (vis) por(c.ponta, n / c.total);
      c.el.forEach((m, i) => { const f = n / c.total - (0.28 + i * (c.el.length > 6 ? 0.34 : 0.42)) / c.comp; m.visible = vis && f > 0; if (m.visible) { por(m, f); m.quaternion.setFromUnitVectors(eixoY, c.curva.getTangentAt(f)); } }); }
    this.efeitos.forEach((e) => e.passo(dt, this.estado));
  }

  // ---------- identificar o que está à vista
  private passagemId() {
    const w = Math.max(60, Math.round(this.W / 2)), h = Math.max(60, Math.round(this.H / 2)); if (this.alvoId.width !== w || this.alvoId.height !== h) this.alvoId.setSize(w, h); const n = w * h * 4; if (this.bufA.length !== n) { this.bufA = new Uint8Array(n); this.bufB = new Uint8Array(n); }
    const corte = this.o.corte !== "nenhum" && !this.o.proc; const volta: [THREE.Mesh, THREE.Material | THREE.Material[], boolean][] = []; const ve = this.extra.visible; this.extra.visible = false; const iv = this.inst?.visible; if (this.inst) this.inst.visible = false; const cv = this.conducao.map((c) => c.m.visible); this.conducao.forEach((c) => (c.m.visible = false));
    for (const p of this.pecas) { for (const m of p.malhas) { volta.push([m, m.material, m.visible]); const valvula = !!m.geometry.attributes.aFecha; const u = m.userData.valvula ? { ...p.u, uValv: (m.userData.valvula as Peca).u.uValv } : p.u; const mat = (p.mats[`id${m.name}`] ??= materialId(this.partilha, u as UnifTecido, p.id, { valvula })); mat.clippingPlanes = corte ? [p.plano] : null; m.material = mat; } for (const m of p.rx) { volta.push([m, m.material, m.visible]); m.visible = false; } }
    const cor = new THREE.Color(); this.r.getClearColor(cor); const al = this.r.getClearAlpha(); const amb = this.cena.environment; this.cena.environment = null; this.r.setRenderTarget(this.alvoId); this.r.setClearColor(0, 0);
    const visiveis = new Map(volta.map(([m, , v]) => [m, v]));
    // 1.ª passagem: o que é opaco. 2.ª: translúcidos e estruturas vistas "através" da parede.
    for (const [q, buf] of [[0, this.bufA], [1, this.bufB]] as [number, Uint8Array][]) { for (const p of this.pecas) { const trans = p.fantAlvo > 0.35, por = ["conducao", "pontos"].includes(p.e.camada); for (const m of p.malhas) m.visible = !!visiveis.get(m) && (q ? trans || por : !trans); } this.r.clear(); this.r.render(this.cena, this.cam); this.r.readRenderTargetPixels(this.alvoId, 0, 0, w, h, buf); }
    this.r.setRenderTarget(null); this.r.setClearColor(cor, al); this.cena.environment = amb; volta.forEach(([m, mat, v]) => { m.material = mat; m.visible = v; }); this.extra.visible = ve; if (this.inst) this.inst.visible = !!iv; this.conducao.forEach((c, i) => (c.m.visible = cv[i])); this.escolherAncoras(w, h);
  }
  private emPixel(x: number, y: number): Peca | null { const w = this.alvoId.width, h = this.alvoId.height; const px = Math.round((x / this.W) * w), py = Math.round((1 - y / this.H) * h); for (const buf of [this.bufA, this.bufB]) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 1], [-2, -1]]) { const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const id = buf[(Y * w + X) * 4]; if (id) return this.pecas[id - 1] ?? null; } return null; }
  private aVista = new Map<string, number>();
  private escolherAncoras(w: number, h: number) {
    const N = this.pecas.length + 1; const soma = [0, 1].map(() => ({ n: new Float64Array(N), x: new Float64Array(N), y: new Float64Array(N) })); const bufs = [this.bufA, this.bufB];
    bufs.forEach((b, q) => { const s = soma[q]; for (let i = 0, k = 0; i < b.length; i += 4, k++) { const id = b[i]; if (id && id < N) { s.n[id]++; s.x[id] += k % w; s.y[id] += (k / w) | 0; } } });
    const melhor = [0, 1].map(() => ({ d: new Float64Array(N).fill(1e12), i: new Int32Array(N) })); bufs.forEach((b, q) => { const s = soma[q], m = melhor[q]; for (let i = 0, k = 0; i < b.length; i += 4, k++) { const id = b[i]; if (!id || id >= N) continue; const dx = (k % w) - s.x[id] / s.n[id], dy = ((k / w) | 0) - s.y[id] / s.n[id]; const d = dx * dx + dy * dy; if (d < m.d[id]) { m.d[id] = d; m.i[id] = k; } } });
    this.aVista.clear(); const ray = new THREE.Raycaster(); const plano = new THREE.Plane(); const pt = new THREE.Vector3(); const corte = this.o.corte !== "nenhum" && !this.o.proc;
    for (const p of this.pecas) {
      if (!p.visivel) continue; const q = soma[0].n[p.id] >= 10 ? 0 : 1; const n = soma[q].n[p.id]; this.aVista.set(p.e.id, n); if (["conducao", "pontos"].includes(p.e.camada)) continue; if (n < 10) { p.ancora = null; continue; }
      const k = melhor[q].i[p.id]; ray.setFromCamera(new THREE.Vector2((((k % w) + 0.5) / w) * 2 - 1, ((((k / w) | 0) + 0.5) / h) * 2 - 1), this.cam); let r: THREE.Vector3 | null = null; plano.copy(p.plano); // p.plano é do mundo
      const hs = p.malhas.flatMap((m) => { const mat = m.material as THREE.Material; const lado = mat.side; mat.side = THREE.DoubleSide; m.updateMatrixWorld(); const x = ray.intersectObject(m, false); mat.side = lado; return x; }).sort((a, b) => a.distance - b.distance);
      const ok = hs.find((x) => !corte || plano.distanceToPoint(x.point) >= -0.01); if (ok) { r = ok.point.clone(); if (corte && ok.face && ok.face.normal.dot(ray.ray.direction) > 0 && FECHADAS.has(ok.object.name) && ray.ray.intersectPlane(plano, pt)) r = pt.clone(); }
      p.ancora = r ? r.sub(p.pos) : p.ancora ?? p.centro.clone();
    }
  }

  // ---------- legendas
  private listar() {
    const o = this.o, l: typeof this.lista = []; const pr = o.proc; const passo = pr?.p.passos[pr.passo];
    for (const p of this.pecas) {
      const sel = o.selecionada === p.e.id; if (!p.visivel) continue; const v = this.aVista.get(p.e.id) ?? 0; const porCima = ["conducao", "pontos"].includes(p.e.camada); if (!porCima && v < 10) continue;
      const quer = pr ? passo!.destaque?.includes(p.e.id) || (o.legendas === "todas" && pr.p.opacas.includes(p.e.id)) : o.legendas === "todas" ? true : o.legendas === "principais" ? !!p.e.principal || o.afastadas.includes(p.e.id) || p.e.camada === "pontos" : false; if (!quer && !sel) continue; if (!pr && (o.eletrica || o.perfusao) && !sel && o.legendas !== "todas" && (o.eletrica ? p.e.camada !== "conducao" : p.e.camada !== "arterias")) continue;
      l.push({ key: p.e.id, id: p.e.id, nome: p.e.nome, sel, cor: CAMADAS.find((c) => c.id === p.e.camada)!.cor, p: () => p.ancora && p.ancora.clone().add(p.pos) });
    }
    if (pr && o.legendas !== "nenhuma") { for (const c of this.cateteres) if (c.f > 0.03) l.push({ key: `c:${c.nome}`, id: null, nome: c.nome, cor: hex(c.cor), sel: false, p: () => c.curva.getPointAt(Math.min(1, Math.max(0, c.f - 0.004))) }); this.efeitos.forEach((e, i) => { if (e.rotulo && e.ativo()) l.push({ key: `e:${i}:${e.rotulo.nome}`, id: null, nome: e.rotulo.nome, cor: hex(e.rotulo.cor), sel: false, p: () => e.rotulo!.p.clone() }); }); }
    this.lista = l;
  }
  private lados = new Map<string, number>();
  private legendas() {
    this.listar(); const { W, H } = this; const estreito = W < 640; const topo = 46, fundo = H - 58; const v = new THREE.Vector3(); const V = this.uV.value, A = this.uA.value; const itens: { k: string; x: number; y: number; n: string; cor: string; sel: boolean; id: string | null; lado: number; Y: number }[] = [];
    v.set(0, 0.5, 0).project(this.cam); const meio = ((v.x + 1) / 2) * W;
    for (const L of this.lista) { const p = L.p(); if (!p) continue; if (V || A) p.set(...deforma(p.toArray() as P3, V, A)); p.project(this.cam); if (p.z > 1) continue; const x = ((p.x + 1) / 2) * W, y = ((1 - p.y) / 2) * H; if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue; let lado = this.lados.get(L.key) ?? 0; if (!lado || Math.abs(x - meio) > 26) lado = x < meio ? -1 : 1; this.lados.set(L.key, lado); itens.push({ k: L.key, x, y, n: L.nome, cor: L.cor, sel: L.sel, id: L.id, lado, Y: y }); }
    const usados = new Set<string>(); const alt = 25, cabe = Math.max(1, Math.floor((fundo - topo) / alt));
    if (!estreito) {
      for (const l of [-1, 1]) { const meu = itens.filter((i) => i.lado === l), outro = itens.filter((i) => i.lado === -l); if (meu.length > cabe && outro.length < cabe) meu.sort((a, b) => Math.abs(a.x - meio) - Math.abs(b.x - meio)).slice(0, Math.min(meu.length - cabe, cabe - outro.length)).forEach((i) => (i.lado = -l)); }
      for (const l of [-1, 1]) { const c = itens.filter((i) => i.lado === l).sort((a, b) => a.y - b.y); let y = topo + 12; for (const i of c) { i.Y = Math.max(i.y, y); y = i.Y + alt; } y = fundo - 12; for (let k = c.length - 1; k >= 0; k--) { c[k].Y = Math.min(c[k].Y, y); y = c[k].Y - alt; } }
    }
    const ord = estreito ? itens.sort((a, b) => a.y - b.y) : itens;
    ord.forEach((i, n) => {
      if (!estreito && (i.Y < topo - 6 || i.Y > fundo + 6)) return; usados.add(i.k); let d = this.dom.get(i.k);
      if (!d) { const el = document.createElement("button"); el.type = "button"; const li = document.createElementNS("http://www.w3.org/2000/svg", "polyline"); const pt = document.createElementNS("http://www.w3.org/2000/svg", "circle"); pt.setAttribute("r", "3"); this.svg.append(li, pt); this.rot.append(el); d = { el, li, pt }; this.dom.set(i.k, d); if (i.id) el.onclick = () => this.avisos.selecionar(this.o.selecionada === i.id ? null : i.id); else el.disabled = true; }
      const cl = `c3d-rot${i.sel ? " sel" : ""}${estreito ? " num" : ""}`; if (d.el.className !== cl) d.el.className = cl; const tx = estreito ? String(n + 1) : i.n; if (d.el.textContent !== tx) d.el.textContent = tx; d.el.setAttribute("aria-label", i.n); d.el.style.setProperty("--cor", i.cor);
      if (estreito) { d.el.style.left = `${i.x}px`; d.el.style.right = "auto"; d.el.style.top = `${i.y}px`; d.li.style.display = d.pt.style.display = "none"; return; }
      d.li.style.display = d.pt.style.display = ""; d.el.style.top = `${i.Y}px`; d.el.style.left = i.lado < 0 ? "10px" : "auto"; d.el.style.right = i.lado < 0 ? "auto" : "10px"; const lw = d.el.offsetWidth; const bx = i.lado < 0 ? 10 + lw + 3 : W - 13 - lw; const jx = i.lado < 0 ? Math.min(bx + 16, i.x) : Math.max(bx - 16, i.x); d.li.setAttribute("points", `${bx},${i.Y} ${jx},${i.Y} ${i.x},${i.y}`); d.pt.setAttribute("cx", String(i.x)); d.pt.setAttribute("cy", String(i.y)); d.li.style.stroke = d.pt.style.fill = i.cor; d.li.classList.toggle("sel", i.sel);
    });
    for (const [k, d] of this.dom) if (!usados.has(k)) { d.el.remove(); d.li.remove(); d.pt.remove(); this.dom.delete(k); }
    const ch = (estreito ? "n" : "t") + ord.map((i) => i.k).join("|"); if (ch !== this.chaveRot) { this.chaveRot = ch; this.avisos.rotulos?.(estreito ? ord.map((i, n) => ({ id: i.id ?? i.k, n: n + 1, nome: i.n, cor: i.cor })) : []); }
  }

  // ---------- rato e tamanho
  private eventos() {
    const c = this.r.domElement; let ini: { x: number; y: number } | null = null; const rel = (e: PointerEvent) => { const b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    c.addEventListener("pointerdown", (e) => { ini = rel(e); this.dica.style.opacity = "0"; });
    c.addEventListener("pointerup", (e) => { const p = rel(e); if (ini && Math.hypot(p.x - ini.x, p.y - ini.y) < 6) { const q = this.emPixel(p.x, p.y); this.avisos.selecionar(q ? q.e.id : null); } ini = null; });
    c.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || e.buttons) return; const p = rel(e); const q = this.emPixel(p.x, p.y); c.style.cursor = q ? "pointer" : "grab"; this.dica.textContent = q?.e.nome ?? ""; this.dica.style.opacity = q ? "1" : "0"; this.dica.style.transform = `translate(${Math.min(p.x + 14, this.W - 190)}px, ${p.y + 16}px)`; });
    c.addEventListener("pointerleave", () => { this.dica.style.opacity = "0"; });
    c.addEventListener("webglcontextlost", (e) => e.preventDefault()); c.addEventListener("webglcontextrestored", () => this.pedir(500));
  }
  private redimensionar() { const w = Math.max(120, this.caixa.clientWidth), h = Math.max(120, this.caixa.clientHeight); if (w === this.W && h === this.H) return; const antes = this.distancia(1); this.W = w; this.H = h; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.setSize(w, h, false); this.svg.setAttribute("viewBox", `0 0 ${w} ${h}`); const k = this.distancia(1) / antes; const d = this.cam.position.clone().sub(this.ctl.target).multiplyScalar(k); this.cam.position.copy(this.ctl.target).add(d); if (this.anim) this.anim.paraD *= k; this.idSujo = true; this.pedir(200); }
  /** Imagem PNG da vista atual. */
  imagem(): string { if (this.pr !== this.prMax) { this.pr = this.prMax; this.r.setPixelRatio(this.pr); } this.r.render(this.cena, this.cam); return this.r.domElement.toDataURL("image/png"); }
  visiveis(): string[] { return [...this.aVista].filter(([, n]) => n >= 10).map(([id]) => id); }
  destruir() { this.morta = true; cancelAnimationFrame(this.quadro); this.obs.disconnect(); this.limparProc(); this.perf?.destruir(); this.ctl.dispose(); this.cena.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((y) => y.dispose()); } }); for (const p of this.pecas) Object.values(p.mats).forEach((m) => m.dispose()); this.cena.environment?.dispose(); this.alvoId.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.caixa.replaceChildren(); }
}
/** Algumas malhas do atlas vêm com as faces ao contrário (volume negativo). */
function virarSeInvertida(g: THREE.BufferGeometry) { const a = g.attributes.position.array, i = g.index?.array; if (!i) return; let v = 0; for (let k = 0; k < i.length; k += 3) { const [p, q, r] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3]; v += a[p] * (a[q + 1] * a[r + 2] - a[r + 1] * a[q + 2]) - a[p + 1] * (a[q] * a[r + 2] - a[r] * a[q + 2]) + a[p + 2] * (a[q] * a[r + 1] - a[r] * a[q + 1]); } if (v < 0) for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } }
