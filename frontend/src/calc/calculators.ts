import { Calc, err, num, opts, Result } from "./types";
import { CARDIO_CALCS } from "./cardio";
import { DIALISE_CALCS } from "./dialise";
import { GASO_CALCS } from "./gasometria";
import { ESTAT_CALCS } from "./estatistica";

/* ---------------- NEWS2 (Royal College of Physicians, 2017) ---------------- */
export function news2(v: Record<string, any>): Result {
  const rr = num(v.fr), spo2 = num(v.spo2), sbp = num(v.tas), hr = num(v.fc), t = num(v.temp);
  if ([rr, spo2, sbp, hr, t].some((x) => x === null) || !v.consciencia) return err("Preencha FR, SpO₂, TA sistólica, FC, temperatura e nível de consciência.");
  const detalhe: string[] = []; const parts: number[] = [];
  const add = (nome: string, p: number) => { parts.push(p); detalhe.push(`${nome}: ${p}`); };
  add("FR", rr! <= 8 ? 3 : rr! <= 11 ? 1 : rr! <= 20 ? 0 : rr! <= 24 ? 2 : 3);
  const o2 = v.oxigenio === true || v.oxigenio === "true";
  let sp: number;
  if (!v.escala2) sp = spo2! <= 91 ? 3 : spo2! <= 93 ? 2 : spo2! <= 95 ? 1 : 0;
  else sp = spo2! <= 83 ? 3 : spo2! <= 85 ? 2 : spo2! <= 87 ? 1 : spo2! <= 92 ? 0 : !o2 ? 0 : spo2! <= 94 ? 1 : spo2! <= 96 ? 2 : 3;
  add(`SpO₂ (escala ${v.escala2 ? 2 : 1})`, sp);
  add("Oxigénio suplementar", o2 ? 2 : 0);
  add("TA sistólica", sbp! <= 90 ? 3 : sbp! <= 100 ? 2 : sbp! <= 110 ? 1 : sbp! <= 219 ? 0 : 3);
  add("FC", hr! <= 40 ? 3 : hr! <= 50 ? 1 : hr! <= 90 ? 0 : hr! <= 110 ? 1 : hr! <= 130 ? 2 : 3);
  add("Consciência", v.consciencia === "A" ? 0 : 3);
  add("Temperatura", t! <= 35 ? 3 : t! <= 36 ? 1 : t! <= 38 ? 0 : t! <= 39 ? 1 : 2);
  const score = parts.reduce((a, b) => a + b, 0); const red = parts.some((p, i) => p === 3 && i !== 2);
  const nivel = score >= 7 ? "Risco clínico ALTO" : score >= 5 ? "Risco clínico MÉDIO" : red ? "Baixo (mas com parâmetro isolado = 3)" : "Baixo";
  const interpretacao = score >= 7 ? "Resposta de emergência: avaliação urgente por equipa com competências de cuidados críticos; considerar transferência para nível de cuidados superior."
    : score >= 5 ? "Resposta urgente: avaliação urgente por clínico com competências em doença aguda; considerar equipa de cuidados críticos."
    : red ? "Pontuação 3 num único parâmetro: revisão urgente por clínico, mesmo com total baixo." : "Monitorização de rotina segundo protocolo (mín. 12/12 h; 4–6/6 h se total 1–4).";
  return { score, max: 20, nivel, interpretacao, detalhe, alerta: score >= 7 ? "alto" : score >= 5 || red ? "moderado" : "baixo" };
}

/* ---------------- qSOFA ---------------- */
export function qsofa(v: Record<string, any>): Result {
  const rr = num(v.fr), sbp = num(v.tas);
  if (rr === null || sbp === null) return err("Preencha FR e TA sistólica.");
  const c = [rr >= 22, sbp <= 100, v.alteracao === true];
  const score = c.filter(Boolean).length;
  return { score, max: 3, nivel: score >= 2 ? "Risco elevado" : "Risco menor", alerta: score >= 2 ? "alto" : "baixo",
    interpretacao: score >= 2 ? "≥2 pontos: maior risco de mau desfecho com infeção suspeita; investigar disfunção orgânica (SOFA) e considerar sépsis." : "<2 pontos não exclui sépsis.",
    detalhe: [`FR ≥22: ${c[0] ? 1 : 0}`, `TAS ≤100: ${c[1] ? 1 : 0}`, `Alteração do estado mental: ${c[2] ? 1 : 0}`] };
}

/* ---------------- SOFA ---------------- */
export function sofa(v: Record<string, any>): Result {
  const pf = num(v.pf), plq = num(v.plaquetas), bil = num(v.bilirrubina), map = num(v.pam), gcs = num(v.gcs), cr = num(v.creatinina), uo = num(v.diurese);
  if ([pf, plq, bil, map, gcs, cr].some((x) => x === null)) return err("Preencha PaO₂/FiO₂, plaquetas, bilirrubina, PAM, Glasgow e creatinina.");
  const vent = v.ventilado === true;
  const resp = pf! >= 400 ? 0 : pf! >= 300 ? 1 : pf! >= 200 ? 2 : pf! >= 100 ? (vent ? 3 : 2) : (vent ? 4 : 2);
  const coag = plq! >= 150 ? 0 : plq! >= 100 ? 1 : plq! >= 50 ? 2 : plq! >= 20 ? 3 : 4;
  const fig = bil! < 1.2 ? 0 : bil! < 2 ? 1 : bil! < 6 ? 2 : bil! < 12 ? 3 : 4;
  const vaso = Number(v.vasopressor ?? 0); const cv = vaso > 0 ? vaso : map! < 70 ? 1 : 0;
  const cns = gcs! >= 15 ? 0 : gcs! >= 13 ? 1 : gcs! >= 10 ? 2 : gcs! >= 6 ? 3 : 4;
  let ren = cr! < 1.2 ? 0 : cr! < 2 ? 1 : cr! < 3.5 ? 2 : cr! < 5 ? 3 : 4;
  if (uo !== null) { if (uo < 200) ren = 4; else if (uo < 500) ren = Math.max(ren, 3); }
  const parts = { Respiratório: resp, Coagulação: coag, Hepático: fig, Cardiovascular: cv, SNC: cns, Renal: ren };
  const score = Object.values(parts).reduce((a, b) => a + b, 0);
  return { score, max: 24, nivel: score >= 2 ? "Disfunção orgânica" : "Sem disfunção significativa", alerta: score >= 10 ? "alto" : score >= 2 ? "moderado" : "baixo",
    interpretacao: "Um aumento agudo ≥2 pontos relativamente à linha de base, com infeção suspeita, define sépsis (Sepsis-3). Quanto maior o valor, maior a disfunção; reavalie a evolução às 24/48 h.",
    detalhe: Object.entries(parts).map(([k, p]) => `${k}: ${p}`) };
}

/* ---------------- CURB-65 ---------------- */
export function curb65(v: Record<string, any>): Result {
  const rr = num(v.fr), sys = num(v.tas), dia = num(v.tad), age = num(v.idade), urea = num(v.ureia);
  if ([rr, sys, dia, age, urea].some((x) => x === null)) return err("Preencha ureia, FR, TA sistólica e diastólica e idade.");
  const c = [v.confusao === true, urea! > 7, rr! >= 30, sys! < 90 || dia! <= 60, age! >= 65];
  const score = c.filter(Boolean).length;
  return { score, max: 5, nivel: score <= 1 ? "Baixo risco" : score === 2 ? "Risco intermédio" : "Alto risco", alerta: score <= 1 ? "baixo" : score === 2 ? "moderado" : "alto",
    interpretacao: score <= 1 ? "Considerar tratamento em ambulatório (se o contexto clínico e social o permitir)." : score === 2 ? "Considerar internamento / observação hospitalar." : "Pneumonia grave: internamento; considerar cuidados intensivos se 4–5.",
    detalhe: [`Confusão: ${c[0] ? 1 : 0}`, `Ureia >7 mmol/L: ${c[1] ? 1 : 0}`, `FR ≥30: ${c[2] ? 1 : 0}`, `TA <90/≤60: ${c[3] ? 1 : 0}`, `Idade ≥65: ${c[4] ? 1 : 0}`] };
}

/* ---------------- Wells (embolia pulmonar) ---------------- */
export function wellsPE(v: Record<string, any>): Result {
  const items: [string, boolean, number][] = [
    ["Sinais clínicos de TVP", v.tvp === true, 3], ["EP é o diagnóstico mais provável", v.ep_provavel === true, 3], ["FC >100", v.fc100 === true, 1.5],
    ["Imobilização ≥3 dias ou cirurgia nas últimas 4 semanas", v.imobilizacao === true, 1.5], ["TEV/EP prévio", v.previo === true, 1.5], ["Hemoptise", v.hemoptise === true, 1], ["Neoplasia ativa", v.neoplasia === true, 1],
  ];
  const score = items.reduce((a, [, on, p]) => a + (on ? p : 0), 0);
  const tier = score > 6 ? "Probabilidade alta" : score >= 2 ? "Probabilidade moderada" : "Probabilidade baixa";
  return { score, max: 12.5, nivel: `${tier} · ${score > 4 ? "EP provável" : "EP improvável"} (2 níveis)`, alerta: score > 6 ? "alto" : score >= 2 ? "moderado" : "baixo",
    interpretacao: score > 4 ? "EP provável: imagiologia (angio-TC) sem D-dímeros prévios; considerar anticoagulação enquanto aguarda." : "EP improvável: D-dímeros; se negativos, EP excluída.",
    detalhe: items.map(([n, on, p]) => `${n}: ${on ? p : 0}`) };
}

/* ---------------- Glasgow ---------------- */
export function glasgow(v: Record<string, any>): Result {
  const e = num(v.ocular), vb = num(v.verbal), m = num(v.motora);
  if ([e, vb, m].some((x) => x === null)) return err("Preencha as três respostas.");
  const score = e! + vb! + m!;
  return { score, max: 15, nivel: score <= 8 ? "Grave" : score <= 12 ? "Moderado" : "Ligeiro", alerta: score <= 8 ? "alto" : score <= 12 ? "moderado" : "baixo",
    interpretacao: score <= 8 ? "≤8: considerar proteção da via aérea." : "Reavaliar seriadamente; registar componentes (O/V/M), não só o total.", detalhe: [`O${e} V${vb} M${m}`] };
}

/* ---------------- Braden ---------------- */
export function braden(v: Record<string, any>): Result {
  const k = ["perceção", "humidade", "atividade", "mobilidade", "nutricao", "friccao"]; const vals = k.map((x) => num(v[x]));
  if (vals.some((x) => x === null)) return err("Preencha as seis subescalas.");
  const score = (vals as number[]).reduce((a, b) => a + b, 0);
  const nivel = score <= 9 ? "Risco muito elevado" : score <= 12 ? "Risco elevado" : score <= 14 ? "Risco moderado" : score <= 18 ? "Risco baixo" : "Sem risco";
  return { score, max: 23, nivel, alerta: score <= 12 ? "alto" : score <= 18 ? "moderado" : "baixo",
    interpretacao: score <= 18 ? "Implementar plano de prevenção de úlceras por pressão: reposicionamento, superfícies de redistribuição, cuidados com a pele e nutrição." : "Reavaliar periodicamente e se o estado clínico mudar." };
}

/* ---------------- Morse (quedas) ---------------- */
export function morse(v: Record<string, any>): Result {
  const k = ["historia", "diagnostico", "auxiliar", "iv", "marcha", "mental"]; const vals = k.map((x) => num(v[x]));
  if (vals.some((x) => x === null)) return err("Preencha os seis itens.");
  const score = (vals as number[]).reduce((a, b) => a + b, 0);
  return { score, max: 125, nivel: score >= 45 ? "Risco elevado" : score >= 25 ? "Risco baixo-moderado" : "Sem risco", alerta: score >= 45 ? "alto" : score >= 25 ? "moderado" : "baixo",
    interpretacao: score >= 45 ? "Aplicar medidas de prevenção de quedas de alto risco (sinalização, acompanhamento na marcha, cama baixa, revisão de fármacos)." : score >= 25 ? "Medidas padrão de prevenção de quedas." : "Cuidados básicos; reavaliar se o estado mudar." };
}

/* ---------------- Dor (NRS) ---------------- */
export function dor(v: Record<string, any>): Result {
  const s = num(v.nrs); if (s === null || s < 0 || s > 10) return err("Indique um valor de 0 a 10.");
  return { score: s, max: 10, nivel: s === 0 ? "Sem dor" : s <= 3 ? "Dor ligeira" : s <= 6 ? "Dor moderada" : "Dor intensa", alerta: s >= 7 ? "alto" : s >= 4 ? "moderado" : "baixo",
    interpretacao: s >= 4 ? "Dor moderada a intensa: tratar segundo protocolo analgésico da instituição e reavaliar a resposta." : "Reavaliar regularmente." };
}

const sel = (id: string, label: string, ...o: [number | string, string][]) => ({ id, label, type: "select" as const, options: opts(...o) });
const bool = (id: string, label: string) => ({ id, label, type: "bool" as const });
const n = (id: string, label: string, unit?: string, extra: object = {}) => ({ id, label, type: "number" as const, unit, ...extra });

export const CALCS: Calc[] = [
  { id: "news2", nome: "NEWS2", descricao: "Deterioração clínica aguda (RCP 2017)", calcula: news2, campos: [
    n("fr", "Frequência respiratória", "cpm"), n("spo2", "SpO₂", "%"), bool("escala2", "Escala 2 de SpO₂ (alvo 88–92%, insuf. respiratória hipercápnica)"), bool("oxigenio", "Oxigénio suplementar"),
    n("tas", "TA sistólica", "mmHg"), n("fc", "Frequência cardíaca", "bpm"), sel("consciencia", "Consciência", ["A", "Alerta"], ["C", "Confusão nova / V / P / U"]), n("temp", "Temperatura", "°C", { step: 0.1 })] as any },
  { id: "qsofa", nome: "qSOFA", descricao: "Rastreio rápido de sépsis", calcula: qsofa, campos: [n("fr", "Frequência respiratória", "cpm"), n("tas", "TA sistólica", "mmHg"), bool("alteracao", "Alteração do estado mental (Glasgow <15)")] as any },
  { id: "sofa", nome: "SOFA", descricao: "Disfunção orgânica (6 sistemas)", calcula: sofa, campos: [
    n("pf", "PaO₂/FiO₂", "mmHg"), bool("ventilado", "Em suporte ventilatório"), n("plaquetas", "Plaquetas", "×10³/µL"), n("bilirrubina", "Bilirrubina", "mg/dL", { step: 0.1 }), n("pam", "PAM", "mmHg"),
    sel("vasopressor", "Vasopressor", [0, "Nenhum"], [2, "Dobutamina (qualquer dose) ou dopamina ≤5"], [3, "Dopamina >5, adrenalina ≤0,1 ou noradrenalina ≤0,1 µg/kg/min"], [4, "Dopamina >15, adrenalina >0,1 ou noradrenalina >0,1"]),
    n("gcs", "Glasgow", "3–15"), n("creatinina", "Creatinina", "mg/dL", { step: 0.1 }), n("diurese", "Diurese 24 h (opcional)", "mL", { optional: true })] as any },
  { id: "curb65", nome: "CURB-65", descricao: "Gravidade da pneumonia adquirida na comunidade", calcula: curb65, campos: [
    bool("confusao", "Confusão de novo"), n("ureia", "Ureia", "mmol/L", { step: 0.1 }), n("fr", "FR", "cpm"), n("tas", "TA sistólica", "mmHg"), n("tad", "TA diastólica", "mmHg"), n("idade", "Idade", "anos")] as any },
  { id: "wells", nome: "Wells (EP)", descricao: "Probabilidade pré-teste de embolia pulmonar", calcula: wellsPE, campos: [
    bool("tvp", "Sinais clínicos de TVP"), bool("ep_provavel", "EP é o diagnóstico mais provável"), bool("fc100", "FC >100"), bool("imobilizacao", "Imobilização ≥3 dias / cirurgia <4 sem"),
    bool("previo", "TEV/EP prévio"), bool("hemoptise", "Hemoptise"), bool("neoplasia", "Neoplasia ativa")] as any },
  { id: "glasgow", nome: "Glasgow (GCS)", descricao: "Nível de consciência", calcula: glasgow, campos: [
    sel("ocular", "Abertura ocular", [4, "Espontânea"], [3, "À voz"], [2, "À dor"], [1, "Nenhuma"]),
    sel("verbal", "Resposta verbal", [5, "Orientada"], [4, "Confusa"], [3, "Palavras inapropriadas"], [2, "Sons incompreensíveis"], [1, "Nenhuma"]),
    sel("motora", "Resposta motora", [6, "Obedece"], [5, "Localiza a dor"], [4, "Retirada"], [3, "Flexão anormal"], [2, "Extensão"], [1, "Nenhuma"])] as any },
  { id: "braden", nome: "Braden", descricao: "Risco de úlcera por pressão", calcula: braden, campos: [
    sel("perceção", "Perceção sensorial", [1, "Completamente limitada"], [2, "Muito limitada"], [3, "Ligeiramente limitada"], [4, "Sem limitação"]),
    sel("humidade", "Humidade", [1, "Constantemente húmida"], [2, "Muito húmida"], [3, "Ocasionalmente húmida"], [4, "Raramente húmida"]),
    sel("atividade", "Atividade", [1, "Acamado"], [2, "Sentado"], [3, "Anda ocasionalmente"], [4, "Anda frequentemente"]),
    sel("mobilidade", "Mobilidade", [1, "Completamente imóvel"], [2, "Muito limitada"], [3, "Ligeiramente limitada"], [4, "Sem limitações"]),
    sel("nutricao", "Nutrição", [1, "Muito pobre"], [2, "Provavelmente inadequada"], [3, "Adequada"], [4, "Excelente"]),
    sel("friccao", "Fricção e forças de deslizamento", [1, "Problema"], [2, "Problema potencial"], [3, "Sem problema aparente"])] as any },
  { id: "morse", nome: "Morse", descricao: "Risco de queda", calcula: morse, campos: [
    sel("historia", "Historial de quedas", [0, "Não"], [25, "Sim"]), sel("diagnostico", "Diagnóstico secundário", [0, "Não"], [15, "Sim"]),
    sel("auxiliar", "Auxiliar de marcha", [0, "Nenhum / acamado / ajuda de enfermeiro"], [15, "Muletas / bengala / andarilho"], [30, "Apoia-se no mobiliário"]),
    sel("iv", "Terapêutica endovenosa / cateter", [0, "Não"], [20, "Sim"]), sel("marcha", "Marcha", [0, "Normal / acamado / cadeira de rodas"], [10, "Fraca"], [20, "Comprometida"]),
    sel("mental", "Estado mental", [0, "Orienta-se quanto à sua capacidade"], [15, "Esquece limitações / sobrestima-se"])] as any },
  { id: "dor", nome: "Dor (NRS)", descricao: "Escala numérica 0–10", calcula: dor, campos: [n("nrs", "Intensidade da dor", "0–10", { min: 0, max: 10 })] as any },
];
export const calcById = (id: string) => [...CALCS, ...CARDIO_CALCS, ...DIALISE_CALCS, ...GASO_CALCS, ...ESTAT_CALCS].find((c) => c.id === id)!;
