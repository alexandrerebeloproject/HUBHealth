// Linha temporal de análises: lê valores datados de texto livre e aplica alertas determinísticos.
export type Analito = "cr" | "k" | "na" | "hb" | "trop" | "lact" | "pcr" | "ureia" | "gli" | "leuc" | "plaq" | "inr" | "mg";
export interface Def { id: Analito; nome: string; un: string; alias: string[]; ref: [number, number] }
export const ANALITOS: Def[] = [
  { id: "cr", nome: "Creatinina", un: "mg/dL", alias: ["creatinina", "creat", "cr", "scr"], ref: [0.6, 1.2] },
  { id: "k", nome: "Potássio", un: "mmol/L", alias: ["potassio", "k+", "k"], ref: [3.5, 5.0] },
  { id: "na", nome: "Sódio", un: "mmol/L", alias: ["sodio", "na+", "na"], ref: [135, 145] },
  { id: "hb", nome: "Hemoglobina", un: "g/dL", alias: ["hemoglobina", "hgb", "hb"], ref: [12, 16] },
  { id: "trop", nome: "Troponina", un: "ng/L", alias: ["troponina", "hs-ctn", "hstni", "hstnt", "ctni", "ctnt", "trop", "tni", "tnt"], ref: [0, 14] },
  { id: "lact", nome: "Lactato", un: "mmol/L", alias: ["lactato", "lact", "lac"], ref: [0.5, 2] },
  { id: "pcr", nome: "PCR", un: "mg/dL", alias: ["pcr", "crp", "proteina c reativa"], ref: [0, 0.5] },
  { id: "ureia", nome: "Ureia", un: "mg/dL", alias: ["ureia", "bun"], ref: [15, 45] },
  { id: "gli", nome: "Glicemia", un: "mg/dL", alias: ["glicemia", "glicose", "glic", "gli"], ref: [70, 140] },
  { id: "leuc", nome: "Leucócitos", un: "×10⁹/L", alias: ["leucocitos", "leuc", "gb", "wbc"], ref: [4, 11] },
  { id: "plaq", nome: "Plaquetas", un: "×10⁹/L", alias: ["plaquetas", "plaq", "plt"], ref: [150, 400] },
  { id: "inr", nome: "INR", un: "", alias: ["inr"], ref: [0.8, 1.2] },
  { id: "mg", nome: "Magnésio", un: "mg/dL", alias: ["magnesio", "mg2+", "mg"], ref: [1.7, 2.4] },
];
export interface Ponto { t: number; analito: Analito; v: number; rotulo: string }
export interface AlertaLT { nivel: "alto" | "medio"; analito: Analito; texto: string; t: number }

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const DIA = 86_400_000;

/** Lê o início da linha como data/hora: "12/03", "12/03/2025 08:30", "2025-03-12", "D3", "dia 3", "08:30". */
export function lerTempo(linha: string, ano: number, ultimo: number | null): { t: number; rotulo: string; resto: string } | null {
  let m = /^\s*(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2})[:h](\d{2}))?/.exec(linha);
  if (m) return { t: Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0)), rotulo: m[0].trim(), resto: linha.slice(m[0].length) };
  m = /^\s*(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?(?:\s*(?:,|às)?\s*(\d{1,2})[:h](\d{2}))?/.exec(linha);
  if (m && +m[2] <= 12 && +m[1] <= 31) { const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : ano; return { t: Date.UTC(y, +m[2] - 1, +m[1], +(m[4] ?? 0), +(m[5] ?? 0)), rotulo: m[0].trim(), resto: linha.slice(m[0].length) }; }
  m = /^\s*(?:d|dia)\s*(\d{1,3})(?:\s+(\d{1,2})[:h](\d{2}))?\b/i.exec(linha);
  if (m) return { t: Date.UTC(2000, 0, 1) + (+m[1]) * DIA + (+(m[2] ?? 0)) * 3600_000 + (+(m[3] ?? 0)) * 60_000, rotulo: m[0].trim(), resto: linha.slice(m[0].length) };
  m = /^\s*(\d{1,2})[:h](\d{2})\b/.exec(linha);
  if (m && ultimo !== null) { const base = ultimo - (ultimo % DIA); let t = base + (+m[1]) * 3600_000 + (+m[2]) * 60_000; if (t < ultimo) t += DIA; return { t, rotulo: m[0].trim(), resto: linha.slice(m[0].length) }; }
  return null;
}

const ALIAS = ANALITOS.flatMap((a) => a.alias.map((x) => ({ x, id: a.id }))).sort((a, b) => b.x.length - a.x.length);
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp(`(?:^|[^a-z0-9])(${ALIAS.map((a) => escapar(a.x)).join("|")})\\s*[:=]?\\s*(-?\\d+(?:[.,]\\d+)?)`, "gi");

/** Lê texto com uma linha por momento (data no início) e devolve os pontos ordenados no tempo. */
export function lerTexto(texto: string, ano = new Date().getFullYear()): Ponto[] {
  const out: Ponto[] = []; let ultimo: number | null = null; let seq = 0;
  for (const linha of texto.split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const tm = lerTempo(linha, ano, ultimo);
    const t = tm ? tm.t : ultimo !== null ? ultimo : Date.UTC(2000, 0, 1) + seq++ * 60_000;
    if (tm) ultimo = tm.t;
    const resto = norm(tm ? tm.resto : linha);
    RE.lastIndex = 0; let m: RegExpExecArray | null;
    while ((m = RE.exec(resto))) {
      const id = ALIAS.find((a) => a.x === m![1].toLowerCase())!.id;
      let v = parseFloat(m[2].replace(",", "."));
      if (id === "cr" && v > 20) v = +(v / 88.4).toFixed(2); // µmol/L → mg/dL
      if (id === "hb" && v > 30) v = +(v / 10).toFixed(1); // g/L → g/dL
      out.push({ t, analito: id, v, rotulo: tm?.rotulo ?? "" });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export const serie = (p: Ponto[], a: Analito) => p.filter((x) => x.analito === a);

/** Alertas determinísticos (KDIGO, potássio, sódio e velocidade de correção, hemoglobina, troponina, lactato). */
export function alertas(p: Ponto[]): AlertaLT[] {
  const a: AlertaLT[] = [];
  const cr = serie(p, "cr");
  let estadio = 0; let tA = 0; let txt = "";
  cr.forEach((x, i) => {
    const ant = cr.slice(0, i);
    const em48 = ant.filter((y) => x.t - y.t <= 2 * DIA && x.t - y.t >= 0);
    const em7 = ant.filter((y) => x.t - y.t <= 7 * DIA && x.t - y.t >= 0);
    const min48 = em48.length ? Math.min(...em48.map((y) => y.v)) : null; const min7 = em7.length ? Math.min(...em7.map((y) => y.v)) : null;
    let e = 0; let r = "";
    if (min7 !== null) { const rz = x.v / min7; if (rz >= 3 || (x.v >= 4 && (min48 !== null && x.v - min48 >= 0.3 || rz >= 1.5))) { e = 3; r = `${rz.toFixed(1)}× o valor basal (${min7})`; } else if (rz >= 2) { e = 2; r = `${rz.toFixed(1)}× o valor basal (${min7})`; } else if (rz >= 1.5) { e = 1; r = `${rz.toFixed(1)}× o valor basal (${min7})`; } }
    if (!e && min48 !== null && x.v - min48 >= 0.3) { e = 1; r = `subida de ${(x.v - min48).toFixed(2)} mg/dL em ≤ 48 h`; }
    if (e > estadio) { estadio = e; tA = x.t; txt = r; }
  });
  if (estadio) a.push({ nivel: estadio >= 2 ? "alto" : "medio", analito: "cr", t: tA, texto: `Critério KDIGO de lesão renal aguda — estádio ${estadio} pela creatinina (${txt}). Confirmar com débito urinário e contexto.` });
  for (const x of serie(p, "k")) {
    if (x.v >= 6.5) a.push({ nivel: "alto", analito: "k", t: x.t, texto: `K⁺ ${x.v} mmol/L: hipercaliémia grave — ECG e tratamento imediato (ver árvore de decisão).` });
    else if (x.v >= 6) a.push({ nivel: "alto", analito: "k", t: x.t, texto: `K⁺ ${x.v} mmol/L: hipercaliémia moderada — ECG e tratamento.` });
    else if (x.v <= 2.5) a.push({ nivel: "alto", analito: "k", t: x.t, texto: `K⁺ ${x.v} mmol/L: hipocaliémia grave — risco de arritmia.` });
    else if (x.v < 3) a.push({ nivel: "medio", analito: "k", t: x.t, texto: `K⁺ ${x.v} mmol/L: hipocaliémia.` });
  }
  const na = serie(p, "na");
  na.forEach((x) => { if (x.v < 125 || x.v > 155) a.push({ nivel: "alto", analito: "na", t: x.t, texto: `Na⁺ ${x.v} mmol/L: disnatrémia grave.` }); });
  na.forEach((x, i) => {
    const ant = na.slice(0, i).filter((y) => x.t - y.t <= DIA && x.t > y.t); if (!ant.length) return;
    const d = x.v - Math.min(...ant.map((y) => y.v)); const d2 = Math.max(...ant.map((y) => y.v)) - x.v;
    if (d > 10 && Math.min(...ant.map((y) => y.v)) < 130) a.push({ nivel: "alto", analito: "na", t: x.t, texto: `Na⁺ subiu ${d} mmol/L em ≤ 24 h: correção demasiado rápida (risco de desmielinização osmótica; limite habitual 8–10/24 h).` });
    if (d2 > 10 && Math.max(...ant.map((y) => y.v)) > 150) a.push({ nivel: "alto", analito: "na", t: x.t, texto: `Na⁺ desceu ${d2} mmol/L em ≤ 24 h: correção de hipernatrémia demasiado rápida (risco de edema cerebral).` });
  });
  const hb = serie(p, "hb");
  hb.forEach((x, i) => {
    if (x.v < 7) a.push({ nivel: "alto", analito: "hb", t: x.t, texto: `Hb ${x.v} g/dL: abaixo do limiar transfusional habitual (7 g/dL; 8 g/dL se doença coronária).` });
    const ant = hb.slice(0, i).filter((y) => x.t - y.t <= DIA && x.t > y.t);
    if (ant.length && Math.max(...ant.map((y) => y.v)) - x.v >= 2) a.push({ nivel: "alto", analito: "hb", t: x.t, texto: `Hb desceu ${(Math.max(...ant.map((y) => y.v)) - x.v).toFixed(1)} g/dL em ≤ 24 h: excluir hemorragia.` });
  });
  const tr = serie(p, "trop");
  tr.forEach((x, i) => {
    if (!i) return; const y = tr[i - 1]; const h = (x.t - y.t) / 3600_000;
    if (h > 0 && h <= 6 && x.v > 14 && (x.v - y.v >= 5 || (y.v > 0 && (x.v - y.v) / y.v >= 0.5))) a.push({ nivel: "alto", analito: "trop", t: x.t, texto: `Troponina ${y.v} → ${x.v} em ${h.toFixed(h < 2 ? 1 : 0)} h: subida relevante. Interpretar com o algoritmo ESC 0h/1h ou 0h/2h do ensaio usado (valores limiar dependem do ensaio).` });
  });
  for (const x of serie(p, "lact")) if (x.v >= 4) a.push({ nivel: "alto", analito: "lact", t: x.t, texto: `Lactato ${x.v} mmol/L: hipoperfusão grave provável.` }); else if (x.v >= 2) a.push({ nivel: "medio", analito: "lact", t: x.t, texto: `Lactato ${x.v} mmol/L: elevado — reavaliar em 2 h.` });
  return a.sort((x, y) => (x.nivel === y.nivel ? x.t - y.t : x.nivel === "alto" ? -1 : 1));
}

export function resumoLT(p: Ponto[], al: AlertaLT[], fmt: (t: number) => string): string {
  const linhas = ANALITOS.filter((d) => serie(p, d.id).length).map((d) => `- ${d.nome}: ${serie(p, d.id).map((x) => `${x.v} (${fmt(x.t)})`).join(" → ")}`);
  return ["Linha temporal de análises:", ...linhas, ...(al.length ? ["Alertas:", ...al.map((x) => `- [${x.nivel}] ${x.texto}`)] : [])].join("\n");
}
