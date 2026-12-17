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
  { id: "brady", titulo: "Bradicardia instável", modo: "brady", ritmo: "BRADI", pulso: true, cfg: { respondeAtropina: false }, resumo: "Mulher de 80 anos, tonturas e síncope iminente. FC 32/min, PA 72/40 mmHg, pálida e suada. Bloqueio AV de alto grau com QRS largo: a atropina não é eficaz." },
  { id: "tachy", titulo: "Taquicardia de QRS largo instável", modo: "tachy", ritmo: "TACHI", pulso: true, resumo: "Homem de 63 anos com dor torácica e dispneia; FC 180/min regular de QRS largo, PA 78/45 mmHg, confuso." },
  { id: "sbv-fv", titulo: "SBV + DAE — vítima inconsciente (ritmo chocável)", modo: "sbv", ritmo: "VF", pulso: false, cfg: { aedChegaEm: 90 }, resumo: "Está num centro comercial. Um adulto cai à sua frente. Há pessoas por perto: pode pedir a alguém que traga o DAE (≈90 s). Se estivesse sozinho, só deveria ir buscá-lo se o conseguisse aplicar em 1 minuto; senão, começa a RCP." },
  { id: "sbv-asy", titulo: "SBV + DAE — vítima inconsciente (ritmo não chocável)", modo: "sbv", ritmo: "ASY", causa: "hipoxia", pulso: false, cfg: { aedChegaEm: 90 }, resumo: "Adulto encontrado inconsciente no ginásio. O DAE é trazido ao fim de 90 segundos: «choque não aconselhado»." },
];

export function cenarioAleatorio(seed: number): Scenario {
  const r = (n: number) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  const lista = SCENARIOS.filter((s) => s.modo === "sav"); const base = lista[r(lista.length)];
  const causas = Object.keys(CAUSAS) as Cause[]; const nova = base.ritmo === "VF" || base.ritmo === "pVT" ? base.causa : causas[r(causas.length)];
  return { ...base, id: "aleatorio", titulo: `Aleatório — ${base.ritmo}`, causa: nova, resumo: `${base.resumo} (cenário gerado automaticamente: causa oculta por descobrir)` };
}

export const GUIDELINE = {
  nome: "ERC Guidelines 2025 — SAV adulto (Soar et al., Resuscitation 215:110769) · SBV, pediatria e pós-reanimação (brochura 2025)",
  nota: "SAV adulto conferido com o texto completo das ERC Guidelines 2025 Adult Advanced Life Support: adrenalina 1 mg após o 3.º choque (ritmo chocável) ou logo que possível (não chocável), repetir a cada 3–5 min; amiodarona 300 mg após o 3.º choque e 150 mg após o 5.º (lidocaína 100 mg + 50 mg como alternativa); 1.º choque ≥150 J bifásico; pausa peri-choque <5 s; pás ântero-laterais e, na FV refratária (≥3 choques), mudança de vetor (ântero-posterior); sem cálcio, bicarbonato ou corticoides por rotina; capnografia em onda para confirmar o tubo. SBV, pediatria e pós-reanimação seguem a brochura ERC 2025 para o público. Doses pediátricas e pós-ROSC detalhado não foram conferidos com os textos completos.",
};
