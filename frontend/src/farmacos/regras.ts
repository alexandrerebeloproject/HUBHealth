// Verificador local de fármacos: lista curada e NÃO exaustiva (QT, interações clássicas, ajuste renal).
// Nada sai do computador. Serve para lembrar riscos frequentes, não para substituir o RCM nem o farmacêutico.

export type Classe = "qt" | "qt_poss" | "hiperk" | "seroton" | "hemorragia" | "nefrotox" | "bradi" | "sedativo" | "cyp3a4_inib" | "cyp3a4_sub" | "hipok";
export interface Farmaco { id: string; nome: string; alias: string[]; classes: Classe[]; renal?: { tfg: number; texto: string }[] }

export const FARMACOS: Farmaco[] = [
  { id: "amiodarona", nome: "Amiodarona", alias: ["cordarone"], classes: ["qt", "bradi", "cyp3a4_inib"] },
  { id: "sotalol", nome: "Sotalol", alias: [], classes: ["qt", "bradi"], renal: [{ tfg: 40, texto: "Sotalol: aumentar intervalo entre doses se TFG < 60; evitar/contraindicado se TFG < 40 (conforme RCM)." }] },
  { id: "flecainida", nome: "Flecainida", alias: ["tambocor"], classes: ["qt_poss"], renal: [{ tfg: 35, texto: "Flecainida: reduzir dose se TFG < 35 e monitorizar níveis/ECG." }] },
  { id: "haloperidol", nome: "Haloperidol", alias: ["haldol"], classes: ["qt", "sedativo"] },
  { id: "quetiapina", nome: "Quetiapina", alias: [], classes: ["qt_poss", "sedativo"] },
  { id: "citalopram", nome: "Citalopram", alias: [], classes: ["qt", "seroton"] },
  { id: "escitalopram", nome: "Escitalopram", alias: [], classes: ["qt", "seroton"] },
  { id: "sertralina", nome: "Sertralina", alias: [], classes: ["seroton"] },
  { id: "fluoxetina", nome: "Fluoxetina", alias: [], classes: ["seroton"] },
  { id: "trazodona", nome: "Trazodona", alias: [], classes: ["qt_poss", "seroton", "sedativo"] },
  { id: "tramadol", nome: "Tramadol", alias: ["tramal"], classes: ["seroton", "sedativo"], renal: [{ tfg: 30, texto: "Tramadol: se TFG < 30, aumentar intervalo (máx. 200 mg/dia); evitar libertação prolongada." }] },
  { id: "linezolida", nome: "Linezolida", alias: [], classes: ["seroton"] },
  { id: "ondansetrom", nome: "Ondansetrom", alias: ["ondansetron", "zofran"], classes: ["qt", "seroton"] },
  { id: "domperidona", nome: "Domperidona", alias: ["motilium"], classes: ["qt", "cyp3a4_sub"] },
  { id: "metoclopramida", nome: "Metoclopramida", alias: [], classes: ["qt_poss"], renal: [{ tfg: 15, texto: "Metoclopramida: reduzir dose (≈ 50 %) se TFG < 60; ≈ 25 % se < 15 / diálise." }] },
  { id: "azitromicina", nome: "Azitromicina", alias: [], classes: ["qt"] },
  { id: "claritromicina", nome: "Claritromicina", alias: [], classes: ["qt", "cyp3a4_inib"], renal: [{ tfg: 30, texto: "Claritromicina: reduzir a dose para metade se TFG < 30." }] },
  { id: "eritromicina", nome: "Eritromicina", alias: [], classes: ["qt", "cyp3a4_inib"] },
  { id: "levofloxacina", nome: "Levofloxacina", alias: [], classes: ["qt"], renal: [{ tfg: 50, texto: "Levofloxacina: ajustar dose de manutenção se TFG < 50." }] },
  { id: "ciprofloxacina", nome: "Ciprofloxacina", alias: [], classes: ["qt"], renal: [{ tfg: 30, texto: "Ciprofloxacina: ajustar dose se TFG < 30." }] },
  { id: "fluconazol", nome: "Fluconazol", alias: [], classes: ["qt", "cyp3a4_inib"], renal: [{ tfg: 50, texto: "Fluconazol: reduzir dose para 50 % se TFG ≤ 50 (após dose de carga)." }] },
  { id: "metadona", nome: "Metadona", alias: [], classes: ["qt", "sedativo"] },
  { id: "hidroxicloroquina", nome: "Hidroxicloroquina", alias: [], classes: ["qt"] },
  { id: "furosemida", nome: "Furosemida", alias: ["lasix"], classes: ["hipok"] },
  { id: "hidroclorotiazida", nome: "Hidroclorotiazida", alias: ["hctz"], classes: ["hipok"] },
  { id: "indapamida", nome: "Indapamida", alias: [], classes: ["hipok", "qt_poss"] },
  { id: "espironolactona", nome: "Espironolactona", alias: ["aldactone"], classes: ["hiperk"], renal: [{ tfg: 30, texto: "Espironolactona: evitar se TFG < 30 ou K⁺ > 5,0 (risco de hipercaliémia)." }] },
  { id: "eplerenona", nome: "Eplerenona", alias: [], classes: ["hiperk", "cyp3a4_sub"], renal: [{ tfg: 30, texto: "Eplerenona: contraindicada se TFG < 30 (na IC)." }] },
  { id: "iecas", nome: "IECA (ramipril, enalapril, lisinopril…)", alias: ["ieca", "ramipril", "enalapril", "lisinopril", "perindopril", "captopril"], classes: ["hiperk"] },
  { id: "ara", nome: "ARA (losartan, valsartan, candesartan…)", alias: ["ara", "losartan", "valsartan", "candesartan", "irbesartan", "olmesartan"], classes: ["hiperk"] },
  { id: "sacubitril", nome: "Sacubitril/valsartan", alias: ["entresto"], classes: ["hiperk"] },
  { id: "trimetoprim", nome: "Trimetoprim / cotrimoxazol", alias: ["cotrimoxazol", "bactrim", "trimetoprim-sulfametoxazol"], classes: ["hiperk"], renal: [{ tfg: 30, texto: "Cotrimoxazol: reduzir dose se TFG 15–30; evitar se < 15 sem diálise." }] },
  { id: "kcl", nome: "Cloreto de potássio (suplemento)", alias: ["potassio", "kcl", "cloreto de potassio"], classes: ["hiperk"] },
  { id: "aine", nome: "AINE (ibuprofeno, naproxeno, diclofenac…)", alias: ["aine", "ibuprofeno", "naproxeno", "diclofenac", "cetorolac", "etoricoxib", "celecoxib"], classes: ["hemorragia", "nefrotox", "hiperk"], renal: [{ tfg: 30, texto: "AINE: evitar se TFG < 30 (e usar com cautela < 60); risco de LRA e hipercaliémia." }] },
  { id: "aas", nome: "Ácido acetilsalicílico", alias: ["aspirina", "aas"], classes: ["hemorragia"] },
  { id: "clopidogrel", nome: "Clopidogrel", alias: ["plavix"], classes: ["hemorragia"] },
  { id: "ticagrelor", nome: "Ticagrelor", alias: ["brilique"], classes: ["hemorragia", "bradi", "cyp3a4_sub"] },
  { id: "varfarina", nome: "Varfarina", alias: ["warfarina", "varfine"], classes: ["hemorragia"] },
  { id: "apixabano", nome: "Apixabano", alias: ["apixaban", "eliquis"], classes: ["hemorragia", "cyp3a4_sub"], renal: [{ tfg: 15, texto: "Apixabano: não recomendado se TFG < 15; critérios de redução de dose (idade, peso, creatinina) na FA." }] },
  { id: "rivaroxabano", nome: "Rivaroxabano", alias: ["rivaroxaban", "xarelto"], classes: ["hemorragia", "cyp3a4_sub"], renal: [{ tfg: 15, texto: "Rivaroxabano: evitar se TFG < 15; na FA, 15 mg/dia se TFG 15–49." }] },
  { id: "edoxabano", nome: "Edoxabano", alias: ["edoxaban", "lixiana"], classes: ["hemorragia"], renal: [{ tfg: 15, texto: "Edoxabano: evitar se TFG < 15; 30 mg/dia se TFG 15–50." }] },
  { id: "dabigatrano", nome: "Dabigatrano", alias: ["dabigatran", "pradaxa"], classes: ["hemorragia"], renal: [{ tfg: 30, texto: "Dabigatrano: contraindicado se TFG < 30." }] },
  { id: "enoxaparina", nome: "Enoxaparina", alias: ["lovenox", "hbpm"], classes: ["hemorragia", "hiperk"], renal: [{ tfg: 30, texto: "Enoxaparina: se TFG < 30, reduzir dose (ex.: 1 mg/kg 1×/dia terapêutica); considerar anti-Xa ou HNF." }] },
  { id: "metformina", nome: "Metformina", alias: [], classes: [], renal: [{ tfg: 30, texto: "Metformina: contraindicada se TFG < 30." }, { tfg: 45, texto: "Metformina: não iniciar e reduzir dose máxima se TFG 30–44." }] },
  { id: "isglt2", nome: "iSGLT2 (dapagliflozina, empagliflozina)", alias: ["dapagliflozina", "empagliflozina", "isglt2"], classes: [], renal: [{ tfg: 20, texto: "iSGLT2: não iniciar se TFG < 20 (indicação renal/IC); efeito glicémico reduzido se < 45." }] },
  { id: "gabapentina", nome: "Gabapentina", alias: [], classes: ["sedativo"], renal: [{ tfg: 60, texto: "Gabapentina: ajustar dose à TFG (< 60)." }] },
  { id: "pregabalina", nome: "Pregabalina", alias: [], classes: ["sedativo"], renal: [{ tfg: 60, texto: "Pregabalina: ajustar dose à TFG (< 60)." }] },
  { id: "morfina", nome: "Morfina", alias: [], classes: ["sedativo"], renal: [{ tfg: 30, texto: "Morfina: metabolitos acumulam se TFG < 30; preferir alternativa ou reduzir dose/intervalo." }] },
  { id: "benzodiazepinas", nome: "Benzodiazepinas", alias: ["benzodiazepina", "midazolam", "lorazepam", "diazepam", "alprazolam"], classes: ["sedativo"] },
  { id: "digoxina", nome: "Digoxina", alias: [], classes: ["bradi"], renal: [{ tfg: 50, texto: "Digoxina: reduzir dose e monitorizar níveis se TFG < 50." }] },
  { id: "betabloq", nome: "Beta-bloqueante (bisoprolol, metoprolol, carvedilol…)", alias: ["betabloqueante", "bisoprolol", "metoprolol", "carvedilol", "nebivolol", "propranolol", "atenolol"], classes: ["bradi"] },
  { id: "verapamil", nome: "Verapamil", alias: [], classes: ["bradi", "cyp3a4_inib"] },
  { id: "diltiazem", nome: "Diltiazem", alias: [], classes: ["bradi", "cyp3a4_inib"] },
  { id: "ivabradina", nome: "Ivabradina", alias: [], classes: ["bradi", "cyp3a4_sub"] },
  { id: "sinvastatina", nome: "Sinvastatina", alias: ["simvastatina"], classes: ["cyp3a4_sub"] },
  { id: "atorvastatina", nome: "Atorvastatina", alias: [], classes: ["cyp3a4_sub"] },
  { id: "vancomicina", nome: "Vancomicina", alias: [], classes: ["nefrotox"], renal: [{ tfg: 50, texto: "Vancomicina: dosear por níveis/AUC; intervalo alargado se TFG < 50." }] },
  { id: "gentamicina", nome: "Gentamicina / aminoglicosídeos", alias: ["amicacina", "aminoglicosideo", "gentamicina"], classes: ["nefrotox"], renal: [{ tfg: 60, texto: "Aminoglicosídeos: dosear por níveis; alargar intervalo se TFG < 60." }] },
  { id: "contraste", nome: "Contraste iodado", alias: ["contraste"], classes: ["nefrotox"], renal: [{ tfg: 30, texto: "Contraste iodado: TFG < 30 → avaliar risco/benefício e hidratação conforme protocolo." }] },
];

export interface Alerta { nivel: "alto" | "medio" | "info"; titulo: string; texto: string; farmacos: string[] }

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

/** Reconhece fármacos num texto livre (uma lista separada por vírgulas, linhas, etc.). */
export function reconhecer(texto: string): { encontrados: Farmaco[]; desconhecidos: string[] } {
  const partes = texto.split(/[\n,;+]+/).map((p) => norm(p.replace(/\d+([.,]\d+)?\s*(mg|mcg|µg|g|ui|u|ml)\b.*$/i, ""))).filter(Boolean);
  const enc: Farmaco[] = []; const desc: string[] = [];
  for (const p of partes) {
    const f = FARMACOS.find((x) => [x.id, x.nome, ...x.alias].some((n) => { const a = norm(n); return p === a || p.startsWith(a + " ") || (a.length > 4 && p.includes(a)); }));
    if (f) { if (!enc.includes(f)) enc.push(f); } else desc.push(p);
  }
  return { encontrados: enc, desconhecidos: desc };
}

const com = (l: Farmaco[], c: Classe) => l.filter((f) => f.classes.includes(c));
const nomes = (l: Farmaco[]) => l.map((f) => f.nome);

export function verificar(lista: Farmaco[], ctx: { tfg?: number; k?: number; qtc?: number } = {}): Alerta[] {
  const a: Alerta[] = [];
  const qt = com(lista, "qt"); const qtp = com(lista, "qt_poss"); const todosQt = [...qt, ...qtp];
  if (todosQt.length >= 2) a.push({ nivel: qt.length >= 2 ? "alto" : "medio", titulo: "Vários fármacos que prolongam o QT", texto: "Somar fármacos que prolongam o QT aumenta o risco de torsade de pointes. Pedir ECG (QTc), corrigir K⁺/Mg²⁺ e rever a necessidade de cada um.", farmacos: nomes(todosQt) });
  if (todosQt.length && ctx.qtc && ctx.qtc >= 500) a.push({ nivel: "alto", titulo: `QTc ${ctx.qtc} ms com fármaco que prolonga o QT`, texto: "QTc ≥ 500 ms: rever/suspender os fármacos que prolongam o QT e corrigir eletrólitos.", farmacos: nomes(todosQt) });
  else if (todosQt.length && ctx.qtc && ctx.qtc > 470) a.push({ nivel: "medio", titulo: `QTc ${ctx.qtc} ms`, texto: "QTc prolongado: usar fármacos que prolongam o QT com cautela e ECG de controlo.", farmacos: nomes(todosQt) });
  const hk = com(lista, "hipok");
  if (todosQt.length && hk.length) a.push({ nivel: "medio", titulo: "Diurético que baixa o K⁺ com fármaco que prolonga o QT", texto: "Hipocaliémia/hipomagnesiémia aumentam o risco de arritmia. Vigiar eletrólitos.", farmacos: nomes([...hk, ...todosQt]) });
  const hiperk = com(lista, "hiperk");
  if (hiperk.length >= 2) a.push({ nivel: (ctx.tfg !== undefined && ctx.tfg < 45) || (ctx.k ?? 0) >= 5 ? "alto" : "medio", titulo: "Associação com risco de hipercaliémia", texto: "Dois ou mais fármacos que sobem o K⁺ (ex.: IECA/ARA + antagonista mineralocorticoide, AINE, trimetoprim, suplementos). Vigiar K⁺ e função renal.", farmacos: nomes(hiperk) });
  if (hiperk.length && ctx.k !== undefined && ctx.k >= 5.5) a.push({ nivel: "alto", titulo: `K⁺ ${ctx.k} mmol/L`, texto: "Hipercaliémia: rever os fármacos que sobem o K⁺.", farmacos: nomes(hiperk) });
  const ieca = lista.filter((f) => f.id === "iecas" || f.id === "ara" || f.id === "sacubitril");
  if (ieca.length >= 2) a.push({ nivel: "alto", titulo: "Duplo bloqueio do sistema renina-angiotensina", texto: "IECA + ARA (ou com sacubitril/valsartan) não é recomendado: risco de hipercaliémia, hipotensão e LRA. Sacubitril/valsartan exige 36 h sem IECA.", farmacos: nomes(ieca) });
  const aine = lista.find((f) => f.id === "aine"); const diur = lista.find((f) => f.id === "furosemida" || f.id === "hidroclorotiazida" || f.id === "indapamida" || f.id === "espironolactona");
  if (aine && ieca.length && diur) a.push({ nivel: "alto", titulo: "\"Triple whammy\" (AINE + IECA/ARA + diurético)", texto: "Associação com risco elevado de lesão renal aguda. Evitar o AINE.", farmacos: nomes([aine, ...ieca, diur]) });
  const ser = com(lista, "seroton");
  if (ser.length >= 2) a.push({ nivel: ser.some((f) => f.id === "linezolida") ? "alto" : "medio", titulo: "Risco de síndrome serotoninérgica", texto: "Dois ou mais fármacos serotoninérgicos. Vigiar agitação, hipertermia, mioclonias, diarreia.", farmacos: nomes(ser) });
  const hem = com(lista, "hemorragia");
  const anticoag = hem.filter((f) => ["varfarina", "apixabano", "rivaroxabano", "edoxabano", "dabigatrano", "enoxaparina"].includes(f.id));
  if (anticoag.length >= 2) a.push({ nivel: "alto", titulo: "Dois anticoagulantes em simultâneo", texto: "Confirmar se é uma transição intencional (ponte); caso contrário risco hemorrágico grave.", farmacos: nomes(anticoag) });
  if (hem.length >= 2) a.push({ nivel: hem.length >= 3 ? "alto" : "medio", titulo: "Risco hemorrágico somado", texto: "Associação de anticoagulante/antiagregantes/AINE. Confirmar indicação e duração; considerar proteção gástrica (IBP).", farmacos: nomes(hem) });
  const br = com(lista, "bradi");
  if (br.length >= 2) a.push({ nivel: br.some((f) => f.id === "verapamil" || f.id === "diltiazem") && br.some((f) => f.id === "betabloq") ? "alto" : "medio", titulo: "Efeito bradicardizante somado", texto: "Vários fármacos que baixam a FC / condução AV (ex.: beta-bloqueante + verapamil/diltiazem é especialmente perigoso). Vigiar FC e ECG.", farmacos: nomes(br) });
  const sed = com(lista, "sedativo");
  if (sed.length >= 2) a.push({ nivel: sed.some((f) => f.id === "benzodiazepinas") && sed.some((f) => ["morfina", "metadona", "tramadol"].includes(f.id)) ? "alto" : "medio", titulo: "Depressão do SNC / respiratória somada", texto: "Opioides, benzodiazepinas, gabapentinoides, antipsicóticos sedativos. Risco de quedas e depressão respiratória, sobretudo no idoso e na DRC.", farmacos: nomes(sed) });
  const inib = com(lista, "cyp3a4_inib"); const sub = com(lista, "cyp3a4_sub").concat(lista.filter((f) => f.id === "sinvastatina" || f.id === "atorvastatina")).filter((f, i, arr) => arr.indexOf(f) === i);
  const subOutros = sub.filter((f) => !inib.includes(f));
  if (inib.length && subOutros.length) a.push({ nivel: subOutros.some((f) => f.id === "sinvastatina") && inib.some((f) => ["claritromicina", "eritromicina", "fluconazol"].includes(f.id)) ? "alto" : "medio", titulo: "Inibidor do CYP3A4 com substrato", texto: "O inibidor pode aumentar os níveis do substrato (ex.: sinvastatina → miopatia/rabdomiólise; DOAC → hemorragia; domperidona → QT). Ver RCM.", farmacos: nomes([...inib, ...subOutros]) });
  if (lista.some((f) => f.id === "amiodarona") && lista.some((f) => f.id === "digoxina")) a.push({ nivel: "alto", titulo: "Amiodarona + digoxina", texto: "A amiodarona aumenta os níveis de digoxina: reduzir a dose de digoxina (~50 %) e monitorizar.", farmacos: ["Amiodarona", "Digoxina"] });
  if (lista.some((f) => f.id === "amiodarona") && lista.some((f) => f.id === "varfarina")) a.push({ nivel: "alto", titulo: "Amiodarona + varfarina", texto: "Potencia a varfarina: vigiar INR de perto e reduzir dose.", farmacos: ["Amiodarona", "Varfarina"] });
  const nef = com(lista, "nefrotox");
  if (nef.length >= 2) a.push({ nivel: "medio", titulo: "Vários fármacos nefrotóxicos", texto: "Vigiar creatinina e débito urinário; dosear por níveis quando aplicável.", farmacos: nomes(nef) });
  if (ctx.tfg !== undefined) for (const f of lista) {
    const r = (f.renal ?? []).filter((x) => ctx.tfg! < x.tfg).sort((x, y) => x.tfg - y.tfg)[0];
    if (r) a.push({ nivel: ctx.tfg < 30 ? "alto" : "medio", titulo: `Ajuste renal: ${f.nome} (TFG ${ctx.tfg})`, texto: r.texto, farmacos: [f.nome] });
  }
  const ordem = { alto: 0, medio: 1, info: 2 };
  return a.sort((x, y) => ordem[x.nivel] - ordem[y.nivel]);
}

export function relatorio(lista: Farmaco[], alertas: Alerta[], ctx: { tfg?: number; k?: number; qtc?: number }): string {
  const c = [ctx.tfg !== undefined && `TFG ${ctx.tfg}`, ctx.k !== undefined && `K⁺ ${ctx.k}`, ctx.qtc !== undefined && `QTc ${ctx.qtc}`].filter(Boolean).join(", ");
  return [`Verificação de fármacos (lista local, não exaustiva): ${nomes(lista).join(", ")}${c ? ` — ${c}` : ""}.`, ...(alertas.length ? alertas.map((x) => `- [${x.nivel}] ${x.titulo}: ${x.texto}`) : ["- Sem alertas nas regras locais (não exclui interações)."])].join("\n");
}
