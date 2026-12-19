import { Calc, err, num, opts, Result } from "./types";

const n = (id: string, label: string, unit?: string, extra: object = {}) => ({ id, label, type: "number" as const, unit, ...extra });
const sel = (id: string, label: string, ...o: [number | string, string][]) => ({ id, label, type: "select" as const, options: opts(...o) });
const bool = (id: string, label: string) => ({ id, label, type: "bool" as const });
const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;

/* ---------- Kt/V (Daugirdas 2.ª geração) e URR ---------- */
export function ktv(v: Record<string, any>): Result {
  const pre = num(v.pre), pos = num(v.pos), t = num(v.horas), uf = num(v.uf), w = num(v.peso);
  if ([pre, pos, t, uf, w].some((x) => x === null) || pre! <= 0 || t! <= 0 || w! <= 0) return err("Preencha ureia pré e pós, duração (h), UF (L) e peso pós-diálise.");
  if (pos! >= pre!) return err("A ureia pós-diálise tem de ser inferior à pré-diálise.");
  const R = pos! / pre!; const k = -Math.log(R - 0.008 * t!) + (4 - 3.5 * R) * (uf! / w!); const urr = (1 - R) * 100;
  const ok = k >= 1.2;
  return { score: r2(k), nivel: ok ? (k >= 1.4 ? "Dose adequada (alvo atingido)" : "Dose mínima atingida (alvo 1,4)") : "Dose insuficiente", alerta: ok ? "baixo" : "alto",
    interpretacao: `spKt/V (Daugirdas II) = −ln(R − 0,008·t) + (4 − 3,5·R)·UF/W. KDOQI 2015: alvo spKt/V 1,4 por sessão (mínimo 1,2) em HD 3×/semana; URR ≥65%. Se insuficiente: rever acesso/recirculação, Qb, tempo, tamanho do dialisador e a colheita da ureia pós.`,
    detalhe: [`URR ${Math.round(urr)}%${urr >= 65 ? "" : " (<65%)"}`, `R = ${r2(R)}`] };
}

/* ---------- Ganho interdialítico e taxa de UF ---------- */
export function ultrafiltracao(v: Record<string, any>): Result {
  const seco = num(v.seco), pre = num(v.pre), horas = num(v.horas), uf = num(v.uf);
  if (seco === null || pre === null || seco <= 0) return err("Preencha o peso seco e o peso pré-diálise.");
  const ganho = pre - seco; const pct = (ganho / seco) * 100;
  const det = [`Ganho interdialítico ${r1(ganho)} kg (${r1(pct)}% do peso seco)`];
  let taxa: number | null = null;
  if (horas !== null && horas > 0) { taxa = ((uf ?? ganho) * 1000) / (seco * horas); det.push(`Taxa de UF ${r1(taxa)} mL/kg/h (UF ${r1(uf ?? ganho)} L em ${horas} h)`); }
  const alto = pct > 5 || (taxa !== null && taxa > 13); const mod = pct > 4 || ganho < 0;
  return { score: r1(pct), nivel: alto ? "Sobrecarga / UF elevada" : mod ? "Ganho elevado" : "Dentro do esperado", alerta: alto ? "alto" : mod ? "moderado" : "baixo",
    interpretacao: "Ganho interdialítico >4–5% do peso seco associa-se a mais hipertensão, edema e mortalidade; taxa de UF >13 mL/kg/h associa-se a hipotensão intradialítica e mortalidade. Considerar sessões mais longas/adicionais, restrição de sódio e líquidos, e reavaliar o peso seco (clínica, PA, edema, bioimpedância/ecografia pulmonar).",
    detalhe: det };
}

/* ---------- Dose de CRRT ---------- */
export function dosecrrt(v: Record<string, any>): Result {
  const peso = num(v.peso), q = num(v.efluente), h = num(v.horas);
  if (peso === null || q === null || peso <= 0) return err("Preencha o peso e o fluxo de efluente (mL/h).");
  const presc = q / peso; const up = h === null ? 24 : Math.min(24, Math.max(0, h)); const real = presc * (up / 24);
  const ok = real >= 20;
  return { score: r1(real), nivel: ok ? "Dose entregue adequada (≥20 mL/kg/h)" : "Dose entregue abaixo de 20 mL/kg/h", alerta: ok ? "baixo" : "alto",
    interpretacao: `Dose prescrita ${r1(presc)} mL/kg/h; tempo efetivo ${up} h/24 h → dose entregue ${r1(real)} mL/kg/h. KDIGO: dose entregue de 20–25 mL/kg/h, o que exige prescrever 25–30 mL/kg/h para compensar interrupções (alarmes, coagulação do circuito, exames). Em pré-diluição a dose efetiva é menor: ajustar.`,
    detalhe: [`Efluente ${Math.round(q)} mL/h`, `Prescrita ${r1(presc)} mL/kg/h`, `Entregue ${r1(real)} mL/kg/h`] };
}

/* ---------- CKD-EPI 2021 (creatinina) ---------- */
export function ckdepi(v: Record<string, any>): Result {
  const cr = num(v.creat), idade = num(v.idade); if (cr === null || idade === null || cr <= 0) return err("Preencha creatinina (mg/dL) e idade.");
  const f = v.sexo === "F"; const k = f ? 0.7 : 0.9, a = f ? -0.241 : -0.302;
  const e = 142 * Math.pow(Math.min(cr / k, 1), a) * Math.pow(Math.max(cr / k, 1), -1.2) * Math.pow(0.9938, idade) * (f ? 1.012 : 1);
  const g = e >= 90 ? "G1" : e >= 60 ? "G2" : e >= 45 ? "G3a" : e >= 30 ? "G3b" : e >= 15 ? "G4" : "G5";
  return { score: Math.round(e), nivel: `TFGe ${Math.round(e)} mL/min/1,73 m² — ${g}`, alerta: e < 15 ? "alto" : e < 45 ? "moderado" : "baixo",
    interpretacao: "CKD-EPI 2021 (sem raça), só válida em função renal estável; não usar em AKI, em diálise nem em CRRT. Classificação KDIGO por categorias G; completar com albuminúria (A1–A3). Para dosear fármacos, ver a TFG não indexada (Cockcroft-Gault) conforme o RCM." };
}

/* ---------- KDIGO AKI ---------- */
export function kdigoAki(v: Record<string, any>): Result {
  const base = num(v.base), atual = num(v.atual), diurese = num(v.diurese), horas = num(v.horasDiurese), subida48 = num(v.subida);
  const crit: number[] = []; const det: string[] = [];
  if (base !== null && atual !== null && base > 0) { const r = atual / base; det.push(`Creatinina ×${r2(r)} do basal`); if (r >= 3 || atual >= 4) crit.push(3); else if (r >= 2) crit.push(2); else if (r >= 1.5) crit.push(1); }
  if (subida48 !== null && subida48 >= 0.3) { crit.push(1); det.push(`Subida ≥0,3 mg/dL em 48 h (${subida48})`); }
  if (diurese !== null && horas !== null && horas > 0) { det.push(`Diurese ${r2(diurese)} mL/kg/h durante ${horas} h`); if (diurese === 0 && horas >= 12) crit.push(3); else if (diurese < 0.3 && horas >= 24) crit.push(3); else if (diurese < 0.5 && horas >= 12) crit.push(2); else if (diurese < 0.5 && horas >= 6) crit.push(1); }
  if (v.trs) { crit.push(3); det.push("Iniciou terapêutica de substituição renal"); }
  if (!crit.length) return base === null && diurese === null && subida48 === null && !v.trs ? err("Preencha creatinina e/ou diurese.") : { score: 0, max: 3, nivel: "Sem critérios KDIGO", alerta: "baixo", interpretacao: "Não cumpre critérios de AKI com os dados introduzidos (reavaliar com valores seriados).", detalhe: det };
  const st = Math.max(...crit);
  return { score: st, max: 3, nivel: `AKI KDIGO estádio ${st}`, alerta: st === 3 ? "alto" : st === 2 ? "moderado" : "baixo",
    interpretacao: "Estádio = o mais grave entre os critérios de creatinina e de diurese. Procurar causa (pré-renal, renal, pós-renal), suspender nefrotóxicos, otimizar volemia/perfusão, ajustar fármacos; indicações de TSR: hipercaliemia refratária, acidose grave, sobrecarga hídrica refratária, uremia sintomática, intoxicações dialisáveis.", detalhe: det };
}

/* ---------- Potássio ---------- */
export function potassio(v: Record<string, any>): Result {
  const k = num(v.k); if (k === null) return err("Indique o potássio sérico (mmol/L).");
  let nivel: string; let a: Result["alerta"] = "baixo"; let t = "";
  if (k < 2.5) { nivel = "Hipocaliemia grave"; a = "alto"; t = "Reposição EV monitorizada (ECG contínuo), corrigir Mg²⁺."; }
  else if (k < 3.0) { nivel = "Hipocaliemia moderada"; a = "moderado"; t = "Reposição e ECG; rever diuréticos/perdas e Mg²⁺."; }
  else if (k < 3.5) { nivel = "Hipocaliemia ligeira"; t = "Reposição oral e vigilância."; }
  else if (k <= 5.0) nivel = "Normal";
  else if (k < 6.0) { nivel = "Hipercaliemia ligeira"; a = "moderado"; t = "Rever fármacos (IECA/ARA, espironolactona, AINE), dieta; repetir e ECG."; }
  else if (k < 6.5) { nivel = "Hipercaliemia moderada"; a = "alto"; t = "ECG imediato; tratamento (cálcio se alterações, insulina+glicose, β2-agonista, resinas/captadores); considerar diálise."; }
  else { nivel = "Hipercaliemia grave"; a = "alto"; t = "Emergência: ECG, gluconato de cálcio EV se alterações, insulina+glicose, salbutamol, bicarbonato se acidose; diálise urgente se refratária."; }
  if (v.ecg && k > 5.0) { a = "alto"; t = "COM alterações no ECG: tratar como emergência (cálcio EV, estabilizar membrana) independentemente do valor. " + t; }
  return { score: r1(k), nivel, alerta: a, interpretacao: `${t} Excluir pseudo-hipercaliemia (hemólise, trombocitose, garrote) mas não atrasar o tratamento se houver alterações no ECG.` };
}

/* ---------- Cálcio corrigido ---------- */
export function calcioCorrigido(v: Record<string, any>): Result {
  const ca = num(v.ca), alb = num(v.alb); if (ca === null || alb === null) return err("Preencha cálcio total (mmol/L) e albumina (g/L).");
  const c = ca + 0.02 * (40 - alb); const nivel = c < 2.1 ? "Hipocalcemia" : c > 2.55 ? "Hipercalcemia" : "Normal";
  return { score: r2(c), nivel, alerta: c < 1.9 || c > 3 ? "alto" : nivel === "Normal" ? "baixo" : "moderado",
    interpretacao: "Cálcio corrigido = Ca total + 0,02 × (40 − albumina g/L). A fórmula é pouco fiável em doença renal avançada e em doentes críticos: preferir cálcio ionizado, sobretudo em diálise e CRRT com citrato." };
}

/* ---------- Acesso vascular ---------- */
export function acesso(v: Record<string, any>): Result {
  const vermelho: [string, boolean][] = [["Ausência de frémito/sopro na FAV", !!v.thrill], ["Mão fria, pálida, dolorosa ou com úlceras (isquemia)", !!v.isquemia], ["Eritema, calor, pus ou dor no local de punção/orifício de saída", !!v.infecao],
    ["Febre/calafrios durante ou após a diálise", !!v.febre], ["Hemorragia que não pára / hematoma em expansão", !!v.hemorragia], ["Edema do braço/face ou circulação colateral", !!v.edema], ["Cateter exteriorizado, desconectado ou com rutura", !!v.cateter]];
  const amarelo: [string, boolean][] = [["Fluxo (Qb) insuficiente / pressões venosas ou arteriais anormais", !!v.fluxo], ["Hemostase prolongada pós-punção (>20 min)", !!v.hemostase], ["Aneurisma/pseudoaneurisma ou pele fina sobre a FAV", !!v.aneurisma], ["Recirculação suspeita", !!v.recirc]];
  const a = vermelho.filter(([, x]) => x), b = amarelo.filter(([, x]) => x);
  return { score: a.length + b.length, nivel: a.length ? "Sinais de alerta — avaliar de imediato" : b.length ? "Atenção — vigiar e comunicar" : "Sem sinais de alerta", alerta: a.length ? "alto" : b.length ? "moderado" : "baixo",
    interpretacao: a.length ? "Comunicar ao nefrologista/equipa de acesso vascular; infeção de CVC com febre → hemoculturas e antibioterapia precoce; isquemia, hemorragia ou FAV sem frémito → urgência." : b.length ? "Registar, comunicar e reavaliar na próxima sessão; considerar fistulografia/ecografia." : "Manter vigilância sistemática (inspeção, palpação, auscultação) em cada sessão.",
    detalhe: [...a.map(([k]) => `(!) ${k}`), ...b.map(([k]) => `• ${k}`)] };
}

/* ---------- Peritonite em DP (ISPD) ---------- */
export function peritonite(v: Record<string, any>): Result {
  const c = [!!v.sintomas, !!v.efluente, !!v.cultura]; const k = c.filter(Boolean).length;
  return { score: k, max: 3, nivel: k >= 2 ? "Critérios de peritonite (ISPD)" : "Critérios insuficientes", alerta: k >= 2 ? "alto" : k === 1 ? "moderado" : "baixo",
    interpretacao: k >= 2 ? "≥2 de 3 critérios: iniciar antibioterapia empírica sem esperar pela cultura (intraperitoneal, esquema do protocolo local), colher efluente antes dos antibióticos, rever técnica e orifício de saída." : "Com sintomas e efluente turvo, tratar como peritonite até prova em contrário e colher efluente (contagem celular + cultura em frascos de hemocultura).",
    detalhe: ["Sintomas (dor abdominal, febre, náuseas): " + (c[0] ? "sim" : "não"), "Efluente turvo / leucócitos >100/µL com >50% polimorfonucleares: " + (c[1] ? "sim" : "não"), "Cultura do efluente positiva: " + (c[2] ? "sim" : "não")] };
}

export const DIALISE_CALCS: Calc[] = [
  { id: "ktv", nome: "Kt/V e URR", descricao: "Dose de hemodiálise (Daugirdas II)", calcula: ktv, campos: [n("pre", "Ureia pré-diálise", "mg/dL ou mmol/L"), n("pos", "Ureia pós-diálise", "mesma unidade"), n("horas", "Duração da sessão", "h", { step: 0.1 }), n("uf", "UF removida", "L", { step: 0.1 }), n("peso", "Peso pós-diálise", "kg", { step: 0.1 })] as any },
  { id: "uf", nome: "Ganho e taxa de UF", descricao: "Ganho interdialítico (% peso seco) e mL/kg/h", calcula: ultrafiltracao, campos: [n("seco", "Peso seco", "kg", { step: 0.1 }), n("pre", "Peso pré-diálise", "kg", { step: 0.1 }), n("uf", "UF prescrita (opcional; por defeito = ganho)", "L", { step: 0.1, optional: true }), n("horas", "Duração (opcional)", "h", { step: 0.1, optional: true })] as any },
  { id: "crrt", nome: "Dose de CRRT", descricao: "Dose prescrita vs entregue (KDIGO)", calcula: dosecrrt, campos: [n("peso", "Peso", "kg", { step: 0.1 }), n("efluente", "Efluente total (UF + dialisato)", "mL/h"), n("horas", "Horas efetivas de tratamento em 24 h (opcional)", "h", { step: 0.5, optional: true })] as any },
  { id: "aki", nome: "AKI (KDIGO)", descricao: "Estadiamento por creatinina e diurese", calcula: kdigoAki, campos: [n("base", "Creatinina basal", "mg/dL", { step: 0.1, optional: true }), n("atual", "Creatinina atual", "mg/dL", { step: 0.1, optional: true }), n("subida", "Subida em 48 h (opcional)", "mg/dL", { step: 0.1, optional: true }),
    n("diurese", "Diurese média", "mL/kg/h", { step: 0.1, optional: true }), n("horasDiurese", "Durante", "h", { optional: true }), bool("trs", "Iniciou terapêutica de substituição renal")] as any },
  { id: "tfg", nome: "TFGe (CKD-EPI 2021)", descricao: "Função renal estável", calcula: ckdepi, campos: [n("creat", "Creatinina", "mg/dL", { step: 0.01 }), n("idade", "Idade", "anos"), sel("sexo", "Sexo", ["M", "Masculino"], ["F", "Feminino"])] as any },
  { id: "k", nome: "Potássio", descricao: "Gravidade e atitude", calcula: potassio, campos: [n("k", "Potássio sérico", "mmol/L", { step: 0.1 }), bool("ecg", "Alterações no ECG (T apiculadas, QRS largo, ausência de P, onda sinusoidal…)")] as any },
  { id: "cac", nome: "Cálcio corrigido", descricao: "Correção pela albumina", calcula: calcioCorrigido, campos: [n("ca", "Cálcio total", "mmol/L", { step: 0.01 }), n("alb", "Albumina", "g/L")] as any },
  { id: "acesso", nome: "Vigilância do acesso", descricao: "FAV / prótese / CVC: sinais de alerta", calcula: acesso, campos: [bool("thrill", "FAV sem frémito/sopro"), bool("isquemia", "Mão fria, pálida ou dolorosa"), bool("infecao", "Eritema, calor ou pus no acesso"), bool("febre", "Febre/calafrios"), bool("hemorragia", "Hemorragia/hematoma em expansão"),
    bool("edema", "Edema do braço/face"), bool("cateter", "Cateter exteriorizado/desconectado/roto"), bool("fluxo", "Fluxo insuficiente / pressões anormais"), bool("hemostase", "Hemostase >20 min"), bool("aneurisma", "Aneurisma/pele fina"), bool("recirc", "Recirculação suspeita")] as any },
  { id: "peritonite", nome: "Peritonite (DP)", descricao: "Critérios ISPD", calcula: peritonite, campos: [bool("sintomas", "Sintomas (dor abdominal, febre, náuseas)"), bool("efluente", "Efluente turvo / leucócitos >100/µL com >50% PMN"), bool("cultura", "Cultura do efluente positiva")] as any },
];

export const DIALISE_TOOLS = ["ktv", "uf", "crrt", "aki", "k", "tfg", "cac", "acesso", "peritonite"];
