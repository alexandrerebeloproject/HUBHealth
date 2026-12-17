import { Calc, err, num, opts, Result } from "./types";

const n = (id: string, label: string, unit?: string, extra: object = {}) => ({ id, label, type: "number" as const, unit, ...extra });
const sel = (id: string, label: string, ...o: [number | string, string][]) => ({ id, label, type: "select" as const, options: opts(...o) });
const bool = (id: string, label: string) => ({ id, label, type: "bool" as const });
const r1 = (x: number) => Math.round(x * 10) / 10;

/* ---------- CHA₂DS₂-VASc (e CHA₂DS₂-VA, ESC 2024) ---------- */
export function cha2ds2vasc(v: Record<string, any>): Result {
  const idade = num(v.idade); if (idade === null) return err("Indique a idade.");
  const itens: [string, number][] = [
    ["IC / disfunção VE", v.ic ? 1 : 0], ["Hipertensão", v.has ? 1 : 0], ["Idade ≥75", idade >= 75 ? 2 : 0], ["Diabetes", v.dm ? 1 : 0],
    ["AVC/AIT/tromboembolismo", v.avc ? 2 : 0], ["Doença vascular (EAM, DAP, placa aórtica)", v.vasc ? 1 : 0], ["Idade 65–74", idade >= 65 && idade < 75 ? 1 : 0],
  ];
  const va = itens.reduce((s, [, p]) => s + p, 0); const fem = v.sexo === "F"; const score = va + (fem ? 1 : 0);
  const alto = va >= 2; const um = va === 1;
  return { score, max: 9, nivel: alto ? "Anticoagulação recomendada" : um ? "Considerar anticoagulação" : "Risco baixo", alerta: alto ? "alto" : um ? "moderado" : "baixo",
    interpretacao: `CHA₂DS₂-VASc ${score} (CHA₂DS₂-VA, sem sexo: ${va}). ESC 2024 usa CHA₂DS₂-VA: ≥2 recomenda anticoagulação, 1 considerar, 0 sem anticoagulação (FA não valvular). ESC 2020 (com sexo): homens ≥2 recomendar/1 considerar; mulheres ≥3 recomendar/2 considerar. Confirmar na guideline em vigor e excluir FA valvular (estenose mitral moderada-grave/prótese mecânica → antagonista da vitamina K).`,
    detalhe: [...itens.map(([k, p]) => `${k}: ${p}`), `Sexo feminino: ${fem ? 1 : 0}`] };
}

/* ---------- HAS-BLED ---------- */
export function hasBled(v: Record<string, any>): Result {
  const idade = num(v.idade); if (idade === null) return err("Indique a idade.");
  const itens: [string, boolean][] = [["HTA não controlada (TAS >160)", !!v.has], ["Função renal anormal (diálise, transplante, creat >2,26 mg/dL)", !!v.renal], ["Função hepática anormal (cirrose / bilirrubina >2× ou transaminases >3×)", !!v.figado],
    ["AVC prévio", !!v.avc], ["Hemorragia prévia / predisposição", !!v.hemorragia], ["INR lábil (TTR <60%)", !!v.inr], ["Idade >65", idade > 65], ["Fármacos (antiagregantes/AINE)", !!v.farmacos], ["Álcool (≥8 bebidas/semana)", !!v.alcool]];
  const score = itens.filter(([, x]) => x).length;
  return { score, max: 9, nivel: score >= 3 ? "Risco hemorrágico elevado" : "Risco hemorrágico baixo-moderado", alerta: score >= 3 ? "alto" : score === 2 ? "moderado" : "baixo",
    interpretacao: "≥3 identifica doentes que precisam de revisão e vigilância mais apertadas e correção dos fatores modificáveis (HTA, fármacos, álcool, INR). Não é motivo, por si só, para suspender a anticoagulação.",
    detalhe: itens.map(([k, x]) => `${k}: ${x ? 1 : 0}`) };
}

/* ---------- QTc ---------- */
export function qtc(v: Record<string, any>): Result {
  const qt = num(v.qt), fc = num(v.fc); if (qt === null || fc === null || fc <= 0) return err("Preencha QT (ms) e FC (bpm).");
  const rr = 60 / fc; const baz = qt / Math.sqrt(rr), fri = qt / Math.cbrt(rr), fra = qt + 154 * (1 - rr), hod = qt + 1.75 * (fc - 60);
  const lim = v.sexo === "F" ? 460 : 450; const q = Math.round(fri);
  const alto = q >= 500; const prol = q > lim;
  return { score: q, nivel: alto ? "QTc ≥500 ms — risco de torsades" : prol ? "QTc prolongado" : "QTc normal", alerta: alto ? "alto" : prol ? "moderado" : "baixo",
    interpretacao: `Valor principal = Fridericia (preferível a FC extremas). Prolongado se >${lim} ms (${v.sexo === "F" ? "mulher" : "homem"}); ≥500 ms ou aumento >60 ms face ao basal = risco elevado de torsades de pointes (rever fármacos, K⁺, Mg²⁺, Ca²⁺, bradicardia). Em QRS largo, descontar a duração do QRS excedente ou usar JT.`,
    detalhe: [`Fridericia ${Math.round(fri)} ms`, `Bazett ${Math.round(baz)} ms`, `Framingham ${Math.round(fra)} ms`, `Hodges ${Math.round(hod)} ms`, `RR ${r1(rr * 1000) } ms`] };
}

/* ---------- Risco de torsades (Tisdale) ---------- */
export function tisdale(v: Record<string, any>): Result {
  const itens: [string, number][] = [["Idade ≥68", v.idade68 ? 1 : 0], ["Sexo feminino", v.fem ? 1 : 0], ["Diurético de ansa", v.ansa ? 1 : 0], ["K⁺ sérico ≤3,5 mEq/L", v.k ? 2 : 0], ["QTc basal ≥450 ms", v.qtc450 ? 2 : 0],
    ["EAM agudo", v.eam ? 2 : 0], ["≥2 fármacos que prolongam o QT", v.dois ? 3 : 0], ["Sépsis", v.sepsis ? 3 : 0], ["Insuficiência cardíaca", v.ic ? 3 : 0], ["1 fármaco que prolonga o QT", v.um ? 3 : 0]];
  const score = itens.reduce((s, [, p]) => s + p, 0);
  const nivel = score >= 11 ? "Risco alto" : score >= 7 ? "Risco moderado" : "Risco baixo";
  return { score, max: 21, nivel, alerta: score >= 11 ? "alto" : score >= 7 ? "moderado" : "baixo",
    interpretacao: "Score de Tisdale (prolongamento do QTc em doentes internados): ≤6 baixo, 7–10 moderado, ≥11 alto. Se elevado: corrigir K⁺/Mg²⁺, rever fármacos QT-prolongadores, monitorização contínua e ECG seriados.",
    detalhe: itens.map(([k, p]) => `${k}: ${p}`) };
}

/* ---------- HEART ---------- */
export function heart(v: Record<string, any>): Result {
  const campos = ["historia", "ecg", "idade", "fatores", "troponina"]; if (campos.some((c) => num(v[c]) === null)) return err("Preencha os 5 itens.");
  const score = campos.reduce((s, c) => s + Number(v[c]), 0);
  return { score, max: 10, nivel: score <= 3 ? "Risco baixo" : score <= 6 ? "Risco intermédio" : "Risco alto", alerta: score <= 3 ? "baixo" : score <= 6 ? "moderado" : "alto",
    interpretacao: score <= 3 ? "0–3: baixo risco de evento cardíaco major a 6 semanas; considerar alta precoce se troponina seriada (hs) negativa e ECG sem alterações." : score <= 6 ? "4–6: observação e investigação adicional." : "7–10: risco alto — estratégia invasiva precoce.",
    detalhe: [`História ${v.historia}`, `ECG ${v.ecg}`, `Idade ${v.idade}`, `Fatores de risco ${v.fatores}`, `Troponina ${v.troponina}`] };
}

/* ---------- Dose máxima de contraste e Cockcroft-Gault ---------- */
export function contraste(v: Record<string, any>): Result {
  const idade = num(v.idade), peso = num(v.peso), cr = num(v.creat), usado = num(v.usado);
  if (idade === null || peso === null || cr === null || cr <= 0 || peso <= 0) return err("Preencha idade, peso e creatinina.");
  const cg = ((140 - idade) * peso) / (72 * cr) * (v.sexo === "F" ? 0.85 : 1); const macd = Math.min(300, (5 * peso) / cr);
  const ratio = usado !== null ? usado / cg : null; const risco = ratio !== null && ratio > 3.7;
  return { score: Math.round(macd), nivel: `Dose máxima ≈ ${Math.round(macd)} mL`, alerta: risco ? "alto" : cg < 30 ? "alto" : cg < 60 ? "moderado" : "baixo",
    interpretacao: `MACD de Cigarroa = 5 mL × peso / creatinina (máx. 300 mL). Cockcroft-Gault ≈ ${Math.round(cg)} mL/min.${ratio !== null ? ` Razão volume/ClCr = ${r1(ratio)} (>3,7 associa-se a nefropatia por contraste).` : ""} Hidratar, evitar nefrotóxicos, usar contraste iso/hipo-osmolar e o mínimo volume; reavaliar creatinina às 48–72 h.`,
    detalhe: [`ClCr (C-G) ${Math.round(cg)} mL/min`, ...(ratio !== null ? [`Volume/ClCr ${r1(ratio)}`] : [])] };
}

/* ---------- Débito cardíaco por Fick (VO₂ assumido) ---------- */
export function fick(v: Record<string, any>): Result {
  const hb = num(v.hb), sa = num(v.sa), sv = num(v.sv), h = num(v.altura), p = num(v.peso);
  if ([hb, sa, sv, h, p].some((x) => x === null)) return err("Preencha Hb, SaO₂, SvO₂, altura e peso.");
  if (sa! <= sv!) return err("SaO₂ tem de ser superior a SvO₂.");
  const bsa = Math.sqrt((h! * p!) / 3600); const vo2 = (num(v.vo2) ?? 125) * bsa; const dif = 1.36 * hb! * 10 * ((sa! - sv!) / 100); const dc = vo2 / dif;
  return { score: r1(dc), nivel: `Índice cardíaco ${r1(dc / bsa)} L/min/m²`, alerta: dc / bsa < 2.2 ? "alto" : "baixo",
    interpretacao: "DC = VO₂ / [1,36 × Hb × 10 × (SaO₂−SvO₂)]. O VO₂ é assumido (125 mL/min/m² por defeito), o que gera erro de ±25%; a termodiluição é preferível salvo shunt/RT grave. IC <2,2 L/min/m² sugere baixo débito.",
    detalhe: [`ASC ${r1(bsa * 100) / 100} m²`, `VO₂ ${Math.round(vo2)} mL/min`, `Dif. A-V O₂ ${r1(dif / 10)} mL/dL`] };
}

/* ---------- Hemodinâmica derivada ---------- */
export function hemodinamica(v: Record<string, any>): Result {
  const pam = num(v.pam), pvc = num(v.pvc), dc = num(v.dc), fc = num(v.fc), h = num(v.altura), p = num(v.peso), pap = num(v.papm), pcp = num(v.pcp);
  if ([pam, pvc, dc, fc, h, p].some((x) => x === null) || dc! <= 0 || fc! <= 0) return err("Preencha PAM, PVC, DC, FC, altura e peso.");
  const bsa = Math.sqrt((h! * p!) / 3600), ic = dc! / bsa, vs = (dc! * 1000) / fc!, rvs = (80 * (pam! - pvc!)) / dc!, cpo = (pam! * dc!) / 451;
  const det = [`ASC ${r1(bsa * 100) / 100} m²`, `Volume sistólico ${Math.round(vs)} mL (índice ${Math.round(vs / bsa)} mL/m²)`, `RVS ${Math.round(rvs)} dyn·s·cm⁻⁵`, `Potência cardíaca (CPO) ${r1(cpo * 100) / 100} W`];
  let extra = "";
  if (pap !== null && pcp !== null) { const rvp = (pap - pcp) / dc!; det.push(`RVP ${r1(rvp)} UW (${Math.round(rvp * 80)} dyn·s·cm⁻⁵)`, `Gradiente transpulmonar ${r1(pap - pcp)} mmHg`); extra = rvp > 2 ? " RVP >2 UW compatível com componente pré-capilar (HP)." : ""; }
  const choque = ic < 2.2 && pam! < 65;
  return { score: r1(ic), nivel: `IC ${r1(ic)} L/min/m²`, alerta: choque ? "alto" : ic < 2.2 ? "moderado" : "baixo",
    interpretacao: `RVS = 80×(PAM−PVC)/DC; RVP = (PAPm−PCP)/DC. IC <2,2 com hipotensão e sinais de hipoperfusão → choque cardiogénico (CPO <0,6 W: mau prognóstico).${extra}`, detalhe: det };
}

/* ---------- SCAI (choque cardiogénico) ---------- */
export function scai(v: Record<string, any>): Result {
  const est = v.paragem ? 5 : v.refratario ? 4 : v.hipoperfusao ? 3 : v.hipotensao ? 2 : v.risco ? 1 : 0;
  if (!est) return err("Assinale pelo menos uma situação.");
  const L = "ABCDE"[est - 1];
  const t = ["Em risco: sem sinais/sintomas de choque, mas fatores de risco (EAM extenso, IC aguda). Vigilância.", "Beginning: hipotensão/taquicardia relativa sem hipoperfusão. Observação apertada, considerar vasoativos.",
    "Classic: hipoperfusão que exige intervenção (inotrópico/vasopressor/MCS). Lactato, diurese, DC; equipa de choque.", "Deteriorating: agravamento apesar da intervenção inicial. Escalar (≥2 fármacos, MCS).", "Extremis: paragem cardíaca/RCP em curso ou colapso refratário. ECPR/ECMO em centro com equipa."];
  return { score: est, max: 5, nivel: `SCAI estádio ${L}`, alerta: est >= 4 ? "alto" : est === 3 ? "moderado" : "baixo", interpretacao: t[est - 1] };
}

/* ---------- ECG: leitura sistemática (determinística) ---------- */
export function ecgLeitura(v: Record<string, any>): Result {
  const fc = num(v.fc), pr = num(v.pr), qrs = num(v.qrs), qt = num(v.qt);
  if (fc === null || qrs === null) return err("Preencha, pelo menos, FC e duração do QRS.");
  const d: string[] = []; let nivel: string; let alerta: Result["alerta"] = "baixo";
  if (fc > 100) { if (qrs >= 120) { nivel = "Taquicardia de QRS largo"; alerta = "alto"; d.push("Assumir TV até prova em contrário; se instável → cardioversão elétrica sincronizada. Aplicar critérios de Brugada / Vereckei (aVR)."); } else { nivel = v.regular === "irregular" ? "Taquicardia de QRS estreito irregular (FA/flutter variável?)" : "Taquicardia de QRS estreito regular (TSV/flutter 2:1?)"; alerta = "moderado"; d.push(v.regular === "irregular" ? "Irregularmente irregular sem ondas P → FA; avaliar CHA₂DS₂-VASc." : "Manobras vagais/adenosina conforme estabilidade; atenção a flutter 2:1 (~150 bpm)."); } }
  else if (fc < 50) { nivel = "Bradicardia"; alerta = "moderado"; d.push("Procurar BAV avançado, pausas, causa reversível (fármacos, K⁺, isquemia inferior)."); } else nivel = "Frequência normal";
  if (v.ondaP === "ausente") d.push("Sem ondas P visíveis: FA, ritmo juncional ou fibrilhação/flutter."); 
  if (pr !== null) { if (pr > 200) d.push(`PR ${pr} ms >200: BAV de 1.º grau.`); else if (pr < 120) d.push(`PR ${pr} ms <120: pré-excitação (onda delta?) ou ritmo juncional.`); }
  if (qrs >= 120) d.push(`QRS ${qrs} ms: ${qrs >= 150 ? "largo (BRE/BRD/condução intraventricular/ritmo ventricular)" : "bloqueio de ramo ou aberrância."}`);
  if (qt !== null) { const f = qt / Math.cbrt(60 / fc); d.push(`QTc (Fridericia) ${Math.round(f)} ms${f >= 500 ? " — ≥500, risco de torsades" : ""}.`); if (f >= 500) alerta = "alto"; }
  if (v.eixo === "esquerdo") d.push("Desvio esquerdo do eixo: hemibloqueio anterior esquerdo, BRE, HVE, inferior EAM.");
  if (v.eixo === "direito") d.push("Desvio direito do eixo: HVD, EP, hemibloqueio posterior, dextrocardia, troca de elétrodos.");
  if (v.eixo === "extremo") d.push("Eixo extremo (noroeste): TV, hipercaliemia, ritmo ventricular — urgente.");
  if (v.st === "supra") { d.push("Supradesnivelamento ST: STEMI/equivalentes? Ativar via verde coronária conforme protocolo; excluir pericardite, repolarização precoce, aneurisma."); alerta = "alto"; }
  if (v.st === "infra") d.push("Infradesnivelamento ST/T invertida: isquemia subendocárdica, NSTE-ACS, HVE com strain, digoxina, hipocaliemia.");
  return { score: fc, nivel, alerta, interpretacao: "Apoio à leitura sistemática (ritmo → FC → eixo → intervalos → QRS → ST-T). Os dados são introduzidos por si; a IA não valida o traçado.", detalhe: d };
}

/* ---------- Brugada (TV vs TSV com aberrância) ---------- */
export function brugada(v: Record<string, any>): Result {
  const passos: [string, boolean][] = [["1. Ausência de complexo RS em todas as derivações precordiais", !!v.p1], ["2. Intervalo R→nadir do S >100 ms em qualquer derivação precordial", !!v.p2], ["3. Dissociação AV (ondas P independentes, captura/fusão)", !!v.p3], ["4. Critérios morfológicos de TV em V1-V2 e V6", !!v.p4]];
  const pos = passos.find(([, x]) => x);
  const vereckei = !!(v.v1 || v.v2 || v.v3);
  const tv = !!pos || vereckei;
  return { score: tv ? 1 : 0, max: 1, nivel: tv ? "Favorece TV" : "TSV com aberrância possível", alerta: tv ? "alto" : "moderado",
    interpretacao: tv ? `Critério positivo: ${pos ? pos[0] : "Vereckei (aVR)"}. Tratar como TV; instabilidade → CVE sincronizada.` : "Nenhum critério positivo (Brugada 1991 tem sensibilidade ~99% mas especificidade limitada). Na dúvida, tratar como TV, sobretudo com cardiopatia estrutural. Doentes em FA pré-excitada ou com cardiopatia: especial cautela.",
    detalhe: [...passos.map(([k, x]) => `${k}: ${x ? "sim" : "não"}`), `Vereckei aVR positivo: ${vereckei ? "sim" : "não"}`] };
}

export const CARDIO_CALCS: Calc[] = [
  { id: "cha2ds2", nome: "CHA₂DS₂-VASc", descricao: "Risco tromboembólico na FA (e versão CHA₂DS₂-VA)", calcula: cha2ds2vasc, campos: [n("idade", "Idade", "anos"), sel("sexo", "Sexo", ["M", "Masculino"], ["F", "Feminino"]),
    bool("ic", "Insuficiência cardíaca / disfunção VE"), bool("has", "Hipertensão"), bool("dm", "Diabetes"), bool("avc", "AVC / AIT / tromboembolismo prévio"), bool("vasc", "Doença vascular (EAM, DAP, placa aórtica)")] as any },
  { id: "hasbled", nome: "HAS-BLED", descricao: "Risco hemorrágico com anticoagulação", calcula: hasBled, campos: [n("idade", "Idade", "anos"), bool("has", "HTA não controlada (TAS >160)"), bool("renal", "Função renal anormal"), bool("figado", "Função hepática anormal"), bool("avc", "AVC prévio"),
    bool("hemorragia", "Hemorragia prévia / predisposição"), bool("inr", "INR lábil"), bool("farmacos", "Antiagregantes / AINE"), bool("alcool", "Álcool ≥8 bebidas/semana")] as any },
  { id: "qtc", nome: "QTc", descricao: "Fridericia, Bazett, Framingham e Hodges", calcula: qtc, campos: [n("qt", "QT medido", "ms"), n("fc", "Frequência cardíaca", "bpm"), sel("sexo", "Sexo", ["M", "Masculino"], ["F", "Feminino"])] as any },
  { id: "tisdale", nome: "Risco de torsades (Tisdale)", descricao: "Prolongamento do QTc em doentes internados", calcula: tisdale, campos: [bool("idade68", "Idade ≥68"), bool("fem", "Sexo feminino"), bool("ansa", "Diurético de ansa"), bool("k", "K⁺ ≤3,5 mEq/L"), bool("qtc450", "QTc basal ≥450 ms"),
    bool("eam", "EAM agudo"), bool("dois", "≥2 fármacos que prolongam o QT"), bool("sepsis", "Sépsis"), bool("ic", "Insuficiência cardíaca"), bool("um", "1 fármaco que prolonga o QT")] as any },
  { id: "ecg", nome: "Leitura ECG", descricao: "Checklist sistemática com sinalizações", calcula: ecgLeitura, campos: [n("fc", "Frequência ventricular", "bpm"), sel("regular", "Ritmo", ["regular", "Regular"], ["irregular", "Irregular"]), sel("ondaP", "Onda P", ["presente", "Presente antes de cada QRS"], ["ausente", "Ausente / não identificável"]),
    n("pr", "PR", "ms", { optional: true }), n("qrs", "QRS", "ms"), n("qt", "QT", "ms", { optional: true }), sel("eixo", "Eixo", ["normal", "Normal"], ["esquerdo", "Desvio esquerdo"], ["direito", "Desvio direito"], ["extremo", "Extremo (noroeste)"]),
    sel("st", "Segmento ST", ["normal", "Sem desvio"], ["supra", "Supradesnivelamento"], ["infra", "Infradesnivelamento / T invertida"])] as any },
  { id: "brugada", nome: "TV vs TSV (Brugada/Vereckei)", descricao: "Taquicardia de QRS largo regular", calcula: brugada, campos: [bool("p1", "1. Sem complexo RS em V1–V6"), bool("p2", "2. R→nadir S >100 ms em precordial"), bool("p3", "3. Dissociação AV"), bool("p4", "4. Morfologia de TV em V1-V2 e V6"),
    bool("v1", "Vereckei: onda R inicial em aVR"), bool("v2", "Vereckei: r/q inicial >40 ms em aVR"), bool("v3", "Vereckei: entalhe no ramo descendente de QRS negativo em aVR")] as any },
  { id: "heart", nome: "HEART", descricao: "Dor torácica no SU", calcula: heart, campos: [sel("historia", "História", [0, "Pouco suspeita"], [1, "Moderadamente suspeita"], [2, "Muito suspeita"]), sel("ecg", "ECG", [0, "Normal"], [1, "Alt. inespecíficas da repolarização"], [2, "Desvio ST significativo"]),
    sel("idade", "Idade", [0, "<45"], [1, "45–64"], [2, "≥65"]), sel("fatores", "Fatores de risco / aterosclerose", [0, "Nenhum"], [1, "1–2 fatores"], [2, "≥3 fatores ou doença aterosclerótica"]), sel("troponina", "Troponina", [0, "≤ limite normal"], [1, "1–3× limite"], [2, ">3× limite"])] as any },
  { id: "contraste", nome: "Contraste (dose máx.)", descricao: "MACD de Cigarroa e Cockcroft-Gault", calcula: contraste, campos: [n("idade", "Idade", "anos"), n("peso", "Peso", "kg"), n("creat", "Creatinina", "mg/dL", { step: 0.1 }), sel("sexo", "Sexo", ["M", "Masculino"], ["F", "Feminino"]), n("usado", "Contraste já usado (opcional)", "mL", { optional: true })] as any },
  { id: "fick", nome: "Débito cardíaco (Fick)", descricao: "Cateterismo direito, VO₂ assumido", calcula: fick, campos: [n("hb", "Hemoglobina", "g/dL", { step: 0.1 }), n("sa", "SaO₂ arterial", "%"), n("sv", "SvO₂ (artéria pulmonar)", "%"), n("altura", "Altura", "cm"), n("peso", "Peso", "kg"), n("vo2", "VO₂ indexado (padrão 125)", "mL/min/m²", { optional: true })] as any },
  { id: "hemo", nome: "Hemodinâmica derivada", descricao: "IC, volume sistólico, RVS, RVP, CPO", calcula: hemodinamica, campos: [n("pam", "PAM", "mmHg"), n("pvc", "PVC / AD", "mmHg"), n("dc", "Débito cardíaco", "L/min", { step: 0.1 }), n("fc", "FC", "bpm"), n("altura", "Altura", "cm"), n("peso", "Peso", "kg"),
    n("papm", "PAP média (opcional)", "mmHg", { optional: true }), n("pcp", "PCP (opcional)", "mmHg", { optional: true })] as any },
  { id: "scai", nome: "SCAI (choque)", descricao: "Estádio do choque cardiogénico", calcula: scai, campos: [bool("risco", "Em risco (EAM extenso / IC aguda, sem choque)"), bool("hipotensao", "Hipotensão/taquicardia relativa, sem hipoperfusão"), bool("hipoperfusao", "Hipoperfusão (lactato↑, oligúria, extremidades frias) que exige intervenção"),
    bool("refratario", "Agravamento apesar de inotrópico/vasopressor/MCS"), bool("paragem", "Paragem cardíaca / RCP em curso")] as any },
];

export const CARDIO_TOOLS: string[][] = [
  ["ecg", "brugada", "cha2ds2", "hasbled", "qtc", "tisdale"],
  ["qtc", "ecg", "tisdale"],
  ["contraste", "fick", "hemo", "heart"],
  ["scai", "hemo", "heart", "qtc", "ecg"],
];
