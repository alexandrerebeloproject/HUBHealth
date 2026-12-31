/** Procedimentos passo a passo sobre o coração 3D. Texto didático e resumido: não substitui protocolos nem formação prática. */
import { Linha, P3, VALVULAS } from "./estruturas";

export type Troco = P3 | { l: Linha; de?: number; ate?: number }; // de > ate = percorre a linha ao contrário
export type Vista = "anterior" | "posterior" | "esquerda" | "direita" | "superior" | "inferior" | "oad" | "oae" | "quatro";
export interface Cateter { id: string; nome: string; cor: number; r: number; caminho: Troco[]; eletrodos?: number }
export type Efeito =
  | { t: "contraste"; linhas: Linha[] }
  | { t: "placa"; l: Linha; em: number; grau: number } // grau: 0 (aberta) a 1 (ocluída)
  | { t: "trombo"; l: Linha; em: number; tam: number }
  | { t: "balao"; l: Linha; em: number; comp: number; r: number }
  | { t: "stent"; l: Linha; em: number; comp: number; r: number }
  | { t: "aspirar"; cateter: string }
  | { t: "lesoes"; pontos: P3[]; cor?: number }
  | { t: "tavi"; expansao: number }
  | { t: "oclusor"; em: P3; n: P3; r: number }
  | { t: "bia" }
  | { t: "sinal"; em: P3; cor?: number };
export interface Passo { titulo: string; texto: string; atencao?: string; valores?: string; vista: Vista; zoom?: number; alvo?: P3; cat?: Record<string, [number, number]>; efeitos?: Efeito[]; destaque?: string[] }
export interface Procedimento {
  id: string; nome: string; grupo: "Hemodinâmica" | "Trombectomia" | "Eletrofisiologia" | "Dispositivos" | "Suporte"; resumo: string; acesso: string; indicacoes: string; complicacoes: string; vigilancia: string; ref: string;
  opacas: string[]; // estruturas que ficam opacas; as restantes ficam translúcidas
  ocultas?: string[]; cateteres: Cateter[]; passos: Passo[];
}

// Pontos no interior das câmaras (centros das maiores esferas livres do modelo)
export const AD: P3 = [-3.6, -1.1, 0.3], AD_ALTA: P3 = [-4.1, 1.1, -1.0], AD_BAIXA: P3 = [-3.7, -1.9, -0.5], AE: P3 = [-1.27, 1.93, -3.2], VE: P3 = [1.2, -0.7, 0.1], VE_AP: P3 = [3.7, -2.6, 2.7], VSVE: P3 = [-0.46, 0.92, -0.62],
  VD: P3 = [-1.06, -1.43, 2.2], VD_AP: P3 = [1.9, -3.0, 3.9], VSVD: P3 = [-0.63, 0.3, 2.5], FOSSA: P3 = [-2.7, 1.0, -2.25];
const mais = (v: { c: P3; n: P3 }, k: number): P3 => [0, 1, 2].map((i) => v.c[i] + v.n[i] * k) as P3;
export const anel = (c: P3, n: P3, r: number, k = 20, plano: P3 = [0.3, 0.5, 0.8]): P3[] => {
  const cr = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const un = (a: P3): P3 => { const m = Math.hypot(...a); return [a[0] / m, a[1] / m, a[2] / m]; };
  const u = un(cr(n, plano)), w = un(cr(un(n), u)); return Array.from({ length: k }, (_, i) => { const a = (i / k) * 2 * Math.PI; return [0, 1, 2].map((j) => c[j] + r * (Math.cos(a) * u[j] + Math.sin(a) * w[j])) as P3; });
};
const VCI: Troco[] = [{ l: "vci", ate: 0.86 }, [-4.05, -2.5, -2.1]]; // veia femoral → cava inferior → entrada da aurícula direita
const FEM_V: Troco[] = [...VCI, AD_BAIXA], TRI: Troco[] = [AD, VALVULAS.tricuspide.c, mais(VALVULAS.tricuspide, 1.1)];
const RADIAL: Troco[] = [{ l: "tbc", de: 1, ate: 0.08 }, { l: "aorta", de: 0.14, ate: 0.045 }], FEM_A: Troco[] = [{ l: "aorta", de: 1, ate: 0.045 }];
const TRANSSEPTAL: Troco[] = [...VCI, [-3.7, -0.7, -2.0], FOSSA, [-2.0, 1.4, -2.8]];
const ISTMO: P3[] = [[-3.15, -3.54, 0.64], [-3.22, -3.62, 0.48], [-3.2, -3.7, 0.33], [-3.24, -3.81, 0.12], [-3.35, -3.82, -0.19], [-3.38, -3.74, -0.43], [-3.34, -3.68, -0.61], [-3.32, -3.61, -0.79], [-3.4, -3.73, -1.08]]; // do anel tricúspide à cava inferior
const SEIO: Troco[] = [{ l: "vcs" }, AD_ALTA, [-3.1, -1.0, -0.7], [-2.25, -2.6, -0.9], { l: "seio", de: 0.88, ate: 0.12 }];

export const PROCEDIMENTOS: Procedimento[] = [
  { id: "coronariografia", nome: "Coronariografia", grupo: "Hemodinâmica", ref: "ESC 2023 (síndromes coronárias agudas) e ESC 2024 (síndromes coronárias crónicas)", resumo: "Cateterismo cardíaco esquerdo para ver as artérias coronárias com contraste.",
    acesso: "Artéria radial (preferida) ou femoral.", indicacoes: "Síndrome coronária aguda, angina com suspeita de doença obstrutiva, avaliação antes de cirurgia valvular.",
    complicacoes: "Hematoma ou oclusão do acesso, espasmo radial, dissecção coronária, AVC, arritmias, nefropatia e alergia ao contraste.",
    vigilancia: "Pulseira de compressão radial e perfusão da mão, dor torácica, ECG, sinais de hemorragia, diurese e hidratação.",
    opacas: ["tce", "da", "diag", "cx", "marg", "cd", "marg_d", "dp"],
    cateteres: [{ id: "esq", nome: "Cateter diagnóstico esquerdo", cor: 0x35d6ff, r: 0.085, caminho: [...RADIAL, { l: "tce", de: 0, ate: 0.35 }] }, { id: "dir", nome: "Cateter diagnóstico direito", cor: 0x35d6ff, r: 0.085, caminho: [...RADIAL, { l: "cd", de: 0, ate: 0.05 }] }],
    passos: [
      { titulo: "Acesso radial até à aorta", texto: "Punção da artéria radial direita e introdutor. O fio-guia e o cateter seguem pela subclávia e pelo tronco braquiocefálico até à aorta ascendente.", atencao: "Heparina e vasodilatador intra-arterial reduzem a oclusão e o espasmo da radial.", vista: "anterior", zoom: 1.0, alvo: [0, 3.5, 0], cat: { esq: [0, 0.82] } },
      { titulo: "Óstio da coronária esquerda", texto: "A ponta do cateter encaixa no seio coronário esquerdo e entra no óstio do tronco comum. Confirma-se a curva de pressão antes de injetar.", atencao: "Queda ou achatamento da pressão na ponta sugere estenose do tronco comum ou cateter encravado: recuar.", vista: "oae", zoom: 1.7, alvo: [-0.4, 2.6, -0.6], cat: { esq: [0.82, 1] } },
      { titulo: "Contraste na coronária esquerda", texto: "Injeta-se contraste e filma-se em várias projeções. Veem-se o tronco comum, a descendente anterior com a diagonal e a circunflexa com a marginal.", vista: "oad", zoom: 1.15, cat: { esq: [1, 1] }, efeitos: [{ t: "contraste", linhas: ["tce", "da", "diagonal", "cx", "marginal"] }], destaque: ["da", "cx"] },
      { titulo: "Coronária direita", texto: "Com outro cateter, ou rodando o mesmo, procura-se o óstio direito. O contraste mostra a coronária direita, a marginal direita e a descendente posterior.", atencao: "A injeção na coronária direita pode dar bradicardia ou bloqueio AV transitório: pedir para tossir e ter atropina pronta.", vista: "oae", zoom: 1.1, cat: { dir: [0.7, 1] }, efeitos: [{ t: "contraste", linhas: ["cd", "marginal_dta", "dp"] }], destaque: ["cd", "dp"] },
    ] },
  { id: "icp", nome: "Angioplastia com stent (ICP)", grupo: "Hemodinâmica", ref: "ESC 2023 (síndromes coronárias agudas) e ESC 2024 (síndromes coronárias crónicas)", resumo: "Dilatação de uma estenose coronária com balão e implante de stent.",
    acesso: "Artéria radial (preferida) ou femoral.", indicacoes: "Enfarte com supradesnivelamento de ST (idealmente até 120 min do diagnóstico), outras síndromes coronárias agudas, angina com isquemia comprovada.",
    complicacoes: "Dissecção, perfuração com tamponamento, trombose do stent, ausência de refluxo (no-reflow), hemorragia, arritmias de reperfusão.",
    vigilancia: "Dor e ECG seriado, acesso vascular, sinais de tamponamento, adesão à dupla antiagregação.",
    opacas: ["tce", "da", "diag", "cx", "marg"],
    cateteres: [{ id: "guia", nome: "Cateter-guia", cor: 0x35d6ff, r: 0.1, caminho: [...RADIAL, { l: "tce", de: 0, ate: 0.4 }] }, { id: "fio", nome: "Fio-guia coronário", cor: 0xf5f7ff, r: 0.028, caminho: [{ l: "tce", de: 0.3 }, { l: "da", ate: 0.85 }] }, { id: "bal", nome: "Cateter-balão", cor: 0xffc23d, r: 0.05, caminho: [{ l: "tce", de: 0.3 }, { l: "da", ate: 0.33 }] }],
    passos: [
      { titulo: "Lesão da descendente anterior", texto: "O contraste mostra uma estenose grave no segmento proximal da descendente anterior. O cateter-guia fica no óstio esquerdo.", vista: "oae", zoom: 2.0, alvo: [1.4, 2.0, 0.2], cat: { guia: [0.7, 1] }, efeitos: [{ t: "placa", l: "da", em: 0.28, grau: 0.8 }] },
      { titulo: "Passagem do fio-guia", texto: "Um fio de 0,014 polegadas atravessa a lesão até ao segmento distal. É o carril para tudo o que se segue.", atencao: "Dose completa de anticoagulante antes do fio. A ponta deve ficar sempre visível, para evitar perfuração.", vista: "oad", zoom: 1.35, alvo: [1.4, 1.2, 1], cat: { guia: [1, 1], fio: [0, 1] }, efeitos: [{ t: "placa", l: "da", em: 0.28, grau: 0.8 }] },
      { titulo: "Dilatação com balão", texto: "O balão insufla na lesão, comprime a placa e abre espaço para o stent.", atencao: "Dor e alterações de ST durante a insuflação são esperadas e devem desaparecer ao desinsuflar.", vista: "oae", zoom: 2.2, alvo: [1.9, 1.9, 0.2], cat: { guia: [1, 1], fio: [1, 1], bal: [0, 1] }, efeitos: [{ t: "placa", l: "da", em: 0.28, grau: 0.45 }, { t: "balao", l: "da", em: 0.28, comp: 0.13, r: 0.15 }] },
      { titulo: "Implante do stent", texto: "O stent farmacológico expande com o balão e fica encostado à parede. A ecografia intravascular ou a tomografia de coerência ótica confirmam a expansão.", vista: "oae", zoom: 2.2, alvo: [1.9, 1.9, 0.2], cat: { guia: [1, 1], fio: [1, 1] }, efeitos: [{ t: "stent", l: "da", em: 0.28, comp: 0.16, r: 0.13 }] },
      { titulo: "Resultado final", texto: "Retira-se o fio e confirma-se o fluxo normal (TIMI 3) com contraste, sem estenose residual nem dissecção.", atencao: "Dupla antiagregação: em regra 12 meses após síndrome coronária aguda e 6 meses na doença crónica, ajustada ao risco hemorrágico.", vista: "oad", zoom: 1.25, cat: { guia: [1, 1] }, efeitos: [{ t: "stent", l: "da", em: 0.28, comp: 0.16, r: 0.13 }, { t: "contraste", linhas: ["tce", "da", "diagonal", "cx", "marginal"] }] },
    ] },
  { id: "cat_direito", nome: "Cateterismo direito (Swan-Ganz)", grupo: "Hemodinâmica", ref: "ESC/ERS 2022 (hipertensão pulmonar)", resumo: "Medição das pressões do lado direito, da pressão de encravamento e do débito cardíaco.",
    acesso: "Veia jugular interna direita, femoral ou veia do braço.", indicacoes: "Diagnóstico de hipertensão pulmonar, choque de causa pouco clara, avaliação para transplante, valvulopatias.",
    complicacoes: "Extrassístoles e taquicardia ventricular, bloqueio de ramo direito, rotura da artéria pulmonar, enfarte pulmonar, infeção.",
    vigilancia: "Curva de pressão contínua, balão sempre desinsuflado fora da medição, zero ao nível da linha média axilar.",
    opacas: ["tp", "apd", "tricuspide", "pulmonar"], ocultas: ["ao_arco", "ao_asc", "tbc", "carotida", "subclavia"],
    cateteres: [{ id: "sg", nome: "Cateter de Swan-Ganz", cor: 0xffd23f, r: 0.09, caminho: [{ l: "vcs" }, AD_ALTA, AD, VALVULAS.tricuspide.c, VD, [-0.7, -0.9, 2.7], VSVD, VALVULAS.pulmonar.c, { l: "tp", de: 0.2 }, { l: "apd", de: 0.1 }] }],
    passos: [
      { titulo: "Aurícula direita", texto: "O cateter desce pela veia cava superior. O balão é insuflado na aurícula direita para o fluxo o levar.", valores: "Pressão média: 2 a 6 mmHg", vista: "anterior", zoom: 1.0, alvo: [-1.5, 2, 0], cat: { sg: [0, 0.42] }, destaque: ["ad"] },
      { titulo: "Ventrículo direito", texto: "Passa a tricúspide. A curva ganha uma sistólica alta com diastólica baixa.", valores: "15 a 30 / 0 a 8 mmHg", atencao: "É a zona das arritmias: avançar sem demora, com desfibrilhador pronto.", vista: "anterior", zoom: 1.1, cat: { sg: [0.42, 0.6] }, destaque: ["vd"] },
      { titulo: "Artéria pulmonar", texto: "Passa a válvula pulmonar: a sistólica mantém-se, a diastólica sobe e aparece a incisura dícrota.", valores: "15 a 30 / 8 a 15 mmHg, média até 20", vista: "anterior", zoom: 1.1, alvo: [-0.5, 2.5, 0], cat: { sg: [0.6, 0.86] }, destaque: ["tp"] },
      { titulo: "Pressão de encravamento", texto: "O balão encrava num ramo pulmonar e o cateter passa a medir, de forma indireta, a pressão da aurícula esquerda.", valores: "6 a 12 mmHg (até 15)", atencao: "Medir no fim da expiração, pouco tempo, e desinsuflar logo o balão. Hemoptise = suspeita de rotura da artéria pulmonar.", vista: "posterior", zoom: 1.1, alvo: [-1, 3, -1], cat: { sg: [0.86, 1] }, efeitos: [{ t: "balao", l: "apd", em: 0.98, comp: 0.1, r: 0.42 }], destaque: ["ae"] },
    ] },
  { id: "trombo_cor", nome: "Trombectomia coronária", grupo: "Trombectomia", ref: "ESC 2023 (síndromes coronárias agudas)", resumo: "Aspiração do trombo que oclui uma coronária no enfarte agudo.",
    acesso: "Artéria radial ou femoral.", indicacoes: "Só em casos selecionados, com grande carga trombótica durante a angioplastia primária. As recomendações europeias não aconselham o uso por rotina.",
    complicacoes: "AVC por embolização do trombo, embolização distal, dissecção, no-reflow.",
    vigilancia: "Estado neurológico, ECG e dor, acesso vascular, arritmias de reperfusão.",
    opacas: ["cd", "marg_d", "dp"],
    cateteres: [{ id: "guia", nome: "Cateter-guia", cor: 0x35d6ff, r: 0.1, caminho: [...RADIAL, { l: "cd", de: 0, ate: 0.06 }] }, { id: "fio", nome: "Fio-guia coronário", cor: 0xf5f7ff, r: 0.028, caminho: [{ l: "cd", ate: 0.85 }] }, { id: "asp", nome: "Cateter de aspiração", cor: 0xb58cff, r: 0.07, caminho: [{ l: "cd", ate: 0.315 }] }],
    passos: [
      { titulo: "Oclusão aguda", texto: "Um trombo sobre uma placa rota fecha a coronária direita: enfarte inferior, muitas vezes com bradicardia. O contraste para no trombo.", vista: "oae", zoom: 1.6, alvo: [-3, 0.6, 1.5], cat: { guia: [0.7, 1] }, efeitos: [{ t: "trombo", l: "cd", em: 0.36, tam: 1 }] },
      { titulo: "Fio através do trombo", texto: "O fio-guia atravessa a oclusão até ao leito distal. Só isto já pode devolver algum fluxo.", vista: "oae", zoom: 1.2, cat: { guia: [1, 1], fio: [0, 1] }, efeitos: [{ t: "trombo", l: "cd", em: 0.36, tam: 1 }] },
      { titulo: "Aspiração", texto: "O cateter de aspiração avança devagar, já com vácuo, desde antes do trombo. O material sai para a seringa.", atencao: "Manter o vácuo ao retirar o cateter e aspirar o cateter-guia: um trombo perdido na aorta pode ir para o cérebro.", vista: "oae", zoom: 2.0, alvo: [-4.1, 0.2, 2.2], cat: { guia: [1, 1], fio: [1, 1], asp: [0, 1] }, efeitos: [{ t: "trombo", l: "cd", em: 0.36, tam: 0.35 }, { t: "aspirar", cateter: "asp" }] },
      { titulo: "Stent e fluxo final", texto: "Trata-se a placa responsável com stent e confirma-se o fluxo TIMI 3.", vista: "oae", zoom: 1.15, cat: { guia: [1, 1], fio: [1, 0] }, efeitos: [{ t: "stent", l: "cd", em: 0.36, comp: 0.1, r: 0.15 }, { t: "contraste", linhas: ["cd", "marginal_dta", "dp"] }] },
    ] },
  { id: "trombo_pulm", nome: "Trombectomia pulmonar", grupo: "Trombectomia", ref: "ESC 2019 e AHA/ACC 2026 (embolia pulmonar)", resumo: "Remoção mecânica de trombos das artérias pulmonares na embolia pulmonar.",
    acesso: "Veia femoral, com introdutor de grande calibre.", indicacoes: "Embolia pulmonar de alto risco, sobretudo com fibrinólise contraindicada ou falhada. No risco intermédio não é rotina: decide-se em equipa (PERT) se houver agravamento.",
    complicacoes: "Lesão da artéria pulmonar, perfuração ou tamponamento, arritmias, perda de sangue na aspiração, hemorragia no acesso.",
    vigilancia: "Pressão arterial, oximetria, pressão pulmonar, local femoral, hemoglobina, anticoagulação.",
    opacas: ["tp", "apd", "ape"], ocultas: ["ao_arco", "ao_asc", "tbc", "carotida", "subclavia", "vcs", "bcd", "bce"],
    cateteres: [{ id: "asp", nome: "Cateter de aspiração", cor: 0xb58cff, r: 0.2, caminho: [...VCI, [-3.7, -1.8, -0.4], VALVULAS.tricuspide.c, mais(VALVULAS.tricuspide, 1.2), [-0.8, -0.8, 2.7], VSVD, VALVULAS.pulmonar.c, { l: "tp", de: 0.2 }, { l: "ape", de: 0.05, ate: 0.42 }] }],
    passos: [
      { titulo: "Trombos nas artérias pulmonares", texto: "Trombos vindos das veias das pernas ocluem as artérias pulmonares. A pós-carga do ventrículo direito sobe de repente e ele dilata.", vista: "anterior", zoom: 1.1, alvo: [-0.5, 3, 0], efeitos: [{ t: "trombo", l: "ape", em: 0.55, tam: 5 }, { t: "trombo", l: "apd", em: 0.6, tam: 4.5 }], destaque: ["tp"] },
      { titulo: "Trajeto venoso", texto: "Da veia femoral à cava inferior, aurícula direita, ventrículo direito e artéria pulmonar, sobre um fio-guia rígido.", atencao: "Passar a tricúspide sem prender as cordas: um cateter grande pode rompê-las.", vista: "anterior", zoom: 0.9, cat: { asp: [0, 0.86] }, efeitos: [{ t: "trombo", l: "ape", em: 0.55, tam: 5 }, { t: "trombo", l: "apd", em: 0.6, tam: 4.5 }] },
      { titulo: "Aspiração do trombo", texto: "O cateter encosta ao trombo e aspira. Repete-se até melhorar a perfusão e a pressão pulmonar.", atencao: "Contabilizar o sangue aspirado. Alguns sistemas filtram e devolvem-no ao doente.", vista: "anterior", zoom: 1.4, alvo: [0.8, 4.4, -1.5], cat: { asp: [0.86, 1] }, efeitos: [{ t: "trombo", l: "ape", em: 0.55, tam: 1.6 }, { t: "trombo", l: "apd", em: 0.6, tam: 4.5 }, { t: "aspirar", cateter: "asp" }] },
      { titulo: "Resultado", texto: "A pressão pulmonar desce e o ventrículo direito recupera. Mantém-se a anticoagulação e investiga-se a origem.", vista: "anterior", zoom: 1.1, alvo: [-0.5, 3, 0], cat: { asp: [1, 0.86] }, efeitos: [{ t: "contraste", linhas: ["tp", "ape", "apd"] }] },
    ] },
  { id: "eef", nome: "Estudo eletrofisiológico", grupo: "Eletrofisiologia", ref: "ESC 2019 (taquicardia supraventricular)", resumo: "Registo e estimulação elétrica no interior do coração para localizar a arritmia.",
    acesso: "Veias femorais; por vezes jugular para o seio coronário.", indicacoes: "Taquicardias supraventriculares, pré-excitação, síncope com suspeita arrítmica, estratificação de risco ventricular.",
    complicacoes: "Hematoma femoral, trombose venosa, perfuração e tamponamento, bloqueio AV, indução de arritmia sustentada.",
    vigilancia: "Desfibrilhador ligado ao doente, sinais vitais, repouso e penso compressivo femoral.",
    opacas: ["no_sa", "no_av", "his"],
    cateteres: [{ id: "ada", nome: "Aurícula direita alta", cor: 0x35d6ff, r: 0.075, eletrodos: 4, caminho: [...FEM_V, AD, AD_ALTA, [-4.85, 2.5, -0.9]] }, { id: "his", nome: "Feixe de His", cor: 0xffd23f, r: 0.075, eletrodos: 4, caminho: [...FEM_V, AD, [-2.5, -0.1, 0.1], [-1.35, 0.35, 0.35]] }, { id: "vda", nome: "Ápex do VD", cor: 0xff7ab8, r: 0.075, eletrodos: 4, caminho: [...FEM_V, ...TRI, [0.4, -2.6, 3.0], VD_AP] }, { id: "sc", nome: "Seio coronário (decapolar)", cor: 0x5ee6a8, r: 0.075, eletrodos: 10, caminho: SEIO }],
    passos: [
      { titulo: "Aurícula direita alta e His", texto: "Um cateter fica junto ao nó sinusal. Outro atravessa a parte septal da tricúspide para registar o potencial do feixe de His.", valores: "AH 55 a 125 ms · HV 35 a 55 ms", vista: "oad", zoom: 1.1, cat: { ada: [0, 1], his: [0, 1] }, destaque: ["no_sa", "his"] },
      { titulo: "Ápex do ventrículo direito", texto: "Serve para estimular o ventrículo e ver se a condução regressa à aurícula, e por onde.", vista: "oad", zoom: 1.05, cat: { ada: [1, 1], his: [1, 1], vda: [0, 1] } },
      { titulo: "Seio coronário", texto: "O cateter decapolar abraça o sulco AV esquerdo e mostra a ativação da aurícula e do ventrículo esquerdos sem entrar neles.", vista: "oae", zoom: 1.05, cat: { ada: [1, 1], his: [1, 1], vda: [1, 1], sc: [0, 1] }, destaque: ["seio"] },
      { titulo: "Estimulação e indução", texto: "Com extraestímulos tenta-se reproduzir a taquicardia. A ordem de ativação nos quatro cateteres dá o diagnóstico: reentrada nodal, via acessória, taquicardia auricular ou flutter.", atencao: "Se a taquicardia for mal tolerada: estimulação rápida para a terminar ou cardioversão sincronizada.", vista: "anterior", zoom: 1.0, cat: { ada: [1, 1], his: [1, 1], vda: [1, 1], sc: [1, 1] }, efeitos: [{ t: "sinal", em: [-4.85, 2.5, -0.9] }, { t: "sinal", em: VD_AP }] },
    ] },
  { id: "abl_fa", nome: "Ablação de fibrilhação auricular", grupo: "Eletrofisiologia", ref: "ESC 2024 (fibrilhação auricular)", resumo: "Isolamento elétrico das veias pulmonares.",
    acesso: "Veia femoral e punção transseptal.", indicacoes: "FA paroxística, como possível primeira opção para controlo do ritmo. FA persistente, sobretudo quando os antiarrítmicos falharam ou não são tolerados.",
    complicacoes: "Tamponamento, AVC, lesão do nervo frénico, estenose das veias pulmonares e fístula auriculoesofágica (rara, mas grave).",
    vigilancia: "Hipotensão súbita = excluir tamponamento. Estado neurológico, local femoral. Febre, disfagia ou défices neurológicos nas semanas seguintes: suspeitar de fístula e não fazer endoscopia antes de TAC.",
    opacas: ["vpse", "vpie", "vpsd", "vpid", "fossa"], ocultas: ["ao_desc", "ape", "apd", "tp", "ao_arco", "ao_asc", "tbc", "carotida", "subclavia"],
    cateteres: [{ id: "bainha", nome: "Bainha transseptal", cor: 0x35d6ff, r: 0.11, caminho: TRANSSEPTAL }, { id: "abl_e", nome: "Cateter de ablação", cor: 0xff7a3d, r: 0.075, caminho: [...TRANSSEPTAL, AE, [0.3, 2.9, -3.4], [0.9, 3.7, -3.2]] }, { id: "abl_d", nome: "Cateter de ablação", cor: 0xff7a3d, r: 0.075, caminho: [...TRANSSEPTAL, AE, [-2.2, 2.5, -3.7], [-3.4, 2.2, -4.0]] }],
    passos: [
      { titulo: "Punção transseptal", texto: "Da veia femoral à aurícula direita. A agulha atravessa a fossa oval para a aurícula esquerda, guiada por ecografia (transesofágica ou intracardíaca) e radioscopia.", atencao: "Excluir antes trombo no apêndice. Heparina para manter um ACT de pelo menos 300 s.", vista: "oae", zoom: 1.2, alvo: [-1.8, 0.5, -1.5], cat: { bainha: [0, 1] }, destaque: ["fossa"] },
      { titulo: "Veias pulmonares esquerdas", texto: "Lesões contíguas à volta do óstio comum das veias esquerdas, com radiofrequência, crioablação ou campo elétrico pulsado.", atencao: "A parede posterior está encostada ao esófago: limitar a energia e vigiar a temperatura.", vista: "posterior", zoom: 1.5, alvo: [-1, 2.6, -3], cat: { bainha: [1, 1], abl_e: [0.75, 1] }, efeitos: [{ t: "lesoes", pontos: anel([0.62, 3.35, -3.55], [0.75, 0.35, -0.55], 1.45, 24) }], destaque: ["vpse", "vpie"] },
      { titulo: "Veias pulmonares direitas", texto: "Repete-se à volta das veias direitas.", atencao: "Na crioablação, estimular o nervo frénico e parar se o diafragma deixar de contrair.", vista: "posterior", zoom: 1.5, alvo: [-1.5, 2.4, -3], cat: { bainha: [1, 1], abl_d: [0.75, 1] }, efeitos: [{ t: "lesoes", pontos: anel([0.62, 3.35, -3.55], [0.75, 0.35, -0.55], 1.45, 24) }, { t: "lesoes", pontos: anel([-3.95, 2.25, -3.75], [-0.8, -0.3, -0.5], 1.35, 24) }], destaque: ["vpsd", "vpid"] },
      { titulo: "Confirmar o isolamento", texto: "Os sinais das veias desaparecem ou ficam dissociados: os focos já não chegam à aurícula. Mantém-se a anticoagulação pelo menos 2 meses e depois conforme o risco de AVC.", vista: "posterior", zoom: 1.3, alvo: [-1.4, 2.4, -3], cat: { bainha: [1, 0.8] }, efeitos: [{ t: "lesoes", pontos: [...anel([0.62, 3.35, -3.55], [0.75, 0.35, -0.55], 1.45, 24), ...anel([-3.95, 2.25, -3.75], [-0.8, -0.3, -0.5], 1.35, 24)], cor: 0xf4f0e8 }] },
    ] },
  { id: "abl_flutter", nome: "Ablação de flutter típico", grupo: "Eletrofisiologia", ref: "ESC 2019 (taquicardia supraventricular)", resumo: "Linha de bloqueio no istmo cavotricuspídeo.",
    acesso: "Veia femoral.", indicacoes: "Flutter auricular típico recorrente ou mal tolerado. Taxa de sucesso superior a 90 %.",
    complicacoes: "Hematoma femoral, bloqueio AV (raro), tamponamento, lesão da coronária direita (rara).",
    vigilancia: "Ritmo e PR no monitor, local femoral. Manter a anticoagulação segundo o risco: a FA aparece depois em muitos doentes.",
    opacas: ["tricuspide", "istmo", "vci"], ocultas: ["ao_desc"],
    cateteres: [{ id: "abl", nome: "Cateter de ablação", cor: 0xff7a3d, r: 0.085, caminho: [...VCI, [-3.65, -2.2, -0.9], [-3.35, -2.6, 0.1], [-3.2, -3.45, 0.5]] }, { id: "sc", nome: "Seio coronário", cor: 0x5ee6a8, r: 0.07, eletrodos: 10, caminho: SEIO }],
    passos: [
      { titulo: "O circuito", texto: "No flutter típico o impulso roda à volta do anel tricúspide, em geral a cerca de 300 por minuto. Com condução 2:1, o pulso anda pelos 150.", vista: "oae", zoom: 1.2, alvo: [-2.4, -1, 0.5], cat: { sc: [0, 1] }, efeitos: [{ t: "lesoes", pontos: anel(mais(VALVULAS.tricuspide, -0.5), VALVULAS.tricuspide.n, 2.35, 40), cor: 0xffd23f }], destaque: ["tricuspide"] },
      { titulo: "Linha no istmo", texto: "O cateter cria lesões seguidas desde o anel tricúspide até à veia cava inferior, o corredor estreito por onde o circuito tem de passar.", atencao: "Dor é frequente junto à cava inferior: reforçar a analgesia.", vista: "oad", zoom: 1.6, alvo: [-3.4, -2, 0], cat: { sc: [1, 1], abl: [0, 1] }, efeitos: [{ t: "lesoes", pontos: ISTMO }], destaque: ["istmo"] },
      { titulo: "Bloqueio bidirecional", texto: "Estimula-se dos dois lados da linha. Se o impulso não a atravessa em nenhum sentido, o circuito acabou.", vista: "oae", zoom: 1.2, alvo: [-2.4, -1, 0.5], cat: { sc: [1, 1], abl: [1, 0.8] }, efeitos: [{ t: "lesoes", pontos: ISTMO, cor: 0xf4f0e8 }, { t: "sinal", em: [-2.2, -2.4, -1.0] }] },
    ] },
  { id: "abl_trnav", nome: "Ablação de reentrada nodal (TRNAV)", grupo: "Eletrofisiologia", ref: "ESC 2019 (taquicardia supraventricular)", resumo: "Modificação da via lenta no triângulo de Koch.",
    acesso: "Veia femoral.", indicacoes: "Taquicardia supraventricular recorrente por reentrada nodal. É a causa mais comum de TSV regular. Sucesso superior a 95 %.",
    complicacoes: "Bloqueio AV com necessidade de pacemaker (cerca de 1 % ou menos), hematoma femoral.",
    vigilancia: "PR e condução AV durante e após, local femoral.",
    opacas: ["no_av", "his", "koch", "seio"], ocultas: ["ao_desc"],
    cateteres: [{ id: "his", nome: "Feixe de His", cor: 0xffd23f, r: 0.07, eletrodos: 4, caminho: [...FEM_V, AD, [-2.5, -0.1, 0.1], [-1.35, 0.35, 0.35]] }, { id: "sc", nome: "Seio coronário", cor: 0x5ee6a8, r: 0.07, eletrodos: 10, caminho: SEIO }, { id: "abl", nome: "Cateter de ablação", cor: 0xff7a3d, r: 0.085, caminho: [...VCI, [-3.4, -1.9, -1.1], [-2.6, -2.1, -0.5], [-1.92, -2.55, -0.68]] }],
    passos: [
      { titulo: "Localizar o nó e o His", texto: "O cateter do His marca a zona a evitar e o do seio coronário marca a base do triângulo de Koch.", vista: "oad", zoom: 1.7, alvo: [-2.4, -0.7, 0], cat: { his: [0, 1], sc: [0, 1] }, destaque: ["no_av", "koch"] },
      { titulo: "Ablação da via lenta", texto: "Aplica-se energia na base do triângulo, junto ao óstio do seio coronário, longe do nó compacto. Um ritmo juncional lento durante a aplicação é sinal de bom local.", atencao: "Parar de imediato se houver ritmo juncional rápido, PR a prolongar ou perda da condução ventrículo-aurícula.", vista: "oad", zoom: 2.0, alvo: [-2.4, -1.1, -0.3], cat: { his: [1, 1], sc: [1, 1], abl: [0, 1] }, efeitos: [{ t: "lesoes", pontos: [[-1.86, -2.59, -0.7], [-1.8, -2.4, -0.78], [-1.71, -2.7, -0.88], [-2.02, -2.82, -0.76]] }] },
      { titulo: "Testar", texto: "Repete-se a estimulação, por vezes com isoprenalina. A taquicardia já não se consegue induzir e a condução AV mantém-se normal.", vista: "oad", zoom: 1.4, alvo: [-2.2, -0.5, 0], cat: { his: [1, 1], sc: [1, 1], abl: [1, 0.75] }, efeitos: [{ t: "sinal", em: [-1.35, 0.35, 0.35] }] },
    ] },
  { id: "tavi", nome: "TAVI", grupo: "Dispositivos", ref: "ESC/EACTS 2025 (doença valvular)", resumo: "Implante de uma válvula aórtica biológica por cateter.",
    acesso: "Artéria femoral (preferida); alternativas: subclávia, carótida ou ápex.", indicacoes: "Estenose aórtica grave a partir dos 70 anos, com válvula tricúspide e anatomia adequada, ou com risco cirúrgico aumentado. A decisão é da Heart Team.",
    complicacoes: "Bloqueio AV com necessidade de pacemaker, AVC, complicações vasculares, regurgitação paravalvular, oclusão coronária, rotura do anel.",
    vigilancia: "Ritmo contínuo (bloqueio AV tardio), estado neurológico, pulsos e local femoral, hemoglobina, função renal.",
    opacas: ["aortica", "his", "tce", "cd"], ocultas: ["ape", "vcs"],
    cateteres: [{ id: "fio", nome: "Fio rígido no VE", cor: 0xf5f7ff, r: 0.04, caminho: [...FEM_A, VALVULAS.aortica.c, VSVE, VE, VE_AP] }, { id: "sis", nome: "Sistema de entrega", cor: 0x35d6ff, r: 0.17, caminho: [...FEM_A, VALVULAS.aortica.c, VSVE] }],
    passos: [
      { titulo: "Fio no ventrículo esquerdo", texto: "Da artéria femoral à aorta e, de forma retrógrada, através da válvula estenosada. Um fio rígido com a ponta enrolada fica no ventrículo.", atencao: "Pacemaker provisório pronto. O fio pode perfurar o ventrículo.", vista: "oae", zoom: 0.85, alvo: [0, 1.5, -1], cat: { fio: [0, 1] }, destaque: ["aortica"] },
      { titulo: "Posicionar a prótese", texto: "A prótese comprimida avança até ao anel. A altura decide-se com aortografia: alta demais pode tapar as coronárias, baixa demais comprime o feixe de His.", vista: "oae", zoom: 1.6, alvo: [-1.2, 2.2, -0.7], cat: { fio: [1, 1], sis: [0.4, 1] }, efeitos: [{ t: "tavi", expansao: 0.35 }], destaque: ["his"] },
      { titulo: "Libertar a válvula", texto: "Nas próteses expansíveis por balão, faz-se estimulação ventricular rápida (cerca de 180 por minuto) para reduzir a ejeção durante a expansão. As autoexpansíveis abrem aos poucos.", atencao: "Durante a estimulação rápida a pressão cai: fazer curto e confirmar a recuperação.", vista: "oae", zoom: 1.8, alvo: [-1.2, 2.2, -0.7], cat: { fio: [1, 1], sis: [1, 0.86] }, efeitos: [{ t: "tavi", expansao: 1 }, { t: "sinal", em: VD_AP }] },
      { titulo: "Confirmar o resultado", texto: "Ecografia e aortografia: gradiente baixo, sem regurgitação importante e com coronárias permeáveis.", atencao: "Bloqueio de ramo esquerdo novo ou PR a prolongar: manter monitorização e a possibilidade de estimulação.", vista: "anterior", zoom: 1.2, alvo: [-0.8, 2.2, -0.4], efeitos: [{ t: "tavi", expansao: 1 }, { t: "contraste", linhas: ["tce", "da", "cx", "cd"] }] },
    ] },
  { id: "pacemaker", nome: "Pacemaker, CDI e ressincronização", grupo: "Dispositivos", ref: "ESC 2021 (pacing e ressincronização)", resumo: "Elétrodos na aurícula direita, no ventrículo direito e, na ressincronização, numa veia do VE.",
    acesso: "Veia axilar, cefálica ou subclávia, em geral à esquerda.", indicacoes: "Bloqueio AV de alto grau, doença do nó sinusal sintomática; CDI na prevenção de morte súbita; ressincronização na insuficiência cardíaca com FE de 35 % ou menos e QRS largo.",
    complicacoes: "Pneumotórax, hematoma da loca, deslocamento de elétrodo, perfuração, infeção.",
    vigilancia: "Monitor (captura e deteção), radiografia de tórax, penso e loca, limitar a elevação do braço nas primeiras semanas.",
    opacas: ["no_sa", "no_av", "his", "seio", "vpve"], ocultas: ["ao_arco", "ao_asc", "tbc", "carotida", "subclavia", "tp", "ape", "apd"],
    cateteres: [{ id: "ad", nome: "Elétrodo auricular", cor: 0x35d6ff, r: 0.07, eletrodos: 2, caminho: [[2.4, 13.2, -0.8], [0.6, 11.2, -0.6], [-1.8, 9.6, -0.5], [-4.0, 8.2, -0.8], { l: "vcs", de: 0.15 }, AD_ALTA, [-3.6, 0.4, 0.6], [-3.3, 1.6, 1.3], [-3.0, 2.6, 1.1]] }, { id: "vd", nome: "Elétrodo ventricular direito", cor: 0xff7ab8, r: 0.08, eletrodos: 2, caminho: [[2.4, 13.4, -0.7], [0.6, 11.4, -0.5], [-1.8, 9.8, -0.4], [-4.1, 8.3, -0.7], { l: "vcs", de: 0.15 }, AD_ALTA, ...TRI, [0.4, -2.6, 3.0], VD_AP] }, { id: "ve", nome: "Elétrodo do VE (seio coronário)", cor: 0x5ee6a8, r: 0.06, eletrodos: 4, caminho: [[2.4, 13.3, -0.9], [0.6, 11.3, -0.7], [-1.8, 9.7, -0.6], [-4.1, 8.2, -0.9], { l: "vcs", de: 0.15 }, AD_ALTA, [-3.1, -1.0, -0.7], [-2.25, -2.6, -0.9], { l: "seio", de: 0.88, ate: 0.42 }, [2.6, 0.2, -3.6], [4.2, -0.7, -2.6], [5.3, -1.7, -0.8]] }],
    passos: [
      { titulo: "Elétrodo do ventrículo direito", texto: "Entra pela veia axilar ou subclávia, desce pela cava superior, passa a tricúspide e fixa-se no ápex ou no septo do VD. No CDI é este elétrodo que tem a bobina de choque.", valores: "Limiar até cerca de 1 V · onda R de 5 mV ou mais", vista: "anterior", zoom: 0.85, alvo: [-0.5, 2.6, 0], cat: { vd: [0, 1] }, destaque: ["vd"] },
      { titulo: "Elétrodo da aurícula direita", texto: "Fica no apêndice auricular direito, com uma curva em J. Permite manter a sequência aurícula-ventrículo (modo DDD).", vista: "anterior", zoom: 0.95, alvo: [-1.2, 2, 0], cat: { vd: [1, 1], ad: [0, 1] }, destaque: ["ad"] },
      { titulo: "Elétrodo do ventrículo esquerdo", texto: "Na ressincronização, um terceiro elétrodo entra pelo seio coronário até uma veia lateral. Os dois ventrículos voltam a contrair ao mesmo tempo.", atencao: "Pode estimular o nervo frénico: soluços ou contrações do diafragma obrigam a reprogramar.", vista: "oae", zoom: 0.95, alvo: [0, 1, 0], cat: { vd: [1, 1], ad: [1, 1], ve: [0, 1] }, destaque: ["seio", "vpve"] },
      { titulo: "Estimulação", texto: "O gerador fica numa loca abaixo da clavícula e testa-se a captura em cada elétrodo.", vista: "anterior", zoom: 0.85, alvo: [-0.5, 2.6, 0], cat: { vd: [1, 1], ad: [1, 1], ve: [1, 1] }, efeitos: [{ t: "sinal", em: VD_AP }, { t: "sinal", em: [-3.0, 2.6, 1.1] }, { t: "sinal", em: [5.3, -1.7, -0.8] }] },
    ] },
  { id: "aae", nome: "Encerramento do apêndice auricular", grupo: "Dispositivos", ref: "ESC 2024 (fibrilhação auricular)", resumo: "Oclusão do apêndice auricular esquerdo para prevenir AVC na fibrilhação auricular.",
    acesso: "Veia femoral e punção transseptal.", indicacoes: "FA com risco de AVC e contraindicação à anticoagulação oral prolongada.",
    complicacoes: "Tamponamento, embolização do dispositivo, AVC, trombo sobre o dispositivo, fuga residual.",
    vigilancia: "Pressão arterial e sinais de tamponamento, estado neurológico, esquema antitrombótico e ecografia de controlo.",
    opacas: ["aae", "fossa"], ocultas: ["ao_desc", "ape", "apd", "tp", "ao_arco", "ao_asc", "tbc", "carotida", "subclavia"],
    cateteres: [{ id: "bainha", nome: "Bainha de entrega", cor: 0x35d6ff, r: 0.12, caminho: [...TRANSSEPTAL, AE, [-0.1, 2.9, -2.9], [0.55, 3.9, -2.35], [0.72, 4.4, -1.6]] }],
    passos: [
      { titulo: "Transseptal baixa e posterior", texto: "A bainha atravessa a fossa oval num ponto baixo e posterior, que dá melhor alinhamento com o apêndice.", vista: "oad", zoom: 1.2, alvo: [-1.5, 0.8, -1.5], cat: { bainha: [0, 0.8] }, destaque: ["fossa"] },
      { titulo: "Medir e entrar no apêndice", texto: "Mede-se o apêndice por ecografia transesofágica e angiografia. A bainha avança com cuidado: a parede é muito fina.", atencao: "É o momento de maior risco de perfuração.", vista: "esquerda", zoom: 1.7, alvo: [0.4, 3.4, -1.8], cat: { bainha: [0.8, 1] }, destaque: ["aae"] },
      { titulo: "Libertar o oclusor", texto: "O dispositivo abre na entrada do apêndice. Confirmam-se posição, estabilidade, compressão e ausência de fuga antes de o soltar.", vista: "esquerda", zoom: 2.3, alvo: [0.6, 3.9, -1.6], cat: { bainha: [1, 0.9] }, efeitos: [{ t: "oclusor", em: [0.74, 4.52, -1.4], n: [0.02, 0.32, 0.95], r: 0.46 }] },
    ] },
  { id: "bia", nome: "Balão intra-aórtico", grupo: "Suporte", ref: "ESC 2023 (síndromes coronárias agudas)", resumo: "Contrapulsação na aorta descendente: insufla em diástole e desinsufla antes da sístole.",
    acesso: "Artéria femoral.", indicacoes: "Complicações mecânicas do enfarte (insuficiência mitral aguda, rotura do septo) e ponte em casos escolhidos. Não é recomendado por rotina no choque cardiogénico do enfarte.",
    complicacoes: "Isquemia do membro, hemorragia, trombocitopenia, rotura do balão, oclusão da subclávia ou das renais por má posição.",
    vigilancia: "Pulsos e perfusão do membro e do braço esquerdo, diurese, plaquetas, sincronização. Sangue na linha de gás = rotura do balão: parar.",
    opacas: ["ao_desc", "ao_arco", "ao_asc", "da", "cx", "cd", "tce"], ocultas: ["vci", "vpie", "vpse", "vpsd", "vpid", "ape", "apd"],
    cateteres: [{ id: "bia", nome: "Cateter do balão", cor: 0x35d6ff, r: 0.09, caminho: [{ l: "aorta", de: 1, ate: 0.46 }] }],
    passos: [
      { titulo: "Posição", texto: "O balão sobe da artéria femoral até à aorta descendente. A ponta fica 1 a 2 cm abaixo da subclávia esquerda e a base acima das artérias renais.", atencao: "Confirmar por radioscopia ou radiografia. Contraindicado na insuficiência aórtica importante e na dissecção da aorta.", vista: "esquerda", zoom: 0.85, alvo: [-0.5, 0.8, -2.5], cat: { bia: [0, 1] }, destaque: ["ao_desc", "subclavia"] },
      { titulo: "Contrapulsação", texto: "Insufla quando a válvula aórtica fecha (incisura dícrota) e aumenta a pressão diastólica e o fluxo coronário. Desinsufla mesmo antes da sístole e reduz a pós-carga.", atencao: "Insuflação precoce ou desinsuflação tardia aumentam o trabalho do ventrículo: verificar os tempos na curva 1:2.", vista: "esquerda", zoom: 0.85, alvo: [-0.5, 0.8, -2.5], cat: { bia: [1, 1] }, efeitos: [{ t: "bia" }, { t: "contraste", linhas: ["tce", "da", "cx", "cd"] }] },
    ] },
];
