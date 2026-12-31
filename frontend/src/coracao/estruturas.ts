/** Estruturas do coração 3D. Malhas: Human Reference Atlas (CC BY 4.0). O sistema de condução e os pontos de interesse são esquemáticos.
 *  Coordenadas em cm, centradas no coração: +x = esquerda do doente, +y = cima, +z = frente. */
import marcos from "./marcos.json";

export type P3 = [number, number, number];
export type Camada = "camaras" | "valvulas" | "papilares" | "arterias" | "veias" | "vasos" | "conducao" | "pontos";
export interface Estrutura {
  id: string; nome: string; camada: Camada; malhas: string[]; cor: number;
  desc: string; funcao: string; clinica: string;
  principal?: boolean; // aparece nas legendas por omissão
  exp?: P3; // para onde vai na vista expandida (por omissão, para fora do centro)
  ancora?: P3; // onde a legenda toca (por omissão, calculado)
  linha?: { p: P3[]; r: number }[]; // estruturas desenhadas por nós (condução)
}

export const CAMADAS: { id: Camada; nome: string; cor: string }[] = [
  { id: "camaras", nome: "Câmaras e septo", cor: "#c2564a" },
  { id: "valvulas", nome: "Válvulas", cor: "#f0e0b0" },
  { id: "papilares", nome: "Músculos papilares", cor: "#e08a78" },
  { id: "arterias", nome: "Artérias coronárias", cor: "#e5342b" },
  { id: "veias", nome: "Veias cardíacas", cor: "#4f7fe0" },
  { id: "vasos", nome: "Grandes vasos", cor: "#b06ad0" },
  { id: "conducao", nome: "Sistema de condução", cor: "#ffd23f" },
  { id: "pontos", nome: "Pontos de interesse", cor: "#5ee6a8" },
];

const ART = 0xd01a12, VEIA = 0x2a56b8, OXI = 0xc02a1e, AMARELO = 0xffd23f, PONTO = 0x5ee6a8;

// Condução (esquemática), apoiada nos marcos anatómicos do modelo
export const NO_SA: P3 = [-5.0, 2.9, -0.9], NO_AV: P3 = [-1.8, -0.45, -0.72], HIS: P3 = [-1.05, 0.75, 0.05];
const interno: P3[][] = [
  [NO_SA, [-3.6, 3.3, 0.2], [-2.5, 1.9, -0.2], [-2.1, 0.7, -0.8], NO_AV],
  [NO_SA, [-3.9, 2.6, -1.8], [-2.9, 1.2, -1.9], [-2.3, 0.3, -1.4], NO_AV],
  [NO_SA, [-6.0, 1.6, -0.6], [-5.8, -1.0, -0.8], [-4.2, -2.4, -1.5], [-2.9, -1.4, -1.4], NO_AV],
];
export const COND = {
  internodais: interno,
  bachmann: [NO_SA, [-3.9, 3.6, -1.4], [-2.2, 3.5, -2.0], [-0.6, 3.2, -2.3]] as P3[],
  his: [NO_AV, [-1.6, 0.3, -0.35], HIS] as P3[],
  direito: [HIS, [-0.1, 0.0, 1.35], [0.9, -1.5, 2.9], [1.9, -2.9, 4.0], [1.0, -3.0, 4.5], [-0.3, -2.4, 4.4]] as P3[],
  esquerdo: [HIS, [-0.35, 0.65, 0.2], [0.35, 0.25, 0.6]] as P3[],
  anterior: [[0.35, 0.25, 0.6], [1.7, 0.1, 1.6], [3.3, -1.0, 2.6], [4.4, -2.0, 2.4], [4.7, -1.4, 0.6]] as P3[],
  posterior: [[0.35, 0.25, 0.6], [1.2, -1.2, 1.3], [2.6, -2.9, 2.6], [3.5, -3.3, 1.8], [3.3, -2.7, 0.2]] as P3[],
};

export const ESTRUTURAS: Estrutura[] = [
  // ---- câmaras
  { id: "ve", nome: "Ventrículo esquerdo", camada: "camaras", malhas: ["left_ventricle"], cor: 0x9c2f26, principal: true, exp: [3.4, -0.6, -0.6],
    desc: "Câmara de parede mais espessa (cerca de 6 a 10 mm em diástole), em forma de cone, que constitui o ápex e a face lateral do coração.",
    funcao: "Ejeta o sangue oxigenado para a aorta contra a resistência sistémica. Fração de ejeção normal: cerca de 52 a 72 % no homem e 54 a 74 % na mulher (ecografia 2D).",
    clinica: "Enfarte, insuficiência cardíaca, hipertrofia por hipertensão ou estenose aórtica. O trombo apical é uma complicação do enfarte anterior." },
  { id: "vd", nome: "Ventrículo direito", camada: "camaras", malhas: ["right_ventricle"], cor: 0xa83c30, principal: true, exp: [-2.0, -1.2, 3.4],
    desc: "Câmara mais anterior, logo atrás do esterno, com parede fina (3 a 5 mm) e muito trabeculada. Termina no infundíbulo, por baixo da válvula pulmonar.",
    funcao: "Ejeta o sangue venoso para a artéria pulmonar, um circuito de baixa pressão.",
    clinica: "Tolera mal aumentos bruscos de pós-carga (embolia pulmonar). O enfarte do VD acompanha muitos enfartes inferiores: atenção à hipotensão com nitratos. É onde fica o elétrodo ventricular do pacemaker." },
  { id: "septo", nome: "Septo interventricular", camada: "camaras", malhas: ["interventricular_septum"], cor: 0x8f2a20, principal: true, exp: [0.6, -1.6, 0.8],
    desc: "Parede entre os dois ventrículos: porção muscular, espessa, e porção membranosa, pequena, junto às válvulas aórtica e tricúspide.",
    funcao: "Contribui para a ejeção dos dois ventrículos e aloja o feixe de His e os seus ramos.",
    clinica: "Comunicação interventricular (congénita ou por rotura pós-enfarte), hipertrofia septal obstrutiva, estimulação da área do ramo esquerdo." },
  { id: "ae", nome: "Aurícula esquerda", camada: "camaras", malhas: ["left_cardiac_atrium"], cor: 0xb85a48, principal: true, exp: [0.8, 1.8, -4.0],
    desc: "Câmara mais posterior, em contacto com o esófago. Recebe habitualmente quatro veias pulmonares.",
    funcao: "Reservatório, conduta e bomba: a contração auricular dá cerca de 20 a 30 % do enchimento ventricular em repouso.",
    clinica: "Dilata na doença mitral e na hipertensão. É a câmara-chave da fibrilhação auricular: os focos iniciam-se sobretudo nas veias pulmonares." },
  { id: "ad", nome: "Aurícula direita", camada: "camaras", malhas: ["right_cardiac_atrium"], cor: 0xb8604e, principal: true, exp: [-3.8, 0.9, -0.4],
    desc: "Recebe as veias cavas superior e inferior e o seio coronário. Contém o nó sinusal, o nó auriculoventricular e a fossa oval.",
    funcao: "Recebe o retorno venoso sistémico. Pressão média normal: 2 a 6 mmHg.",
    clinica: "Porta de entrada dos cateteres venosos. O flutter típico roda à volta da válvula tricúspide e passa pelo istmo cavotricuspídeo." },
  // ---- válvulas
  { id: "mitral", nome: "Válvula mitral", camada: "valvulas", malhas: ["mitral_valve"], cor: 0xf3e6c4, principal: true, exp: [1.8, 1.2, -1.8],
    desc: "Dois folhetos (anterior e posterior) presos por cordas tendinosas a dois músculos papilares. Área normal: 4 a 6 cm².",
    funcao: "Deixa passar o sangue da aurícula para o ventrículo esquerdo em diástole e impede o refluxo em sístole.",
    clinica: "Insuficiência (degenerativa ou funcional), tratável por cirurgia ou reparação percutânea bordo a bordo. Estenose, quase sempre reumática." },
  { id: "tricuspide", nome: "Válvula tricúspide", camada: "valvulas", malhas: ["tricuspid_valve"], cor: 0xf0dfb8, principal: true, exp: [-1.9, -0.2, 1.4],
    desc: "Três folhetos (anterior, posterior e septal). É a maior das válvulas e a mais próxima do ápex.",
    funcao: "Separa a aurícula do ventrículo direito.",
    clinica: "Insuficiência funcional por dilatação do anel. Pode ser lesada por elétrodos. É o local mais típico de endocardite em utilizadores de drogas injetáveis." },
  { id: "aortica", nome: "Válvula aórtica", camada: "valvulas", malhas: ["aortic_valve"], cor: 0xf6ecd0, principal: true, exp: [0.2, 2.4, 0.6],
    desc: "Três cúspides em forma de bolso (coronária direita, coronária esquerda e não coronária). Por cima ficam os seios de Valsalva, com os óstios coronários. Área normal: 3 a 4 cm².",
    funcao: "Abre em sístole e fecha em diástole. É no início da diástole que se dá a maior parte do fluxo coronário esquerdo.",
    clinica: "Estenose aórtica grave: área de 1 cm² ou menos, ou gradiente médio de 40 mmHg ou mais. Trata-se por cirurgia ou TAVI. O feixe de His passa logo abaixo, daí o risco de bloqueio AV." },
  { id: "pulmonar", nome: "Válvula pulmonar", camada: "valvulas", malhas: ["pulmonary_valve"], cor: 0xf0e4c0, principal: true, exp: [0.8, 2.8, 2.4],
    desc: "Três cúspides semilunares, à frente e à esquerda da válvula aórtica.",
    funcao: "Impede o refluxo da artéria pulmonar para o ventrículo direito.",
    clinica: "Estenose congénita, insuficiência após correção da tetralogia de Fallot, implante percutâneo de válvula pulmonar." },
  // ---- papilares
  { id: "pap_al", nome: "Papilar anterolateral (VE)", camada: "papilares", malhas: ["papillary_muscle_of_heart_anterolateral"], cor: 0xb84a3a, exp: [3.0, 0.6, 1.2],
    desc: "Músculo papilar do ventrículo esquerdo, ligado aos dois folhetos mitrais por cordas tendinosas.", funcao: "Contrai em sístole e impede o prolapso dos folhetos.",
    clinica: "Tem habitualmente dupla irrigação (descendente anterior e circunflexa), por isso rompe menos." },
  { id: "pap_pm", nome: "Papilar posteromedial (VE)", camada: "papilares", malhas: ["papillary_muscle_of_heart_posteromedial"], cor: 0xb84a3a, exp: [2.6, -1.4, 1.4],
    desc: "Segundo músculo papilar do ventrículo esquerdo.", funcao: "Suporta os dois folhetos mitrais.",
    clinica: "Irrigação habitualmente única (descendente posterior): é o que mais rompe após enfarte inferior, com insuficiência mitral aguda e edema pulmonar." },
  { id: "pap_a", nome: "Papilar anterior (VD)", camada: "papilares", malhas: ["papillary_muscle_of_heart_anterior"], cor: 0xb84a3a, exp: [-1.0, -1.6, 3.0],
    desc: "O maior papilar do ventrículo direito. Recebe a banda moderadora.", funcao: "Suporta os folhetos anterior e posterior da tricúspide.", clinica: "A banda moderadora conduz o ramo direito e pode dar origem a extrassístoles ventriculares." },
  { id: "pap_m", nome: "Papilar medial (VD)", camada: "papilares", malhas: ["papillary_muscle_of_heart_medial"], cor: 0xb84a3a, exp: [-0.6, -2.4, 2.2],
    desc: "Pequeno papilar junto ao septo.", funcao: "Suporta os folhetos anterior e septal da tricúspide.", clinica: "Ponto de referência cirúrgico para o trajeto do ramo direito." },
  { id: "pap_p", nome: "Papilar posterior (VD)", camada: "papilares", malhas: ["papillary_muscle_of_heart_posterior"], cor: 0xb84a3a, exp: [-1.8, -2.6, 2.0],
    desc: "Papilar inferior do ventrículo direito, de forma variável.", funcao: "Suporta os folhetos posterior e septal da tricúspide.", clinica: "O seu afastamento na dilatação do VD agrava a insuficiência tricúspide." },
  { id: "cordas", nome: "Cordas tendinosas", camada: "papilares", malhas: [], cor: 0xf5ead0, exp: [2.2, 0.2, 0.2],
    desc: "Cordões fibrosos que ligam os papilares ao bordo livre dos folhetos. Desenhadas de forma esquemática: o atlas de origem não as inclui.", funcao: "Impedem que os folhetos virem para a aurícula durante a sístole.",
    clinica: "A rotura (degenerativa, por endocardite ou trauma) causa insuficiência aguda, com um folheto solto na ecografia." },
  // ---- coronárias
  { id: "tce", nome: "Tronco comum", camada: "arterias", malhas: ["left_coronary_artery"], cor: ART, exp: [1.2, 1.8, 1.6],
    desc: "Nasce no seio coronário esquerdo e divide-se em descendente anterior e circunflexa.", funcao: "Irriga a maior parte do ventrículo esquerdo.",
    clinica: "Estenose de 50 % ou mais é considerada significativa. A oclusão aguda dá choque cardiogénico." },
  { id: "da", nome: "Descendente anterior", camada: "arterias", malhas: ["left_anterior_descending_artery"], cor: ART, principal: true, exp: [1.6, 0.4, 3.0],
    desc: "Corre no sulco interventricular anterior até ao ápex. Dá ramos septais e diagonais.", funcao: "Irriga a parede anterior, o ápex e os dois terços anteriores do septo.",
    clinica: "Oclusão: enfarte anterior (supradesnivelamento em V1 a V4), com risco de disfunção do VE, bloqueio de ramo e trombo apical." },
  { id: "diag", nome: "Ramo diagonal", camada: "arterias", malhas: ["diagonal_branch_of_anterior_descending_branch_of_left_coro"], cor: ART, exp: [2.6, 1.0, 2.0],
    desc: "Ramo da descendente anterior para a parede anterolateral.", funcao: "Irriga a parede anterolateral do VE.", clinica: "Oclusão: alterações em DI e aVL, por vezes discretas." },
  { id: "cx", nome: "Circunflexa", camada: "arterias", malhas: ["diagonal_branch_of_left_anterior_descending_artery"], cor: ART, principal: true, exp: [2.4, 1.4, -2.6],
    desc: "Corre no sulco auriculoventricular esquerdo, para trás. Dá os ramos marginais. (No atlas de origem esta malha tem outro nome; o trajeto é o da circunflexa.)",
    funcao: "Irriga a parede lateral e, em cerca de 10 % das pessoas (dominância esquerda), também a inferior.",
    clinica: "A oclusão pode não dar supradesnivelamento no ECG de 12 derivações: procurar em V7 a V9." },
  { id: "marg", nome: "Marginal esquerda", camada: "arterias", malhas: ["left_marginal_branch"], cor: ART, exp: [3.2, 0.8, -1.8],
    desc: "Ramo da circunflexa ao longo do bordo esquerdo (marginal obtusa).", funcao: "Irriga a parede lateral do VE.", clinica: "Enfarte lateral: DI, aVL, V5 e V6." },
  { id: "cd", nome: "Coronária direita", camada: "arterias", malhas: ["right_coronary_artery"], cor: ART, principal: true, exp: [-2.6, 0.2, 2.6],
    desc: "Nasce no seio coronário direito e contorna o coração no sulco auriculoventricular direito.", funcao: "Irriga o VD, a parede inferior e, na maioria das pessoas, os nós sinusal (cerca de 60 %) e AV (cerca de 90 %).",
    clinica: "Oclusão: enfarte inferior (DII, DIII e aVF), com bradicardia e bloqueio AV. Fazer V3R e V4R para o VD." },
  { id: "marg_d", nome: "Marginal direita", camada: "arterias", malhas: ["right_marginal_artery"], cor: ART, exp: [-2.6, -1.4, 2.8],
    desc: "Ramo da coronária direita ao longo do bordo inferior (marginal aguda).", funcao: "Irriga a parede livre do VD.", clinica: "Oclusão proximal a este ramo associa-se a enfarte do VD." },
  { id: "dp", nome: "Descendente posterior", camada: "arterias", malhas: ["right_posterior_descending_artery"], cor: ART, principal: true, exp: [0.6, -3.0, 0.4],
    desc: "Corre no sulco interventricular posterior. Define a dominância: vem da coronária direita em cerca de 80 a 85 % das pessoas.", funcao: "Irriga a parede inferior e o terço posterior do septo.",
    clinica: "Enfarte inferior. Irriga o papilar posteromedial." },
  // ---- veias
  { id: "seio", nome: "Seio coronário", camada: "veias", malhas: ["coronary_sinus"], cor: VEIA, principal: true, exp: [0.4, -0.8, -3.4],
    desc: "Grande veia no sulco auriculoventricular posterior, que desemboca na aurícula direita.", funcao: "Recolhe a maior parte do sangue venoso do miocárdio.",
    clinica: "Local do cateter decapolar no estudo eletrofisiológico e via para o elétrodo do VE na ressincronização." },
  { id: "gveia", nome: "Grande veia cardíaca", camada: "veias", malhas: ["great_cardiac_vein"], cor: VEIA, exp: [2.4, 0.4, 3.4], desc: "Acompanha a descendente anterior e continua-se com o seio coronário.", funcao: "Drena a parede anterior do VE.", clinica: "Pode ser usada para mapear arritmias do topo do VE." },
  { id: "mveia", nome: "Veia cardíaca média", camada: "veias", malhas: ["middle_cardiac_vein"], cor: VEIA, exp: [1.2, -3.4, 0.4], desc: "Acompanha a descendente posterior.", funcao: "Drena a parede inferior.", clinica: "Algumas vias acessórias posterosseptais são ablacionadas aqui." },
  { id: "pveia", nome: "Pequena veia cardíaca", camada: "veias", malhas: ["small_cardiac_vein"], cor: VEIA, exp: [-2.2, -2.4, 0.6], desc: "Corre no sulco auriculoventricular direito.", funcao: "Drena parte do VD e da aurícula direita.", clinica: "Calibre e presença muito variáveis." },
  { id: "vpve", nome: "Veia posterior do VE", camada: "veias", malhas: ["posterior_vein_of_left_ventricle"], cor: VEIA, exp: [3.8, -0.8, -2.0], desc: "Veia da face posterolateral do VE.", funcao: "Drena a parede lateral para o seio coronário.", clinica: "Alvo preferido para o elétrodo do VE na ressincronização cardíaca." },
  { id: "aveia", nome: "Veias cardíacas anteriores", camada: "veias", malhas: ["anterior_cardiac_vein"], cor: VEIA, exp: [-2.4, -0.4, 3.6], desc: "Veias da face anterior do VD.", funcao: "Drenam diretamente na aurícula direita.", clinica: "Sem interesse habitual em procedimentos." },
  { id: "marshall", nome: "Veia oblíqua (Marshall)", camada: "veias", malhas: ["oblique_vein_of_left_atrium"], cor: VEIA, exp: [1.8, 1.6, -2.2], desc: "Pequena veia da parede da aurícula esquerda, vestígio da veia cava superior esquerda.", funcao: "Drena para o seio coronário.", clinica: "Pode ser alcoolizada na ablação de fibrilhação auricular persistente." },
  // ---- grandes vasos
  { id: "ao_asc", nome: "Aorta ascendente", camada: "vasos", malhas: ["ascending_aorta"], cor: OXI, principal: true, exp: [-0.6, 3.6, 0.8], desc: "Primeira porção da aorta, da válvula aórtica ao tronco braquiocefálico.", funcao: "Recebe todo o débito do VE. A sua elasticidade mantém o fluxo em diástole.", clinica: "Aneurisma e dissecção tipo A, que é uma emergência cirúrgica." },
  { id: "ao_arco", nome: "Crossa da aorta", camada: "vasos", malhas: ["aortic_arch"], cor: OXI, principal: true, exp: [-0.2, 4.6, -0.6], desc: "Curva para trás e para a esquerda, de onde saem os três troncos supra-aórticos.", funcao: "Distribui sangue à cabeça e aos membros superiores.", clinica: "Passagem dos cateteres por via femoral. As placas podem embolizar para o cérebro." },
  { id: "ao_desc", nome: "Aorta descendente", camada: "vasos", malhas: ["descending_aorta_a"], cor: OXI, exp: [1.2, 0.6, -4.6], desc: "Desce junto à coluna, por trás da aurícula esquerda.", funcao: "Irriga o tórax, o abdómen e os membros inferiores.", clinica: "É onde fica o balão intra-aórtico, abaixo da subclávia esquerda. Dissecção tipo B." },
  { id: "tbc", nome: "Tronco braquiocefálico", camada: "vasos", malhas: ["brachiocephalic_artery_a", "brachiocephalic_artery_b"], cor: OXI, exp: [-1.4, 5.4, 0.4], desc: "Primeiro ramo da crossa. Divide-se em subclávia e carótida comum direitas.", funcao: "Irriga o membro superior direito e a metade direita da cabeça.", clinica: "Trajeto dos cateteres por via radial direita." },
  { id: "carotida", nome: "Carótida comum esquerda", camada: "vasos", malhas: ["left_common_carotid_artery_a", "left_common_carotid_artery_b"], cor: OXI, exp: [0.2, 5.6, 0], desc: "Segundo ramo da crossa.", funcao: "Irriga a metade esquerda da cabeça.", clinica: "Dispositivos de proteção cerebral cobrem-na em algumas TAVI." },
  { id: "subclavia", nome: "Subclávia esquerda", camada: "vasos", malhas: ["left_subclavian_artery_a", "left_subclavian_artery_b"], cor: OXI, exp: [1.0, 5.4, -0.6], desc: "Terceiro ramo da crossa.", funcao: "Irriga o membro superior esquerdo e dá a mamária interna.", clinica: "Limite superior do balão intra-aórtico. A mamária esquerda é o enxerto preferido para a descendente anterior." },
  { id: "tp", nome: "Tronco pulmonar", camada: "vasos", malhas: ["pulmonary_trunk"], cor: VEIA, principal: true, exp: [0.8, 3.6, 2.0], desc: "Sai do VD, à frente da aorta, e bifurca-se nas duas artérias pulmonares. Leva sangue venoso.", funcao: "Conduz o sangue aos pulmões. Pressão normal: 15 a 30 / 8 a 15 mmHg, com média até 20.", clinica: "Hipertensão pulmonar: pressão média superior a 20 mmHg no cateterismo direito." },
  { id: "ape", nome: "Artéria pulmonar esquerda", camada: "vasos", malhas: ["pulmonary_artery_L"], cor: VEIA, exp: [3.0, 3.0, -1.4], desc: "Passa por cima do brônquio principal esquerdo.", funcao: "Leva sangue ao pulmão esquerdo.", clinica: "Alvo da trombectomia na embolia pulmonar." },
  { id: "apd", nome: "Artéria pulmonar direita", camada: "vasos", malhas: ["pulmonary_artery_R"], cor: VEIA, exp: [-3.4, 2.8, -1.8], desc: "Mais longa, passa por trás da aorta ascendente e da veia cava superior.", funcao: "Leva sangue ao pulmão direito.", clinica: "Destino habitual do cateter de Swan-Ganz." },
  { id: "vpse", nome: "Veia pulmonar superior esquerda", camada: "vasos", malhas: ["pulmonary_vein_L_sup"], cor: OXI, exp: [2.4, 3.0, -3.4], desc: "Entra na aurícula esquerda junto ao apêndice auricular.", funcao: "Traz sangue oxigenado do pulmão esquerdo.", clinica: "Origem frequente dos focos de fibrilhação auricular." },
  { id: "vpie", nome: "Veia pulmonar inferior esquerda", camada: "vasos", malhas: ["pulmonary_vein_L_inf"], cor: OXI, exp: [2.4, 1.2, -5.2], desc: "Passa à frente da aorta descendente.", funcao: "Traz sangue oxigenado do pulmão esquerdo.", clinica: "Isolada em conjunto com a superior na ablação." },
  { id: "vpsd", nome: "Veia pulmonar superior direita", camada: "vasos", malhas: ["pulmonary_vein_R_sup"], cor: OXI, exp: [-3.6, 2.2, -3.8], desc: "Passa por trás da veia cava superior.", funcao: "Traz sangue oxigenado do pulmão direito.", clinica: "O nervo frénico direito passa perto: risco de lesão na crioablação." },
  { id: "vpid", nome: "Veia pulmonar inferior direita", camada: "vasos", malhas: ["pulmonary_vein_R_inf"], cor: OXI, exp: [-2.8, 0.6, -5.4], desc: "Entra na face posterior da aurícula esquerda.", funcao: "Traz sangue oxigenado do pulmão direito.", clinica: "A mais difícil de alcançar após a punção transseptal." },
  { id: "vcs", nome: "Veia cava superior", camada: "vasos", malhas: ["superior_vena_cava"], cor: VEIA, principal: true, exp: [-3.0, 3.6, 0.2], desc: "Forma-se pela união das veias braquiocefálicas.", funcao: "Drena a cabeça, os membros superiores e o tórax.", clinica: "Trajeto dos cateteres centrais e dos elétrodos. A ponta do cateter venoso central deve ficar na junção com a aurícula direita." },
  { id: "vci", nome: "Veia cava inferior", camada: "vasos", malhas: ["inferior_vena_cava_a"], cor: VEIA, principal: true, exp: [-2.0, -3.4, -1.4], desc: "Sobe pelo abdómen e atravessa o diafragma até à aurícula direita.", funcao: "Drena o abdómen e os membros inferiores.", clinica: "Via femoral das ablações e do cateterismo direito. O seu diâmetro e colapso ajudam a estimar a pressão auricular direita." },
  { id: "bcd", nome: "Veia braquiocefálica direita", camada: "vasos", malhas: ["brachiocephalic_vein_R"], cor: VEIA, exp: [-3.4, 5.0, 0.4], desc: "União da jugular interna e da subclávia direitas.", funcao: "Drena o lado direito da cabeça e o membro superior direito.", clinica: "Trajeto mais direto para cateteres pela jugular interna direita." },
  { id: "bce", nome: "Veia braquiocefálica esquerda", camada: "vasos", malhas: ["brachiocephalic_vein_L"], cor: VEIA, exp: [0.8, 5.4, 1.6], desc: "Cruza à frente dos troncos supra-aórticos.", funcao: "Drena o lado esquerdo da cabeça e o membro superior esquerdo.", clinica: "Trajeto dos elétrodos implantados pelo lado esquerdo." },
  // ---- condução (esquemática)
  { id: "no_sa", nome: "Nó sinusal", camada: "conducao", malhas: [], cor: AMARELO, principal: true, ancora: NO_SA, exp: [-3.8, 0.9, -0.4], linha: [{ p: [[-5.05, 3.2, -0.95], NO_SA, [-5.1, 2.4, -0.8]], r: 0.2 }],
    desc: "Fica no topo da aurícula direita, junto à veia cava superior. Posição esquemática.", funcao: "Pacemaker natural: 60 a 100 por minuto em repouso.", clinica: "Doença do nó sinusal: bradicardia, pausas e síndrome bradi-taqui." },
  { id: "internodais", nome: "Vias internodais e Bachmann", camada: "conducao", malhas: [], cor: AMARELO, exp: [-3.0, 1.2, -0.6], ancora: [-3.9, 2.6, -1.8], linha: [...interno.map((p) => ({ p, r: 0.055 })), { p: COND.bachmann, r: 0.07 }],
    desc: "Trajetos preferenciais de condução na aurícula. O feixe de Bachmann leva o impulso à aurícula esquerda.", funcao: "Ativam as aurículas: onda P.", clinica: "Bloqueio interauricular: onda P de 120 ms ou mais, associado a fibrilhação auricular." },
  { id: "no_av", nome: "Nó auriculoventricular", camada: "conducao", malhas: [], cor: AMARELO, principal: true, ancora: NO_AV, exp: [-2.4, 0.2, -0.4], linha: [{ p: [[-1.95, -0.75, -0.85], NO_AV, [-1.72, -0.12, -0.52]], r: 0.17 }],
    desc: "Na base do septo auricular, no ápice do triângulo de Koch. Posição esquemática.", funcao: "Atrasa o impulso cerca de 0,1 s, para as aurículas esvaziarem antes da sístole ventricular.", clinica: "Bloqueio AV e taquicardia por reentrada nodal. É travado por manobras vagais, adenosina, betabloqueantes e verapamilo." },
  { id: "his", nome: "Feixe de His", camada: "conducao", malhas: [], cor: AMARELO, principal: true, ancora: HIS, exp: [-0.6, 0.4, 0.6], linha: [{ p: COND.his, r: 0.1 }],
    desc: "Atravessa o anel fibroso junto ao septo membranoso.", funcao: "Única ligação elétrica normal entre aurículas e ventrículos.", clinica: "Intervalo HV normal: 35 a 55 ms. A sua lesão dá bloqueio AV completo (TAVI, ablação septal)." },
  { id: "ramo_d", nome: "Ramo direito", camada: "conducao", malhas: [], cor: AMARELO, exp: [-0.8, -1.4, 2.4], ancora: [0.9, -1.5, 2.9], linha: [{ p: COND.direito, r: 0.075 }],
    desc: "Desce pelo lado direito do septo até à banda moderadora.", funcao: "Ativa o ventrículo direito.", clinica: "Bloqueio de ramo direito: QRS de 120 ms ou mais, com rSR' em V1." },
  { id: "ramo_e", nome: "Ramo esquerdo e fascículos", camada: "conducao", malhas: [], cor: AMARELO, exp: [1.8, -0.6, 0.6], ancora: [2.6, -2.9, 2.6], linha: [{ p: COND.esquerdo, r: 0.1 }, { p: COND.anterior, r: 0.07 }, { p: COND.posterior, r: 0.07 }],
    desc: "Divide-se em fascículo anterior e posterior.", funcao: "Ativa o septo e o ventrículo esquerdo através da rede de Purkinje.", clinica: "Bloqueio de ramo esquerdo com QRS de 150 ms ou mais e FE de 35 % ou menos: indicação para ressincronização." },
  // ---- pontos de interesse
  { id: "fossa", nome: "Fossa oval", camada: "pontos", malhas: [], cor: PONTO, ancora: [-2.7, 1.0, -2.25], exp: [-1.2, 1.2, -2.2], desc: "Zona fina do septo interauricular, vestígio do foramen oval. Posição aproximada.", funcao: "Fechada após o nascimento. Permanece permeável em cerca de 25 % dos adultos.", clinica: "Local da punção transseptal na ablação de FA, no encerramento do apêndice e na reparação mitral." },
  { id: "aae", nome: "Apêndice auricular esquerdo", camada: "pontos", malhas: [], cor: PONTO, ancora: [0.82, 4.55, -0.62], exp: [1.2, 2.2, -3.0], desc: "Bolsa da aurícula esquerda, junto à veia pulmonar superior esquerda. Posição aproximada.", funcao: "Reservatório e secreção de péptido natriurético auricular.", clinica: "Origem de cerca de 90 % dos trombos na fibrilhação auricular não valvular." },
  { id: "istmo", nome: "Istmo cavotricuspídeo", camada: "pontos", malhas: [], cor: PONTO, ancora: [-3.36, -3.8, -0.15], exp: [-3.0, -1.4, 0.2], desc: "Faixa da aurícula direita entre o anel tricúspide e a veia cava inferior. Posição aproximada.", funcao: "Zona de condução lenta.", clinica: "Alvo da ablação do flutter auricular típico." },
  { id: "koch", nome: "Triângulo de Koch", camada: "pontos", malhas: [], cor: PONTO, ancora: [-1.65, -1.7, -0.65], exp: [-2.6, -0.4, -0.2], desc: "Limitado pelo óstio do seio coronário, pelo folheto septal da tricúspide e pelo tendão de Todaro. Posição aproximada.", funcao: "Contém o nó AV no seu ápice.", clinica: "A via lenta fica na base, junto ao seio coronário: alvo da ablação da taquicardia por reentrada nodal." },
];
export const porId = new Map(ESTRUTURAS.map((e) => [e.id, e]));
export type Linha = keyof typeof marcos.linhas;
export const LINHAS = marcos.linhas as unknown as Record<Linha, P3[]>;
export const VALVULAS = marcos.valvulas as unknown as Record<"mitral" | "tricuspide" | "aortica" | "pulmonar", { c: P3; n: P3; r: number }>;
export const APEX = marcos.apex as unknown as P3;
export const ATRIBUICAO = "Malhas: Human Reference Atlas (HuBMAP), «Heart, Male» e «Blood Vasculature, Male» v1.2, CC BY 4.0, a partir do Visible Human (NLM). Simplificadas e recoloridas; condução, pontos de interesse e dispositivos são esquemáticos.";
export const LIGACOES_ATRIBUICAO = [["Heart, Male (3DPX-021000)", "https://3d.nih.gov/entries/3DPX-021000"], ["Blood Vasculature, Male (3DPX-020997)", "https://3d.nih.gov/entries/3DPX-020997"], ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"]];
