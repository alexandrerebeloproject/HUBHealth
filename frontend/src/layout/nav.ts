export type SectionId = "home" | "geral" | "cardio" | "dialise" | "simulacao" | "casos" | "memoria" | "evidencia" | "turno" | "formacao" | "biblioteca" | "fontes" | "definicoes";

export const MAIN_TABS: { id: SectionId; label: string; desc: string; curto?: string }[] = [
  { id: "geral", label: "Consulta Geral", curto: "Geral", desc: "Medicina e Enfermagem" },
  { id: "cardio", label: "Cardiologia", curto: "Cardio", desc: "Arritmologia, EEF, Hemodinâmica, UCIC" },
  { id: "dialise", label: "Diálise", desc: "HD, DP, CRRT/SLED" },
  { id: "simulacao", label: "Simulação SAV / SBV / DAE", curto: "Simulação", desc: "Cenários e debriefing" },
];

export const CROSS_TABS: { id: SectionId; label: string; curto?: string }[] = [
  { id: "casos", label: "Casos" },
  { id: "memoria", label: "Memória" },
  { id: "evidencia", label: "Evidência" },
  { id: "turno", label: "Turno & Notas", curto: "Turno" },
  { id: "formacao", label: "Formação" },
  { id: "biblioteca", label: "Biblioteca 3D & Vídeos", curto: "Biblioteca" },
  { id: "fontes", label: "Fontes & Pasta Local", curto: "Fontes" },
  { id: "definicoes", label: "Definições" },
];

export const CARDIO_SUBTABS = ["Arritmologia", "Estudos Eletrofisiológicos", "Hemodinâmica", "UCIC / Cardio"];

export const GERAL_SUBTABS = ["Chat", "Novo caso", "Calculadoras", "Árvores de decisão", "Fármacos", "Segurança do doente"];

export const FORMACAO_SUBTABS = ["Flashcards", "Casos interativos", "Competências", "Pacotes"];
export const TURNO_SUBTABS = ["Linha temporal", "Notas SOAP/SBAR", "Modo turno"];
export const EVIDENCIA_SUBTABS = ["Referências", "Leitura crítica", "Comparar estudos", "Revisão sistemática", "Alertas", "Guidelines", "Leitor & destaques"];

/** Secções com sub-separadores (na barra por baixo do topo e nas rotas #/secção/n). */
export const SUBTABS: Partial<Record<SectionId, string[]>> = { geral: GERAL_SUBTABS, cardio: CARDIO_SUBTABS, evidencia: EVIDENCIA_SUBTABS, turno: TURNO_SUBTABS, formacao: FORMACAO_SUBTABS };
