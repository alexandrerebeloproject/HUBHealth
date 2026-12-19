export type SectionId = "home" | "geral" | "cardio" | "dialise" | "simulacao" | "casos" | "memoria" | "biblioteca" | "fontes" | "definicoes";

export const MAIN_TABS: { id: SectionId; label: string; desc: string }[] = [
  { id: "geral", label: "Consulta Geral", desc: "Medicina e Enfermagem" },
  { id: "cardio", label: "Cardiologia", desc: "Arritmologia, EEF, Hemodinâmica, UCIC" },
  { id: "dialise", label: "Diálise", desc: "HD, DP, CRRT/SLED" },
  { id: "simulacao", label: "Simulação SAV / SBV / DAE", desc: "Cenários e debriefing" },
];

export const CROSS_TABS: { id: SectionId; label: string }[] = [
  { id: "casos", label: "Casos" },
  { id: "memoria", label: "Memória" },
  { id: "biblioteca", label: "Biblioteca 3D & Vídeos" },
  { id: "fontes", label: "Fontes & Pasta Local" },
  { id: "definicoes", label: "Definições" },
];

export const CARDIO_SUBTABS = ["Arritmologia", "Estudos Eletrofisiológicos", "Hemodinâmica", "UCIC / Cardio"];

export const GERAL_SUBTABS = ["Chat", "Novo caso", "Calculadoras", "Árvores de decisão", "Fármacos", "Segurança do doente"];
