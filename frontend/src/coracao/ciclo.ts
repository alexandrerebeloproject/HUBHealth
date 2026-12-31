/** Ciclo cardíaco: durações, válvulas, pressões, volume e ECG. Valores de um adulto saudável, aproximados e didáticos. */
export type FaseId = "auricular" | "isoC" | "ejR" | "ejL" | "isoR" | "enchR" | "diastase";
export interface Fase { id: FaseId; nome: string; curto: string; sistole: boolean; texto: string; av: boolean; semi: boolean }
export const FASES: Fase[] = [
  { id: "auricular", nome: "Sístole auricular", curto: "Sístole auricular", sistole: false, av: true, semi: false, texto: "As aurículas contraem e completam o enchimento ventricular (cerca de 20 a 30 % do volume). No ECG vem logo após a onda P. Perde-se na fibrilhação auricular." },
  { id: "isoC", nome: "Contração isovolumétrica", curto: "Contração isovol.", sistole: true, av: false, semi: false, texto: "Os ventrículos começam a contrair e as válvulas mitral e tricúspide fecham (1.º som, S1). Com as quatro válvulas fechadas, a pressão sobe sem mudar o volume." },
  { id: "ejR", nome: "Ejeção rápida", curto: "Ejeção rápida", sistole: true, av: false, semi: true, texto: "A pressão ventricular ultrapassa a da aorta e a da pulmonar: abrem as válvulas semilunares e sai a maior parte do volume sistólico." },
  { id: "ejL", nome: "Ejeção lenta", curto: "Ejeção lenta", sistole: true, av: false, semi: true, texto: "A contração enfraquece (onda T no ECG) e a ejeção abranda. Volume sistólico normal: cerca de 60 a 100 ml." },
  { id: "isoR", nome: "Relaxamento isovolumétrico", curto: "Relaxamento isovol.", sistole: false, av: false, semi: false, texto: "Fecham as válvulas aórtica e pulmonar (2.º som, S2). Os ventrículos relaxam com o volume constante. Na curva da aorta vê-se a incisura dícrota." },
  { id: "enchR", nome: "Enchimento rápido", curto: "Enchimento rápido", sistole: false, av: true, semi: false, texto: "Abrem as válvulas mitral e tricúspide e entra a maior parte do sangue, de forma passiva. É aqui que pode surgir o 3.º som (S3)." },
  { id: "diastase", nome: "Diástase", curto: "Diástase", sistole: false, av: true, semi: false, texto: "O enchimento quase para, com as pressões equilibradas. É a fase que mais encurta quando a frequência sobe: há menos tempo para encher o ventrículo e para o fluxo coronário." },
];
const BASE = [0.1, 0.05, 0.1, 0.15, 0.08, 0.11]; // s, a 75/min; a diástase fica com o resto

/** Duração de cada fase (s) para uma frequência. A sístole encurta pouco; a diástole é que paga. */
export function duracoes(bpm: number): number[] {
  const T = 60 / bpm; const k = Math.min(1.1, Math.sqrt(T / 0.8)); const d = BASE.map((x) => x * k);
  let resto = T - d.reduce((a, x) => a + x, 0);
  if (resto < 0) { d[5] = Math.max(0.02, d[5] + resto); resto = 0; const s = d.reduce((a, x) => a + x, 0); if (s > T) for (let i = 0; i < d.length; i++) d[i] *= T / s; else resto = T - s; }
  return [...d, resto];
}
const suave = (u: number) => u * u * (3 - 2 * u);
const seg = (pts: number[], u: number) => { const n = pts.length - 1; const x = Math.min(n - 1e-6, Math.max(0, u) * n); const i = Math.floor(x); return pts[i] + (pts[i + 1] - pts[i]) * suave(x - i); };
const CURVAS: Record<"vol" | "pVE" | "pAo" | "pAE", Record<FaseId, number[]>> = {
  vol: { auricular: [100, 120], isoC: [120, 120], ejR: [120, 72], ejL: [72, 50], isoR: [50, 50], enchR: [50, 92], diastase: [92, 100] },
  pVE: { auricular: [6, 10, 8], isoC: [8, 80], ejR: [80, 120], ejL: [120, 98], isoR: [98, 6], enchR: [6, 3, 5], diastase: [5, 6] },
  pAo: { auricular: [82, 81], isoC: [81, 80], ejR: [80, 118], ejL: [118, 100], isoR: [100, 94, 98], enchR: [98, 92], diastase: [92, 82] },
  pAE: { auricular: [6, 11, 8], isoC: [8, 10], ejR: [10, 4], ejL: [4, 9], isoR: [9, 12], enchR: [12, 5], diastase: [5, 6] },
};
export interface Estado { fase: Fase; i: number; u: number; vol: number; pVE: number; pAo: number; pAE: number; ecg: number; V: number; A: number; av: number; semi: number; s: number }

const gauss = (x: number, c: number, w: number) => Math.exp(-((x - c) ** 2) / (2 * w * w));
/** ECG didático. s = segundos desde o início da sístole auricular; T = duração do ciclo. */
function ecgEm(s: number, d: number[], T: number): number {
  const q = d[0] - 0.015, k = Math.sqrt(T / 0.8), t = d[0] + d[1] + d[2] + d[3] * 0.55; let y = 0;
  for (const z of [s - T, s, s + T]) y += 0.14 * gauss(z, -0.045, 0.02) - 0.1 * gauss(z, q - 0.016, 0.006) + 1.05 * gauss(z, q, 0.0085) - 0.24 * gauss(z, q + 0.02, 0.008) + 0.27 * gauss(z, t, 0.034 * k);
  return y;
}
/** Estado do coração na fração t (0 a 1) do ciclo. */
export function estado(t: number, bpm: number, d = duracoes(bpm)): Estado {
  const T = 60 / bpm; const s = (((t % 1) + 1) % 1) * T; let i = 0, ac = 0;
  while (i < 6 && s >= ac + d[i]) { ac += d[i]; i++; }
  const u = d[i] > 0 ? Math.min(1, (s - ac) / d[i]) : 1; const f = FASES[i];
  const c = (k: keyof typeof CURVAS) => seg(CURVAS[k][f.id], u);
  const vol = c("vol");
  const A = f.id === "auricular" ? Math.sin(Math.PI * Math.min(1, u * 0.9)) : f.id === "isoC" ? 0.31 * (1 - u) : 0;
  const av = f.id === "isoC" ? Math.max(0, 1 - u * 3) : f.id === "enchR" ? Math.min(1, u * 4) : f.id === "diastase" ? 1 - 0.35 * Math.sin(Math.PI * u) : f.av ? 1 : 0;
  const semi = f.id === "ejR" ? Math.min(1, u * 4) : f.id === "ejL" ? Math.min(1, (1 - u) * 5) : 0;
  return { fase: f, i, u, vol, pVE: c("pVE"), pAo: c("pAo"), pAE: c("pAE"), ecg: ecgEm(s, d, T), V: (120 - vol) / 70, A, av, semi, s };
}
export function curva(bpm: number, n = 240) { const d = duracoes(bpm); return Array.from({ length: n + 1 }, (_, k) => estado(Math.min(k / n, 0.999999), bpm, d)); }
/** Instante (fração do ciclo) em que cada fase começa. */
export function inicios(bpm: number): number[] { const d = duracoes(bpm); const T = 60 / bpm; let a = 0; return d.map((x) => { const r = a / T; a += x; return r; }); }

export interface Tema { id: string; nome: string; texto: string[]; }
export const TEMAS_FISIO: Tema[] = [
  { id: "ciclo", nome: "Ciclo cardíaco", texto: ["Débito cardíaco = volume sistólico × frequência. Em repouso, cerca de 4 a 8 l/min.", "O volume sistólico depende da pré-carga (enchimento), da pós-carga (resistência à ejeção) e da contratilidade.", "Fração de ejeção = volume sistólico ÷ volume telediastólico. No exemplo: 70 ÷ 120 = 58 %."] },
  { id: "fluxo", nome: "Circulação do sangue", texto: ["Azul, sangue venoso: veias cavas → aurícula direita → tricúspide → ventrículo direito → válvula pulmonar → pulmões.", "Vermelho, sangue oxigenado: veias pulmonares → aurícula esquerda → mitral → ventrículo esquerdo → válvula aórtica → corpo.", "Os dois lados trabalham em série e ejetam o mesmo volume, mas o esquerdo gera uma pressão cerca de cinco vezes maior."] },
  { id: "eletrica", nome: "Condução elétrica", texto: ["O impulso nasce no nó sinusal, espalha-se pelas aurículas (onda P) e abranda no nó AV (segmento PR).", "Segue pelo feixe de His, ramos e Purkinje e ativa os ventrículos do endocárdio para o epicárdio e do ápex para a base (QRS).", "Referências: PR 120 a 200 ms, QRS inferior a 120 ms. A recuperação dos ventrículos é a onda T."] },
  { id: "coronaria", nome: "Circulação coronária", texto: ["O VE recebe sangue sobretudo em diástole, quando o músculo relaxa e deixa de comprimir os vasos.", "Pressão de perfusão coronária ≈ pressão diastólica da aorta − pressão telediastólica do VE.", "Por isso a taquicardia, a hipotensão diastólica e uma pressão de enchimento alta favorecem a isquemia."] },
];
