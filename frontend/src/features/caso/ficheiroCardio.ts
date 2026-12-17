export const TIPOS_FICHEIRO = ["ECG de 12 derivações", "Tira de ritmo / Holter / monitor", "Ecocardiograma", "Coronariografia / cateterismo", "Relatório clínico (alta, consulta, exames)", "Outro documento cardíaco"] as const;
export const TIPOS_DIALISE = ["Folha / registo de sessão de diálise", "Análises (laboratório)", "Prescrição de diálise / CRRT", "Relatório clínico (alta, consulta, exames)", "Outro documento"] as const;
export type TipoFicheiro = (typeof TIPOS_FICHEIRO)[number] | (typeof TIPOS_DIALISE)[number];

const BASE = "Analisa o(s) ficheiro(s) anexado(s). Primeiro DESCREVE objetivamente o que vês e indica o que não consegues ler com segurança; só depois interpreta, separando FACTO (visível/escrito no ficheiro) de INFERÊNCIA. Termina com 'O que preciso que confirmes' (a leitura é assistida e não é um facto até o utilizador a confirmar). Não repitas dados identificáveis.";

const POR_TIPO: Record<string, string> = {
  "Folha / registo de sessão de diálise": "Tipo: registo de sessão de diálise. Extrai: peso pré/pós e peso seco, UF, duração, Qb/Qd, anticoagulação, pressões, PA/FC ao longo da sessão, intercorrências (hipotensão, cãibras, coagulação do circuito), acesso; não calcules de cabeça: indica quais calculadoras usar (Kt/V, ganho e taxa de UF) e que dados faltam.",
  "Análises (laboratório)": "Tipo: análises. Organiza por sistema (renal, eletrólitos, ácido-base, hematologia, mineral/PTH, inflamação); assinala valores fora da referência e os críticos (K⁺, HCO₃⁻, Ca²⁺, fosfato, Hb), sem inventar valores em falta.",
  "Prescrição de diálise / CRRT": "Tipo: prescrição de diálise/CRRT. Resume modalidade, Qb, Qd, UF, tempo, filtro/dialisador, anticoagulação, composição do dialisato/soluções; verifica coerência (dose, taxa de UF, interações) e assinala o que confirmar com o nefrologista.",
  "ECG de 12 derivações": "Tipo: ECG. Leitura sistemática, por esta ordem: ritmo (regular/irregular, ondas P) → frequência → eixo → PR → QRS (largura, morfologia, bloqueios) → QT/QTc → segmento ST e ondas T por território → sinais de hipertrofia, pré-excitação, Brugada, isquemia/EAM. Se o QRS for largo e a frequência >100, aplica Brugada/Vereckei. Indica critérios de urgência (ex.: STEMI, TV, BAV avançado, QTc ≥500).",
  "Tira de ritmo / Holter / monitor": "Tipo: tira de ritmo/monitorização. Identifica o ritmo, regularidade, pausas, extrassístoles, episódios de taquiarritmia/bradiarritmia, relação P-QRS e artefactos; sugere o que mais registar (derivação, duração).",
  "Ecocardiograma": "Tipo: ecocardiograma. Extrai e organiza: FEVE e método, volumes/dimensões, motilidade segmentar, válvulas (estenose/regurgitação e gravidade), função do VD (TAPSE/S'), PSAP, pericárdio, aurículas, aorta; assinala valores ausentes e o que muda a conduta.",
  "Coronariografia / cateterismo": "Tipo: coronariografia/cateterismo. Resume acesso, lesões por artéria (% estenose, TIMI, calcificação), SYNTAX se referido, ICP/stents, contraste e complicações, hemodinâmica (pressões, DC) e plano/medicação recomendados; assinala o que falta.",
  "Relatório clínico (alta, consulta, exames)": "Tipo: relatório clínico. Resume diagnósticos, antecedentes, terapêutica, resultados relevantes e pendentes, riscos (anticoagulação, QT, interações) e pontos de atenção para a equipa de enfermagem/medicina.",
  "Outro documento": "Tipo: outro documento. Descreve o tipo de documento e extrai o que for clinicamente relevante (nefrologia/diálise).",
  "Outro documento cardíaco": "Descreve o tipo de documento e extrai o que for clinicamente relevante para cardiologia.",
};

export function promptFicheiro(tipo: TipoFicheiro, pergunta: string): string {
  return `${BASE}\n\n${POR_TIPO[tipo] ?? ""}${pergunta.trim() ? `\n\nPergunta específica do utilizador: ${pergunta.trim()}` : ""}`;
}
