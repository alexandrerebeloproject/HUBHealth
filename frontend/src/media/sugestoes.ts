/** Temas sugeridos (anatomia, fisiologia, intervenções cardíacas). São pesquisas em catálogos abertos:
 *  estas sugestões não descarregam nada: o utilizador confirma a licença e guarda o link. (O único modelo incluído na app é o do Coração 3D, CC BY 4.0; ver public/modelos/LICENCA.txt.) */
export interface Tema { id: string; grupo: "Anatomia" | "Fisiologia" | "Intervenções"; titulo: string; q3d: string; qvideo: string; nota?: string;
  qnih?: string; // o NIH 3D exige todas as palavras e tem poucos modelos: só os temas em que a pesquisa devolve resultados pertinentes
}

export const TEMAS: Tema[] = [
  { id: "a1", grupo: "Anatomia", titulo: "Coração: câmaras e vasos da base", q3d: "heart anatomy", qnih: "human heart", qvideo: "anatomia do coração câmaras vasos" },
  { id: "a2", grupo: "Anatomia", titulo: "Válvulas cardíacas (aórtica, mitral, tricúspide, pulmonar)", q3d: "heart valves", qnih: "heart valve", qvideo: "válvulas cardíacas anatomia" },
  { id: "a3", grupo: "Anatomia", titulo: "Artérias coronárias", q3d: "coronary arteries", qnih: "coronary artery", qvideo: "anatomia artérias coronárias" },
  { id: "a4", grupo: "Anatomia", titulo: "Sistema de condução (nó sinusal, AV, feixe de His)", q3d: "cardiac conduction system", qvideo: "sistema de condução cardíaco nó sinusal" },
  { id: "a5", grupo: "Anatomia", titulo: "Aorta e grandes vasos", q3d: "aorta anatomy", qnih: "aorta", qvideo: "anatomia da aorta" },
  { id: "a6", grupo: "Anatomia", titulo: "Cardiopatias congénitas", q3d: "congenital heart disease", qnih: "congenital heart", qvideo: "cardiopatias congénitas" },
  { id: "f1", grupo: "Fisiologia", titulo: "Ciclo cardíaco (diagrama de Wiggers)", q3d: "cardiac cycle", qvideo: "ciclo cardíaco Wiggers" },
  { id: "f2", grupo: "Fisiologia", titulo: "Potencial de ação cardíaco e eletrofisiologia", q3d: "cardiac action potential", qvideo: "potencial de ação cardíaco" },
  { id: "f3", grupo: "Fisiologia", titulo: "Curvas pressão-volume e débito cardíaco", q3d: "pressure volume loop", qvideo: "curva pressão volume ventrículo esquerdo" },
  { id: "f4", grupo: "Fisiologia", titulo: "ECG: origem das ondas e derivações", q3d: "ecg heart electrical", qvideo: "ECG como interpretar ondas derivações" },
  { id: "f5", grupo: "Fisiologia", titulo: "Hemodinâmica: pré-carga, pós-carga, contratilidade", q3d: "heart hemodynamics", qvideo: "pré-carga pós-carga contratilidade" },
  { id: "i1", grupo: "Intervenções", titulo: "Angioplastia coronária (ICP) e stent", q3d: "coronary stent", qvideo: "angioplastia coronária stent como é feita" },
  { id: "i2", grupo: "Intervenções", titulo: "Cateterismo cardíaco direito e esquerdo", q3d: "cardiac catheter", qvideo: "cateterismo cardíaco hemodinâmica" },
  { id: "i3", grupo: "Intervenções", titulo: "TAVI (implante de válvula aórtica percutânea)", q3d: "TAVI transcatheter aortic valve", qnih: "transcatheter", qvideo: "TAVI implante válvula aórtica percutânea" },
  { id: "i4", grupo: "Intervenções", titulo: "Ablação de arritmias e estudo eletrofisiológico", q3d: "catheter ablation heart", qvideo: "ablação cardíaca estudo eletrofisiológico" },
  { id: "i5", grupo: "Intervenções", titulo: "Pacemaker e CDI (cardioversor-desfibrilhador)", q3d: "pacemaker", qvideo: "pacemaker CDI implante como funciona" },
  { id: "i6", grupo: "Intervenções", titulo: "Balão intra-aórtico e ECMO", q3d: "ECMO", qvideo: "balão intra-aórtico ECMO" },
  { id: "i7", grupo: "Intervenções", titulo: "Desfibrilhação e cardioversão", q3d: "defibrillator", qvideo: "desfibrilhação cardioversão como funciona" },
];

const enc = encodeURIComponent;
export const linkSketchfab = (q: string) => `https://sketchfab.com/search?q=${enc(q)}&type=models`;
export const linkNih3d = (q: string) => `https://3d.nih.gov/discover?q=${enc(q)}&sort=relevant`;
/** Coleção do NIH com corações reais (sobretudo cardiopatias congénitas), feitos a partir de exames de imagem. */
export const NIH_CORACOES = "https://3d.nih.gov/collections/heart-library";
export const linkYoutube = (q: string) => `https://www.youtube.com/results?search_query=${enc(q)}`;
