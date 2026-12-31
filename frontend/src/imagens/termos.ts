// Termos de pesquisa das imagens de exemplo: marcador escrito pela IA, deteção do pedido e dicionário PT/EN de reserva.
export interface Termos { en: string; pt: string }

/** Instrução para a IA: ela só escolhe os termos; quem procura e mostra as imagens é a app. */
export const PROMPT_IMAGENS = `

IMAGENS DE EXEMPLO: a aplicação mostra imagens reais por baixo da tua resposta (figuras dos PDFs e imagens da pasta local do utilizador, e Wikimedia Commons). Tu não as vês.
- Quando o utilizador pedir uma imagem, figura, traçado ou exemplo visual, ou quando um exemplo visual ajudar claramente a ensinar (ECG, radiografia, ecografia, anatomia, dispositivo, técnica), termina a resposta com UMA linha exatamente neste formato: [[IMAGENS: termos em inglês | termos em português]]
- Usa 2 a 5 palavras em cada língua: o achado e o tipo de exame. Exemplo: [[IMAGENS: ventricular tachycardia ECG | taquicardia ventricular ECG]]. Nunca incluas dados do doente (nome, idade, datas, números).
- Não digas que não consegues mostrar imagens e não inventes ligações. Diz o que procurar nos exemplos (ex.: "nos exemplos abaixo, repare em…"), sem afirmar que já os viste.
- Se o utilizador só quiser analisar uma imagem que ele próprio anexou, não escrevas essa linha.`;

const MARCA = /\[\[\s*IMAGE(?:NS|M)\s*:\s*([^\]|]*)(?:\|([^\]]*))?\]\]/gi;
const RESTO = /\s*\[(?:\[[^\]]*\]?)?$/; // marcador ainda a meio, durante a escrita

/** Palavras simples, sem números longos nem símbolos (os termos saem para a Web). */
export const limparTermo = (s: string) => s.normalize("NFC").replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\p{N}{3,}/gu, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 8).join(" ");

export function separarMarcador(t: string, aEscrever = false): { texto: string; termos: Termos | null } {
  let termos: Termos | null = null;
  let texto = t.replace(MARCA, (_, a: string, b?: string) => { const en = limparTermo(a), pt = limparTermo(b ?? ""); if (!termos && (en || pt)) termos = { en: en || pt, pt: pt || en }; return ""; });
  texto = aEscrever ? texto.replace(RESTO, "") : texto.replace(/\s*\[\[\s*IMAGE[^\]]*\]?\s*$/i, "");
  return { texto: texto.trimEnd(), termos };
}

const n = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** O utilizador está a pedir para VER uma imagem (e não a pedir para analisar uma que anexou)? */
export function pedeImagem(t: string): boolean {
  const s = n(t); if (/\b(analis|interpret|descrev|le |ler |leia|avali)\w*\b.*\b(imagem|figura|foto|ecg|radiografia|anexo)/.test(s)) return false;
  return /\b(mostr|exib|apresent|exemplific|ilustr|quero|queria|gostava|preciso|ver |veja|da-me|de-me|arranj|procur|exemplo|tens|tem |ha )\w*.*\b(imag(em|ens)|figuras?|fotos?|fotografias?|tracados?|ilustrac(ao|oes)|esquemas?|desenhos?|ecg|eletrocardiogramas?|radiografias?|rx)\b/.test(s) || /\b(imag(em|ens)|figuras?|fotos?|tracados?) (de|do|da|dos|das|com) \w{2,}/.test(s);
}

/** [expressão (PT/EN/sigla, sem acentos), inglês, português]. O mais específico primeiro. */
const DIC: [RegExp, string, string][] = [
  [/taquicardia ventricular polimorfica|torsades?|\bpolymorphic ventricular/, "torsades de pointes", "torsades de pointes"],
  [/taquicardia ventricular|\bventricular tachycardia|\btvs?p?\b|\bvt\b/, "ventricular tachycardia", "taquicardia ventricular"],
  [/fibrilh?acao ventricular|ventricular fibrillation|\bfv\b|\bvf\b/, "ventricular fibrillation", "fibrilhação ventricular"],
  [/fibrilh?acao auricular|fibrilacao atrial|atrial fibrillation|\bfa\b|\baf\b/, "atrial fibrillation", "fibrilhação auricular"],
  [/flutter/, "atrial flutter", "flutter auricular"],
  [/supraventricular|\btsv\b|\bsvt\b|trnav|reentrada nodal/, "supraventricular tachycardia", "taquicardia supraventricular"],
  [/wolff|\bwpw\b|pre-?excitacao/, "Wolff-Parkinson-White", "Wolff-Parkinson-White"],
  [/brugada/, "Brugada syndrome", "síndrome de Brugada"], [/qt longo|long qt/, "long QT", "QT longo"],
  [/bloqueio (av|auriculoventricular|atrioventricular)( completo| (do|de) (3|terceiro)\S* grau)|third.degree/, "third degree heart block", "bloqueio AV completo"],
  [/bloqueio (av|auriculoventricular|atrioventricular)|heart block|mobitz|wenckebach/, "atrioventricular block", "bloqueio auriculoventricular"],
  [/bloqueio.*ramo esquerdo|left bundle|\bbre\b|\blbbb\b/, "left bundle branch block", "bloqueio de ramo esquerdo"], [/bloqueio.*ramo direito|right bundle|\bbrd\b|\brbbb\b/, "right bundle branch block", "bloqueio de ramo direito"],
  [/assistolia|asystole/, "asystole", "assistolia"], [/bradicardia|bradycardia/, "bradycardia", "bradicardia"], [/extrassistol|extra-?sistol|premature ventricular/, "premature ventricular contraction", "extrassístoles ventriculares"],
  [/enfarte|infarto|\beam\b|\bstemi\b|\bscacest\b|supradesnivelamento|myocardial infarction/, "ST elevation myocardial infarction", "enfarte agudo do miocárdio"],
  [/pericardite|pericarditis/, "pericarditis", "pericardite"], [/tamponamento|tamponade/, "cardiac tamponade", "tamponamento cardíaco"], [/derrame pericardico|pericardial effusion/, "pericardial effusion", "derrame pericárdico"],
  [/hiper(cali|kali|potass)|hyperkal/, "hyperkalemia", "hipercaliemia"], [/hipo(cali|kali|potass)|hypokal/, "hypokalemia", "hipocaliemia"],
  [/embolia pulmonar|pulmonary embol|\btep\b/, "pulmonary embolism", "embolia pulmonar"], [/edema (agudo )?(do |de )?pulm|pulmonary (o?edema)/, "pulmonary edema", "edema pulmonar"],
  [/pneumotorax|pneumothorax/, "pneumothorax", "pneumotórax"], [/derrame pleural|pleural effusion/, "pleural effusion", "derrame pleural"], [/pneumonia/, "pneumonia", "pneumonia"],
  [/disse(c|cc)ao (da )?aort|aortic dissection/, "aortic dissection", "disseção da aorta"], [/estenose aort|aortic stenosis/, "aortic stenosis", "estenose aórtica"], [/insuficiencia mitral|mitral regurg/, "mitral regurgitation", "insuficiência mitral"],
  [/angioplastia|\bstent\b|\bicp\b|\bpci\b/, "coronary stent angioplasty", "angioplastia coronária com stent"], [/coronariografia|cateterismo|coronary angiogra/, "coronary angiography", "coronariografia"],
  [/pacemaker|marca-?passo/, "pacemaker", "pacemaker"], [/desfibrilh?ador|\bcdi\b|\bicd\b|\bdae\b|\baed\b/, "defibrillator", "desfibrilhador"], [/ablacao|ablation/, "catheter ablation", "ablação por cateter"],
  [/fistula arterio|\bfav\b|arteriovenous fistula/, "arteriovenous fistula dialysis", "fístula arteriovenosa"], [/hemodialise|hemodialysis|dialisador/, "hemodialysis", "hemodiálise"], [/dialise peritoneal|peritoneal dialysis/, "peritoneal dialysis", "diálise peritoneal"],
  [/cateter venoso central|\bcvc\b|central venous/, "central venous catheter", "cateter venoso central"], [/ulceras? (por|de) pressao|lesao por pressao|pressure (ulcer|injur)/, "pressure ulcer", "úlcera por pressão"],
  [/intubacao|entubacao|intubation/, "endotracheal intubation", "intubação traqueal"], [/compressoes|suporte basico|\bsbv\b|\brcp\b|\bcpr\b/, "cardiopulmonary resuscitation", "compressões torácicas"],
  [/coracao|heart anatomy/, "heart anatomy", "anatomia do coração"],
];
const EXAME: [RegExp, string, string][] = [
  [/ecg|eletrocardiogr|tracado|electrocardiogr|monitor/, "ECG", "ECG"], [/radiografia|raio-?x|\brx\b|x-?ray/, "chest X-ray", "radiografia do tórax"], [/ecocardio|ecografia|echocardio|ultrasound/, "echocardiography", "ecocardiograma"], [/\btac\b|\btc\b|tomografia|\bct\b/, "CT", "TAC"], [/ressonancia|\brm\b|\bmri\b/, "MRI", "ressonância"],
];
const RITMO = /tachycardia|fibrillation|flutter|block|Brugada|QT|torsades|asystole|bradycardia|Wolff|premature|infarction|kalemia|pericarditis/;

/** Traduz com o dicionário. Sem correspondência devolve null. */
export function doDicionario(t: string): Termos | null {
  const s = n(t); const d = DIC.find(([r]) => r.test(s)); if (!d) return null;
  const e = EXAME.find(([r]) => r.test(s)) ?? (RITMO.test(d[1]) ? EXAME[0] : null);
  return { en: `${d[1]}${e ? " " + e[1] : ""}`, pt: `${d[2]}${e ? " " + e[2] : ""}` };
}
/** Termos escritos à mão pelo utilizador. */
export const termosDe = (t: string): Termos => { const l = limparTermo(t); return doDicionario(l) ?? { en: l, pt: l }; };
/** Reserva quando a IA não escreveu o marcador: procura o tema nas mensagens mais recentes. Só devolve termos do dicionário, nunca texto do utilizador. */
export function sugerirTermos(msgs: string[]): Termos | null { for (const m of [...msgs].reverse()) { const t = doDicionario(m.slice(0, 1500)); if (t) return t; } return null; }

const semPlural = (x: string) => x.replace(/(?<=\w{4})(es|s|e)$/, ""); // «ventriculares», «ventriculare» e «ventricular» são a mesma palavra
/** Palavras que mudam o diagnóstico: nunca podem faltar. */
const DISTINGUE = /^(left|right|esquerd|direit|anterior|posterior|inferior|lateral|supra|ventricul|atrial|auricul|mitral|tricuspid|aort|pulmon|hiper|hipo|hyper|hypo|complet|first|second|third|primeir|segund|terceir)/;
const GENERICO = new Set(["ecg", "imagem", "image", "exemplo", "example", "figura", "figure", "exame", "chest", "ray", "radiografia", "torax", "eletrocardiograma", "electrocardiogram", "sindrome", "syndrome", "agudo", "acute", "ct", "tac", "mri", "ressonancia", "ecocardiograma", "echocardiography", "com", "with", "por", "monitor"].map(semPlural));
export interface Chaves { fortes: string[][]; fracas: string[]; tema: number }
/** Grupos de palavras a encontrar (cada grupo é a mesma ideia em português, inglês e sigla). */
export function chaves(t: Termos, tokens: (s: string) => string[]): Chaves {
  const sep = (s: string) => { const k = [...new Set(tokens(s).map(semPlural))]; return { f: k.filter((x) => !GENERICO.has(x)), g: k.filter((x) => GENERICO.has(x)) }; };
  const a = sep(t.pt), b = sep(t.en); const fortes = [a.f, b.f].filter((x) => x.length);
  const tema = DIC.findIndex(([r]) => r.test(n(`${t.pt} ; ${t.en}`)));
  return fortes.length ? { fortes, fracas: [...new Set([...a.g, ...b.g])], tema } : { fortes: [[...new Set([...a.g, ...b.g])]].filter((x) => x.length), fracas: [], tema };
}
/** 0 a 1. Exige a ideia completa numa das línguas (ou um sinónimo do dicionário): «taquicardia supraventricular» não pode trazer uma taquicardia
 *  ventricular, nem «ramo esquerdo» o direito. Só com 5 ou mais palavras se aceita que falte uma, e nunca uma das que mudam o diagnóstico. As genéricas (ECG, radiografia) desempatam. */
export function pontuar(c: Chaves, texto: string, tokens: (s: string) => string[]): number {
  const s = new Set(tokens(texto).map(semPlural)); const parte = (g: string[]) => { const falta = g.filter((x) => !s.has(x)); return !falta.length ? 1 : g.length >= 5 && falta.length === 1 && !DISTINGUE.test(falta[0]) ? 0.8 : 0; };
  const f = Math.max(0, ...c.fortes.map(parte), c.tema >= 0 && DIC[c.tema][0].test(n(texto)) ? 1 : 0); return f ? f * 0.9 + (c.fracas.some((x) => s.has(x)) ? 0.1 : 0) : 0;
}
