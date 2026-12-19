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
export interface Scenario { id: string; titulo: string; modo: Modo; resumo: string; ritmo: Rhythm; causa?: Cause; pulso: boolean; cfg?: Partial<Cfg>; ped?: { peso: number; idade: string } }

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
  { id: "sav-tamp", titulo: "SAV — AESP pós-cateterismo (tamponamento)", modo: "sav", ritmo: "PEA", causa: "tamponamento", pulso: false, resumo: "Mulher de 71 anos, 2 h após ICP com perfuração coronária suspeita na sala de hemodinâmica; hipotensão progressiva, turgescência jugular e sons cardíacos abafados; deixa de ter pulso com atividade elétrica organizada no monitor." },
  { id: "sav-hiperk", titulo: "SAV — AESP em diálise (hipercaliémia)", modo: "sav", ritmo: "PEA", causa: "metabolica", pulso: false, resumo: "Homem de 59 anos em hemodiálise, faltou às duas últimas sessões. Chega fraco, com ECG de QRS muito largo e onda sinusoidal; colapsa na triagem sem pulso." },
  { id: "sav-tep", titulo: "SAV — AESP (tromboembolismo pulmonar)", modo: "sav", ritmo: "PEA", causa: "trombose", pulso: false, resumo: "Mulher de 48 anos, 5.º dia de pós-operatório de prótese da anca, dispneia súbita, taquicardia e SpO₂ 82%; perde o pulso no corredor do internamento." },
  { id: "sav-ptx", titulo: "SAV — AESP (pneumotórax hipertensivo)", modo: "sav", ritmo: "PEA", causa: "pneumotorax", pulso: false, resumo: "Homem de 34 anos, vítima de acidente de mota, ventilado com insuflador; pressões a subir, murmúrio abolido à direita e traqueia desviada para a esquerda; deixa de ter pulso." },
  // ---------- Pediatria (doses por peso: ERC PLS; ver nota) ----------
  { id: "ped-sbv-lactente", titulo: "SBV pediátrico — lactente", modo: "sbv", ritmo: "ASY", causa: "hipoxia", pulso: false, ped: { peso: 7, idade: "6 meses" }, cfg: { aedChegaEm: 90 }, resumo: "Lactente de 6 meses (≈7 kg) encontrado no berço, flácido, cianosado, sem respiração normal. Está com outro adulto que pode ligar 112 e ir buscar o DAE (≈90 s)." },
  { id: "ped-sav-asy", titulo: "SAV pediátrico — assistolia (afogamento)", modo: "sav", ritmo: "ASY", causa: "hipoxia", pulso: false, ped: { peso: 16, idade: "4 anos" }, resumo: "Criança de 4 anos (≈16 kg) retirada de uma piscina, trazida ao SU sem sinais de vida. Na criança, a causa mais frequente de paragem é respiratória/hipóxica." },
  { id: "ped-sav-fv", titulo: "SAV pediátrico — fibrilhação ventricular", modo: "sav", ritmo: "VF", pulso: false, ped: { peso: 26, idade: "8 anos" }, resumo: "Criança de 8 anos (≈26 kg) colapsa durante um jogo de futebol na escola; chega ao SU em paragem. Ritmo chocável é raro em pediatria mas possível (cardiopatia, commotio cordis)." },
  { id: "ped-brady", titulo: "Bradicardia pediátrica (hipóxia)", modo: "brady", ritmo: "BRADI", causa: "hipoxia", pulso: true, ped: { peso: 12, idade: "2 anos" }, cfg: { respondeAtropina: false }, resumo: "Criança de 2 anos (≈12 kg) com bronquiolite grave, exausta, SpO₂ 78%, FC 50/min, pálida e hipotónica. Na criança, a bradicardia é quase sempre consequência de hipóxia." },
];

/** Variantes extra (só aparecem ao regenerar): mesma competência, outro doente e outra apresentação. Fictícias. */
export const VARIANTES: Scenario[] = [
  { id: "brady-eam", titulo: "Bradicardia no enfarte inferior", modo: "brady", ritmo: "BRADI", causa: "trombose", pulso: true, cfg: { respondeAtropina: true }, resumo: "Homem de 67 anos com dor torácica há 1 h e supradesnivelamento ST inferior; FC 38/min (BAV de 2.º grau), PA 80/50 mmHg, suado e nauseado. Bloqueio nodal: costuma responder à atropina." },
  { id: "brady-hd", titulo: "Bradicardia em diálise (hipercaliemia)", modo: "brady", ritmo: "BRADI", causa: "metabolica", pulso: true, cfg: { respondeAtropina: false }, resumo: "Mulher de 74 anos em hemodiálise, faltou à sessão de ontem; FC 34/min com QRS largo, PA 70/40 mmHg, prostrada. K⁺ ainda não conhecido." },
  { id: "tachy-fa", titulo: "Fibrilhação auricular rápida instável", modo: "tachy", ritmo: "TACHI", pulso: true, resumo: "Mulher de 77 anos, 2.º dia de pós-operatório; FC 170/min irregular, PA 75/40 mmHg, confusa e com dispneia. Sinais de choque: cardioversão sincronizada." },
  { id: "tachy-tsv", titulo: "Taquicardia de QRS estreito instável", modo: "tachy", ritmo: "TACHI", pulso: true, resumo: "Homem de 29 anos com palpitações súbitas; FC 210/min regular de QRS estreito, PA 80/50 mmHg, pré-síncope e dor torácica." },
  { id: "sbv-rua", titulo: "SBV + DAE — paragem na rua (ritmo chocável)", modo: "sbv", ritmo: "VF", pulso: false, cfg: { aedChegaEm: 120 }, resumo: "Um homem idoso cai numa paragem de autocarro. Um transeunte sabe onde há um DAE na farmácia ao lado (≈2 min)." },
  { id: "sbv-escritorio", titulo: "SBV + DAE — colega no escritório (ritmo chocável)", modo: "sbv", ritmo: "VF", pulso: false, cfg: { aedChegaEm: 60 }, resumo: "Uma colega de 52 anos cai da cadeira durante uma reunião. O DAE está no corredor (≈1 min)." },
];

/** Novo cenário do mesmo tipo, diferente do atual (no aleatório volta a sortear ritmo e causa). */
export function regenerarCenario(atual: Scenario, seed: number): Scenario {
  if (atual.id === "aleatorio") {
    for (let i = 0; i < 12; i++) { const n = cenarioAleatorio(seed + i * 7919); if (n.titulo !== atual.titulo || n.causa !== atual.causa) return n; }
    return cenarioAleatorio(seed + 1);
  }
  const lista = [...SCENARIOS, ...VARIANTES].filter((x) => x.modo === atual.modo && !x.ped && x.id !== atual.id);
  if (!lista.length) return atual;
  return lista[Math.abs(seed) % lista.length];
}

/** Doses pediátricas por peso (ERC Paediatric Life Support): calculadas, com máximo do adulto. */
export const pedDoses = (kg: number) => ({
  energia: Math.min(360, Math.round(4 * kg)), energiaMax: Math.min(360, Math.round(8 * kg)),
  adrenalina: Math.min(1000, Math.round(10 * kg)), amiodarona: Math.min(300, Math.round(5 * kg)), lidocaina: Math.min(100, Math.round(1 * kg)),
  fluidos: Math.round(10 * kg),
});

export function cenarioAleatorio(seed: number): Scenario {
  const r = (n: number) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  const lista = SCENARIOS.filter((s) => s.modo === "sav" && !s.ped); const base = lista[r(lista.length)];
  const causas = Object.keys(CAUSAS) as Cause[]; const nova = base.ritmo === "VF" || base.ritmo === "pVT" ? base.causa : causas[r(causas.length)];
  return { ...base, id: "aleatorio", titulo: `Aleatório — ${base.ritmo}`, causa: nova, resumo: `${base.resumo} (cenário gerado automaticamente: causa oculta por descobrir)` };
}

export const GUIDELINE = {
  nome: "ERC Guidelines 2025 — SAV adulto (Soar et al., Resuscitation 215:110769) · SBV, pediatria e pós-reanimação (brochura 2025)",
  nota: "SAV adulto conferido com o texto completo das ERC Guidelines 2025 Adult Advanced Life Support: adrenalina 1 mg após o 3.º choque (ritmo chocável) ou logo que possível (não chocável), repetir a cada 3–5 min; amiodarona 300 mg após o 3.º choque e 150 mg após o 5.º (lidocaína 100 mg + 50 mg como alternativa); 1.º choque ≥150 J bifásico; pausa peri-choque <5 s; pás ântero-laterais e, na FV refratária (≥3 choques), mudança de vetor (ântero-posterior); sem cálcio, bicarbonato ou corticoides por rotina; capnografia em onda para confirmar o tubo. SBV, pediatria e pós-reanimação seguem a brochura ERC 2025 para o público. Cenários pediátricos: doses por peso segundo o ERC Paediatric Life Support (4 J/kg; adrenalina 10 µg/kg; amiodarona 5 mg/kg; bólus de fluidos 10 ml/kg; 5 insuflações iniciais; 15:2) — não conferidas com o texto completo ERC 2025 de pediatria; confirmar antes de usar em formação formal. Pós-ROSC detalhado também não conferido.",
};
