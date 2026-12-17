export type Rhythm = "VF" | "pVT" | "ASY" | "PEA" | "BRADI" | "TACHI" | "ORG" | "SINUS";
export type Cause = "hipoxia" | "hipovolemia" | "metabolica" | "hipotermia" | "pneumotorax" | "tamponamento" | "toxicos" | "trombose";
export type Modo = "sav" | "sbv" | "brady" | "tachy";

export const CAUSAS: Record<Cause, { nome: string; pista: string; tratamento: string }> = {
  hipoxia: { nome: "Hipóxia", pista: "Obstrução da via aérea / afogamento / insuficiência respiratória prévia.", tratamento: "Via aérea e ventilação com O₂ a 100%." },
  hipovolemia: { nome: "Hipovolemia", pista: "Hemorragia, taquicardia prévia, veias colapsadas, pulso rápido antes da paragem.", tratamento: "Volume EV (cristaloide/sangue) e controlo da hemorragia." },
  metabolica: { nome: "Hipo/hipercaliemia e outras alterações metabólicas", pista: "Doente em diálise ou com IRC, ECG com T apiculadas/QRS largo antes da paragem.", tratamento: "Cálcio EV, insulina + glicose, bicarbonato conforme o caso." },
  hipotermia: { nome: "Hipotermia", pista: "Exposição ao frio, temperatura central baixa.", tratamento: "Reaquecimento ativo; manter reanimação prolongada." },
  pneumotorax: { nome: "Pneumotórax hipertensivo", pista: "Trauma torácico/ventilação com pressão, desvio da traqueia, murmúrio abolido unilateral.", tratamento: "Descompressão torácica (toracostomia/agulha)." },
  tamponamento: { nome: "Tamponamento cardíaco", pista: "Pós-cirurgia cardíaca, trauma penetrante, ecografia com derrame.", tratamento: "Pericardiocentese/toracotomia." },
  toxicos: { nome: "Tóxicos", pista: "Overdose, intoxicação, história medicamentosa.", tratamento: "Antídoto específico e suporte." },
  trombose: { nome: "Trombose (coronária ou pulmonar)", pista: "Dor torácica prévia, ECG isquémico, risco de TEP.", tratamento: "Reperfusão: ICP ou fibrinólise; ECMO se disponível." },
};

export interface Cfg { pChoque: number; pRosc: number; aedChegaEm: number; respondeAtropina: boolean }
export interface Scenario { id: string; titulo: string; modo: Modo; resumo: string; ritmo: Rhythm; causa?: Cause; pulso: boolean; cfg?: Partial<Cfg> }

/** Cenários totalmente fictícios (sem dados de doentes reais). */
export const SCENARIOS: Scenario[] = [
  { id: "sav-fv", titulo: "SAV — Fibrilhação ventricular", modo: "sav", ritmo: "VF", causa: "trombose", pulso: false, resumo: "Homem de 58 anos com dor torácica na sala de espera do serviço de urgência; cai inconsciente, sem respiração normal. Monitor ainda não ligado." },
  { id: "sav-pvt", titulo: "SAV — TV sem pulso", modo: "sav", ritmo: "pVT", causa: "metabolica", pulso: false, resumo: "Mulher de 66 anos, doente renal crónica em hemodiálise, colapsa durante a sessão. Sem pulso, sem resposta." },
  { id: "sav-pea", titulo: "SAV — AESP (hipovolemia)", modo: "sav", ritmo: "PEA", causa: "hipovolemia", pulso: false, resumo: "Homem de 45 anos, pós-operatório de cirurgia abdominal, taquicárdico e hipotenso nas últimas horas; deixa de ter pulso. Drenos com débito hemático." },
  { id: "sav-asy", titulo: "SAV — Assistolia (hipóxia)", modo: "sav", ritmo: "ASY", causa: "hipoxia", pulso: false, resumo: "Doente de 72 anos com DPOC grave em insuficiência respiratória aguda; bradicardia progressiva até paragem." },
  { id: "brady", titulo: "Bradicardia instável", modo: "brady", ritmo: "BRADI", pulso: true, cfg: { respondeAtropina: false }, resumo: "Mulher de 80 anos, tonturas e síncope iminente. FC 32/min, PA 72/40 mmHg, pálida e suada. Atropina não é eficaz neste caso (bloqueio avançado)." },
  { id: "tachy", titulo: "Taquicardia de QRS largo instável", modo: "tachy", ritmo: "TACHI", pulso: true, resumo: "Homem de 63 anos com dor torácica e dispneia; FC 180/min regular de QRS largo, PA 78/45 mmHg, confuso." },
  { id: "sbv-fv", titulo: "SBV + DAE — vítima inconsciente (ritmo chocável)", modo: "sbv", ritmo: "VF", pulso: false, cfg: { aedChegaEm: 90 }, resumo: "Está num centro comercial. Um adulto cai à sua frente. Sem mais ajuda; um DAE está a 90 segundos, se alguém o for buscar." },
  { id: "sbv-asy", titulo: "SBV + DAE — vítima inconsciente (ritmo não chocável)", modo: "sbv", ritmo: "ASY", causa: "hipoxia", pulso: false, cfg: { aedChegaEm: 90 }, resumo: "Adulto encontrado inconsciente no ginásio. O DAE é trazido ao fim de 90 segundos: «choque não aconselhado»." },
];

export function cenarioAleatorio(seed: number): Scenario {
  const r = (n: number) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  const lista = SCENARIOS.filter((s) => s.modo === "sav"); const base = lista[r(lista.length)];
  const causas = Object.keys(CAUSAS) as Cause[]; const nova = base.ritmo === "VF" || base.ritmo === "pVT" ? base.causa : causas[r(causas.length)];
  return { ...base, id: "aleatorio", titulo: `Aleatório — ${base.ritmo}`, causa: nova, resumo: `${base.resumo} (cenário gerado automaticamente: causa oculta por descobrir)` };
}

export const GUIDELINE = {
  nome: "ERC — SAV adulto (algoritmo de 2021)",
  nota: "O simulador implementa o algoritmo ERC de SAV adulto de 2021 (30:2, 100–120 compressões/min, adrenalina 1 mg e amiodarona 300 mg após o 3.º choque nos ritmos chocáveis, adrenalina logo que possível nos não chocáveis). As diretrizes ERC 2025 podem ter alterações: indexe-as na pasta local (Fontes) e confirme com o PNSDA/INEM em vigor.",
};
