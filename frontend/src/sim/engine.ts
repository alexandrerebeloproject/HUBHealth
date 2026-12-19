import { Cause, CAUSAS, Cfg, pedDoses, Rhythm, Scenario } from "./scenarios";

export const ARREST: Rhythm[] = ["VF", "pVT", "ASY", "PEA"];
export const CHOCAVEL: Rhythm[] = ["VF", "pVT"];
export interface Ev { t: number; tipo: "ok" | "info" | "aviso" | "erro"; texto: string; codigo?: string }
export interface State {
  sc: Scenario; cfg: Cfg; t: number; rhythm: Rhythm; pulse: boolean; cause?: Cause; causeTreated: boolean; rs: number;
  bls: { seguranca: number | null; estimular: number | null; via: number | null; resp: number | null; ligar112: number | null; pedirDae: number | null };
  resgate: number | null; aedOn: boolean; monitor: boolean; pads: boolean; ajuda: number | null;
  cpr: boolean; cprFirst: number | null; cicloInicio: number | null; pausaDesde: number | null; pausas: number[];
  arrestT: number; cprT: number; noFlow: number; c0: { cpr: number; arrest: number };
  analisando: boolean; afastado: boolean; carga: number | null; airway: "nenhuma" | "mascara" | "SGA" | "TOT"; o2: boolean; capno: boolean; iv: boolean;
  shocks: number; primeiroChoque: number | null; adr: number; adrUltima: number | null; primeiraAdr: number | null; amio: number; lido: number; atro: number; pacing: boolean; infAdr: boolean; apPads: boolean;
  causasTratadas: Cause[]; posRosc: string[]; fim: null | "ROSC" | "estavel" | "morte"; fimT: number | null; ev: Ev[]; erros: string[];
}

const rand = (s: State) => { s.rs = (s.rs + 0x6d2b79f5) >>> 0; let t = s.rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const log = (s: State, tipo: Ev["tipo"], texto: string, codigo?: string) => { s.ev.push({ t: Math.round(s.t), tipo, texto, codigo }); if (tipo === "erro" && codigo) s.erros.push(codigo); };
/** Sem pulso confirmado: ritmos de paragem + ritmo organizado pós-choque ainda sem pulso verificado. */
export const emParagem = (s: State) => !s.pulse && (ARREST.includes(s.rhythm) || s.rhythm === "ORG");

export function init(sc: Scenario, seed = 1): State {
  const cfg: Cfg = { pChoque: 0.8, pRosc: 0.85, aedChegaEm: 90, respondeAtropina: true, ...sc.cfg };
  return { sc, cfg, t: 0, rhythm: sc.ritmo, pulse: sc.pulso, cause: sc.causa, causeTreated: false, rs: seed >>> 0 || 1,
    bls: { seguranca: null, estimular: null, via: null, resp: null, ligar112: null, pedirDae: null }, resgate: null, aedOn: false, monitor: false, pads: false, ajuda: null,
    cpr: false, cprFirst: null, cicloInicio: null, pausaDesde: null, pausas: [], arrestT: 0, cprT: 0, noFlow: 0, c0: { cpr: 0, arrest: 0 },
    analisando: false, afastado: false, carga: null, airway: "nenhuma", o2: false, capno: false, iv: false,
    shocks: 0, primeiroChoque: null, adr: 0, adrUltima: null, primeiraAdr: null, amio: 0, lido: 0, atro: 0, pacing: false, infAdr: false, apPads: false,
    causasTratadas: [], posRosc: [], fim: null, fimT: null, ev: [{ t: 0, tipo: "info", texto: sc.resumo }], erros: [] };
}

/** Faz passar o tempo (segundos). Em paragem acumula tempo de paragem e de compressões. */
export function advance(s0: State, dt: number): State {
  if (s0.fim) return s0; const s = structuredClone(s0);
  for (let i = 0; i < Math.round(dt); i++) {
    s.t += 1;
    if (emParagem(s)) {
      s.arrestT += 1; if (s.cpr) { s.cprT += 1; s.noFlow = 0; } else s.noFlow += 1;
      if (s.noFlow >= 240) { s.fim = "morte"; s.fimT = s.t; log(s, "erro", "Sem compressões durante 4 minutos: a vítima não sobreviveu.", "sem_fluxo"); break; }
      if (s.arrestT >= 2400) { s.fim = "morte"; s.fimT = s.t; log(s, "aviso", "40 minutos de reanimação sem ROSC: decisão de terminar.", "prolongada"); break; }
    }
    if (s.sc.modo === "sbv" && !s.aedOn && s.bls.pedirDae !== null && s.t - s.bls.pedirDae === s.cfg.aedChegaEm) log(s, "info", "O DAE chegou. Ligue-o e coloque as pás.");
  }
  return s;
}

const pausaFim = (s: State) => { if (s.pausaDesde !== null && s.cprFirst !== null) { const p = s.t - s.pausaDesde; s.pausas.push(p); if (p > 10) log(s, "erro", `Pausa nas compressões de ${p} s (alvo: peri-choque <5 s; nunca >10 s).`, "pausa_longa"); else if (p > 5) log(s, "aviso", `Pausa de ${p} s: o alvo ERC 2025 é <5 s à volta do choque (carregue durante as compressões).`); } s.pausaDesde = null; };
const pausaIni = (s: State) => { if (s.cpr) { s.cpr = false; s.pausaDesde = s.t; } };
const novoCiclo = (s: State) => { s.cicloInicio = s.t; s.c0 = { cpr: s.cprT, arrest: s.arrestT }; s.analisando = false; s.afastado = false; };
export const fracaoCiclo = (s: State) => (s.arrestT - s.c0.arrest > 0 ? (s.cprT - s.c0.cpr) / (s.arrestT - s.c0.arrest) : 0);
export const fracaoTotal = (s: State) => (s.arrestT > 0 ? s.cprT / s.arrestT : 0);

export type Action =
  | { a: "resgate" | "seguranca" | "estimular" | "via_aerea" | "respiracao" | "ligar112" | "pedir_dae" | "dae_ligar" | "chamar_ajuda" | "iniciar_cpr" | "parar_cpr" | "monitor" | "pads" | "analisar" | "afastar" | "pulso" | "iv" | "adrenalina" | "amiodarona" | "atropina" | "sga" | "tot" | "ventilar" | "capnografia" | "pacing" | "inf_adrenalina" | "pads_ap" | "lidocaina" | "calcio" | "bicarbonato" | "fluidos" | "concluir" }
  | { a: "carregar"; energia: number } | { a: "choque"; sync?: boolean } | { a: "causa"; causa: Cause } | { a: "posrosc"; item: string };

export const POSROSC_ITENS = ["via_aerea", "o2_94_98", "pam", "ecg12", "icp", "febre", "uci"];

export function act(s0: State, ac: Action): State {
  if (s0.fim && ac.a !== "concluir") return s0;
  const s = structuredClone(s0); const sbv = s.sc.modo === "sbv"; const parag = emParagem(s);
  const ped = s.sc.ped; const D = ped ? pedDoses(ped.peso) : null;
  switch (ac.a) {
    case "resgate":
      if (!ped) { log(s, "info", "As 5 insuflações iniciais são do algoritmo pediátrico."); break; }
      if (s.resgate !== null) { log(s, "info", "As 5 insuflações iniciais já foram feitas."); break; }
      if (!parag) { log(s, "info", "Respira: não são necessárias insuflações de resgate."); break; }
      s.resgate = s.t; s.o2 = true; log(s, "ok", "5 insuflações iniciais (observar a elevação do tórax).");
      if (s.cause === "hipoxia" && s.sc.modo !== "sav" && !s.causeTreated) { s.causeTreated = true; s.causasTratadas.push("hipoxia"); }
      break;
    case "seguranca": s.bls.seguranca ??= s.t; log(s, "ok", "Segurança verificada (local seguro para si e para a vítima)."); break;
    case "estimular": s.bls.estimular ??= s.t; log(s, "info", parag ? "Sem resposta: vítima inconsciente." : "Responde de forma lenta."); break;
    case "via_aerea": s.bls.via ??= s.t; log(s, "ok", "Via aérea aberta (extensão da cabeça e elevação do queixo)."); break;
    case "respiracao": s.bls.resp ??= s.t; log(s, parag ? "ok" : "info", parag ? "Sem respiração normal (observado durante 10 s)." : "Respira."); break;
    case "ligar112": s.bls.ligar112 ??= s.t; s.ajuda ??= s.t; log(s, "ok", "112 ativado (em alta voz, junto da vítima)."); break;
    case "pedir_dae": s.bls.pedirDae ??= s.t; log(s, "ok", `DAE pedido: chega aproximadamente em ${s.cfg.aedChegaEm} s.`); break;
    case "dae_ligar":
      if (s.bls.pedirDae === null || s.t - s.bls.pedirDae < s.cfg.aedChegaEm) { log(s, "erro", "Ainda não há DAE disponível: peça-o primeiro e aguarde.", "dae_indisponivel"); break; }
      s.aedOn = true; s.pads = true; s.monitor = true; log(s, "ok", "DAE ligado e pás colocadas (siga as instruções de voz)."); break;
    case "chamar_ajuda": s.ajuda ??= s.t; log(s, "ok", "Equipa de reanimação / carro de emergência chamados."); break;
    case "iniciar_cpr":
      if (sbv && (s.bls.seguranca === null || s.bls.estimular === null || s.bls.resp === null)) log(s, "erro", "Compressões iniciadas antes de verificar segurança, resposta e respiração (ordem do algoritmo SBV).", "ordem_sbv");
      if (ped && sbv && s.resgate === null && parag && !s.cpr) log(s, "erro", "Pediatria: faça as 5 insuflações iniciais antes das compressões (a paragem na criança é quase sempre hipóxica).", "ordem_sbv_ped");
      if (ped && s.sc.modo === "brady" && !s.o2) { log(s, "erro", "Bradicardia pediátrica: primeiro oxigenar e ventilar. Compressões só se FC <60/min com má perfusão apesar de ventilação eficaz.", "brady_ped_sem_o2"); break; }
      if (!parag) { log(s, "erro", "A vítima tem pulso/ritmo organizado: compressões desnecessárias.", "cpr_sem_indicacao"); break; }
      if (s.cpr) break; const retoma = s.pausaDesde !== null; pausaFim(s); s.cpr = true; s.cprFirst ??= s.t;
      if (retoma || s.cicloInicio === null) novoCiclo(s); log(s, "ok", ped ? `Compressões 15:2 iniciadas (100–120/min, ⅓ do diâmetro ântero-posterior${ped.peso < 10 ? ", técnica dos 2 polegares" : ""}).` : "Compressões 30:2 iniciadas (100–120/min, 5–6 cm).");
      if (s.cprFirst === s.t) log(s, "info", `Tempo até à 1.ª compressão: ${s.t} s.`); break;
    case "parar_cpr": if (s.cpr) { pausaIni(s); log(s, "aviso", "Compressões interrompidas."); } break;
    case "pads_ap":
      if (!s.pads) { log(s, "erro", "Coloque primeiro as pás.", "sem_pads"); break; }
      if (s.apPads) { log(s, "info", "Pás já em posição ântero-posterior."); break; }
      s.apPads = true; if (CHOCAVEL.includes(s.rhythm) && s.shocks >= 3) { s.cfg.pChoque = Math.max(s.cfg.pChoque, 0.95); log(s, "ok", "Pás mudadas para posição ântero-posterior após 3 choques ineficazes (ERC 2025)."); } else log(s, "info", "Pás ântero-posteriores: só indicado se 3 choques forem ineficazes (a posição inicial é ântero-lateral)."); break;
    case "monitor": s.monitor = true; log(s, "ok", "Monitor/desfibrilhador ligado em modo manual."); break;
    case "pads": s.pads = true; s.monitor = true; log(s, "ok", "Pás/elétrodos colocados."); break;
    case "analisar":
      if (!s.monitor && !s.pads) { log(s, "erro", "Sem monitor/pás não é possível ver o ritmo.", "sem_monitor"); break; }
      pausaIni(s); s.analisando = true; log(s, "info", `Ritmo: ${nomeRitmo(s.rhythm)}.${s.pulse ? "" : " Verifique pulso se ritmo organizado."}`); break;
    case "carregar": if (!s.pads) { log(s, "erro", "Sem pás/elétrodos colocados.", "sem_pads"); break; } s.carga = ac.energia; log(s, "info", `Desfibrilhador carregado a ${ac.energia} J${ped ? ` (${(ac.energia / ped.peso).toFixed(1).replace(".", ",")} J/kg)` : ""}.`);
      if (ped && D && ac.energia > D.energiaMax) log(s, "erro", `Energia excessiva para ${ped.peso} kg: alvo 4 J/kg ≈ ${D.energia} J (máx. 8 J/kg na FV refratária).`, "energia_ped");
      else if (ped && D && s.rhythm !== "TACHI" && Math.abs(ac.energia - D.energia) / D.energia > 0.35 && s.shocks < 6) log(s, "aviso", `Pediatria: choque a 4 J/kg ≈ ${D.energia} J para ${ped.peso} kg.`);
      break;
    case "afastar": s.afastado = true; log(s, "ok", "«Afastem-se!»: oxigénio retirado, ninguém em contacto."); break;
    case "choque": return choque(s, !!ac.sync);
    case "pulso": return pulso(s);
    case "iv": s.iv = true; log(s, "ok", "Acesso EV/IO obtido."); break;
    case "adrenalina": return adrenalina(s);
    case "amiodarona":
      if (!s.iv) { log(s, "erro", "Sem acesso EV/IO.", "sem_acesso"); break; }
      if (!CHOCAVEL.includes(s.rhythm)) { log(s, "erro", "Amiodarona só está indicada em FV/TVsp refratária.", "amio_indevida"); break; }
      if (s.shocks < 3) { log(s, "erro", "Amiodarona antes do 3.º choque.", "amio_cedo"); break; }
      if (s.amio === 0) { s.amio = 1; log(s, "ok", D ? `Amiodarona ${D.amiodarona} mg EV/IO (5 mg/kg).` : "Amiodarona 300 mg EV."); } else if (s.amio === 1 && s.shocks >= 5) { s.amio = 2; log(s, "ok", D ? `Amiodarona ${D.amiodarona} mg EV/IO (5 mg/kg, após o 5.º choque).` : "Amiodarona 150 mg EV (após o 5.º choque)."); } else log(s, "erro", "Dose de amiodarona fora do esquema (300 mg após o 3.º choque; 150 mg após o 5.º).", "amio_dose"); break;
    case "lidocaina":
      if (!s.iv) { log(s, "erro", "Sem acesso EV/IO.", "sem_acesso"); break; }
      if (!CHOCAVEL.includes(s.rhythm)) { log(s, "erro", "Antiarrítmico só em FV/TVsp refratária.", "amio_indevida"); break; }
      if (s.shocks < 3) { log(s, "erro", "Antiarrítmico antes do 3.º choque.", "amio_cedo"); break; }
      if (s.amio > 0 && s.lido === 0) { log(s, "erro", "Já recebeu amiodarona: não misture antiarrítmicos sem indicação.", "amio_dose"); break; }
      if (s.lido === 0) { s.lido = 1; log(s, "ok", D ? `Lidocaína ${D.lidocaina} mg EV/IO (1 mg/kg, alternativa à amiodarona).` : "Lidocaína 100 mg EV (alternativa à amiodarona)."); } else if (s.lido === 1 && s.shocks >= 5) { s.lido = 2; log(s, "ok", "Lidocaína 50 mg EV adicional (após o 5.º choque)."); } else log(s, "erro", "Dose fora do esquema (100 mg após o 3.º choque; 50 mg após o 5.º).", "amio_dose"); break;
    case "calcio": case "bicarbonato": {
      const nome = ac.a === "calcio" ? "Cálcio" : "Bicarbonato de sódio";
      if (!s.iv) { log(s, "erro", "Sem acesso EV/IO.", "sem_acesso"); break; }
      if (!emParagem(s)) { log(s, "erro", `${nome} fora de paragem cardíaca sem indicação.`, "calcio_bic_rotina"); break; }
      if (s.cause === "metabolica" || (ac.a === "bicarbonato" && s.cause === "toxicos")) { log(s, "ok", `${nome} EV: indicação específica (${s.cause === "metabolica" ? "alteração metabólica, ex.: hipercaliemia" : "intoxicação"}).`); if (!s.causeTreated) { s.causeTreated = true; s.causasTratadas.push(s.cause); } }
      else log(s, "erro", `${nome} não deve ser dado por rotina na paragem cardíaca (ERC 2025): só em indicações muito específicas.`, "calcio_bic_rotina"); break; }
    case "fluidos":
      if (!emParagem(s)) { log(s, "info", "Fluidos EV conforme a situação clínica."); break; }
      if (s.cause === "hipovolemia") { log(s, "ok", D ? `Bólus de cristaloide ${D.fluidos} ml (10 ml/kg): indicado na paragem por hipovolemia.` : "Fluidos (cristaloide isotónico) durante a RCP: indicados na paragem por hipovolemia."); if (!s.causeTreated) { s.causeTreated = true; s.causasTratadas.push("hipovolemia"); } }
      else log(s, "erro", "Fluidos durante a RCP só se a paragem for causada por hipovolemia (ERC 2025).", "fluidos_sem_indicacao"); break;
    case "atropina":
      if (ped && s.rhythm === "BRADI") { log(s, "erro", "Bradicardia pediátrica hipóxica: a atropina não trata a causa (reserva-se à bradicardia vagal). Oxigenar e ventilar primeiro.", "atropina_ped"); break; }
      if (s.rhythm !== "BRADI") { log(s, "erro", "Atropina não indicada neste ritmo.", "atropina_indevida"); break; }
      if (!s.iv) { log(s, "erro", "Sem acesso EV.", "sem_acesso"); break; }
      if (s.atro >= 6) { log(s, "aviso", "Dose máxima de atropina (3 mg) atingida."); break; }
      s.atro += 1; log(s, "ok", `Atropina 500 µg EV (total ${s.atro * 0.5} mg).`);
      if (s.cfg.respondeAtropina) { s.rhythm = "SINUS"; s.fim = "estavel"; s.fimT = s.t; log(s, "ok", "Resposta à atropina: FC 78/min, PA estável."); } else log(s, "aviso", "Sem resposta à atropina (ineficaz no bloqueio AV de alto grau com QRS largo): pacing (transvenoso precoce; transcutâneo como ponte) ou isoprenalina/adrenalina em perfusão (ERC 2025).", "sem_resposta"); break;
    case "pacing":
      if (s.rhythm !== "BRADI") { log(s, "erro", "Pacing não indicado.", "pacing_indevido"); break; }
      s.pacing = true; s.rhythm = "SINUS"; s.fim = "estavel"; s.fimT = s.t; log(s, "ok", "Pacing transcutâneo com captura: FC 70/min, PA a subir."); break;
    case "inf_adrenalina":
      if (s.rhythm !== "BRADI") { log(s, "erro", "Perfusão de adrenalina não indicada.", "inf_indevida"); break; }
      s.infAdr = true; s.rhythm = "SINUS"; s.fim = "estavel"; s.fimT = s.t; log(s, "ok", "Perfusão de adrenalina 2–10 µg/min: FC 70/min, PA a subir."); break;
    case "sga": s.airway = "SGA"; log(s, "ok", "Dispositivo supraglótico colocado."); break;
    case "tot": s.airway = "TOT"; if (!s.capno) log(s, "erro", "Tubo colocado sem capnografia em onda: o traçado sustentado de EtCO₂ é obrigatório para excluir posição esofágica.", "tot_sem_capno"); else log(s, "ok", "Tubo endotraqueal colocado e confirmado por capnografia em onda."); break;
    case "ventilar": s.o2 = true; if (s.airway === "nenhuma") s.airway = "mascara"; log(s, "ok", "Ventilação com O₂ a 100% (insuflador manual).");
      if (ped && s.sc.modo === "brady" && s.rhythm === "BRADI") { s.rhythm = "SINUS"; s.fim = "estavel"; s.fimT = s.t; s.causeTreated = true; s.causasTratadas.push("hipoxia"); log(s, "ok", "Com oxigenação e ventilação eficazes: FC sobe para 125/min, SpO₂ 95%, melhor perfusão."); break; } if (s.cause === "hipoxia" && !s.causeTreated) { s.causeTreated = true; s.causasTratadas.push("hipoxia"); log(s, "ok", "Hipóxia corrigida."); } break;
    case "capnografia": s.capno = true; log(s, "ok", "Capnografia ligada."); break;
    case "causa": return tratarCausa(s, ac.causa);
    case "posrosc":
      if (s.fim !== "ROSC") break; if (!s.posRosc.includes(ac.item)) s.posRosc.push(ac.item); log(s, "ok", `Pós-ROSC: ${ac.item}`); break;
    case "concluir": if (!s.fim) { s.fim = "morte"; s.fimT = s.t; log(s, "aviso", "Sessão terminada pelo utilizador."); } break;
  }
  return s;
}

export const nomeRitmo = (r: Rhythm) => ({ VF: "Fibrilhação ventricular", pVT: "Taquicardia ventricular sem pulso", ASY: "Assistolia", PEA: "Ritmo organizado (AESP se sem pulso)", BRADI: "Bradicardia", TACHI: "Taquicardia de QRS largo", ORG: "Ritmo organizado", SINUS: "Ritmo sinusal" } as Record<Rhythm, string>)[r];

function choque(s: State, sync: boolean): State {
  if (s.carga === null) { log(s, "erro", "Carregue o desfibrilhador antes do choque.", "choque_sem_carga"); return s; }
  const e = s.carga; s.carga = null;
  if (!s.afastado) log(s, "erro", "Choque sem o aviso «Afastem-se!».", "choque_sem_afastar"); s.afastado = false;
  if (s.rhythm === "TACHI") {
    if (!sync) { s.rhythm = "VF"; s.pulse = false; log(s, "erro", "Choque NÃO sincronizado em taquicardia com pulso: induziu fibrilhação ventricular!", "choque_sem_sync"); return s; }
    if (e < 120) { log(s, "aviso", "Energia baixa: a cardioversão inicia-se a 120–150 J (bifásico)."); }
    if (rand(s) < s.cfg.pChoque || e >= 150) { s.rhythm = "SINUS"; s.fim = "estavel"; s.fimT = s.t; log(s, "ok", `Cardioversão sincronizada a ${e} J: ritmo sinusal, PA estável.`); } else log(s, "aviso", "Sem reversão: repita com energia superior.");
    return s;
  }
  if (sync && CHOCAVEL.includes(s.rhythm)) { log(s, "erro", "Modo sincronizado em FV/TVsp: o desfibrilhador não descarrega (sem onda R). Desative o sync.", "sync_em_fv"); return s; }
  if (!CHOCAVEL.includes(s.rhythm)) { log(s, "erro", `Choque em ritmo não chocável (${nomeRitmo(s.rhythm)}).`, "choque_nao_chocavel"); return s; }
  s.shocks += 1; s.primeiroChoque ??= s.t; if (s.sc.ped) { /* energia já avaliada ao carregar (J/kg) */ } else if (e < 150 && s.shocks === 1) log(s, "aviso", "Primeiro choque bifásico: pelo menos 150 J (130–150 J em pulsado). Em dúvida, use a energia máxima."); else if (e < 150) log(s, "aviso", "Considere escalar a energia após um choque falhado.");
  if (rand(s) < s.cfg.pChoque) { s.rhythm = "ORG"; log(s, "ok", `Choque ${s.shocks} (${e} J): ritmo organizado no monitor. Retome compressões já; pulso só ao fim do ciclo.`); }
  else log(s, "aviso", `Choque ${s.shocks} (${e} J): mantém ${nomeRitmo(s.rhythm)}. Retome compressões já.`);
  if (!s.apPads && s.shocks === 3 && CHOCAVEL.includes(s.rhythm)) log(s, "aviso", "FV refratária (3 choques seguidos): confirme as pás ântero-laterais (apical sob a axila, linha média axilar), prepare pás novas no próximo ciclo e considere mudar o vetor para ântero-posterior (ERC 2025). Não use duplo choque sequencial por rotina.");
  if (s.shocks === 3 && CHOCAVEL.includes(s.rhythm) && !s.apPads) log(s, "aviso", "3 choques ineficazes: considere pás em posição ântero-posterior e reveja as causas reversíveis.");
  novoCiclo(s); s.analisando = false; return s;
}

function pulso(s: State): State {
  pausaIni(s); const antes = s.t; s.cpr = false; const a = advance(s, 10); Object.assign(s, a); if (s.fim) return s;
  if (!s.pulse && CHOCAVEL.includes(s.rhythm)) { log(s, "aviso", "FV/TVsp: sem pulso, o ritmo é chocável — choque, não pesquisa de pulso."); return s; }
  const f = fracaoCiclo(s); let rosc = false;
  if (s.rhythm === "ORG") rosc = rand(s) < s.cfg.pRosc * (f >= 0.5 ? 1 : 0.4);
  else if (s.rhythm === "PEA" || s.rhythm === "ASY") rosc = s.causeTreated && s.adr >= 1 && f >= 0.6 && rand(s) < s.cfg.pRosc;
  if (rosc) { s.pulse = true; s.rhythm = "SINUS"; s.fim = "ROSC"; s.fimT = s.t; s.cpr = false; log(s, "ok", `Pulso palpável: ROSC aos ${Math.round(s.t)} s! Inicie os cuidados pós-reanimação.`); }
  else { if (s.rhythm === "ORG") s.rhythm = "PEA"; log(s, "info", `Sem pulso (${Math.round(s.t - antes)} s). Retome compressões e reveja as causas reversíveis.`); }
  return s;
}

function adrenalina(s: State): State {
  if (!s.iv) { log(s, "erro", "Sem acesso EV/IO.", "sem_acesso"); return s; }
  if (!emParagem(s) && s.rhythm !== "ORG") { log(s, "erro", "Adrenalina em bolus 1 mg só em paragem cardíaca.", "adr_indevida"); return s; }
  if (CHOCAVEL.includes(s.rhythm) && s.shocks < 3) log(s, "erro", "Adrenalina em ritmo chocável antes do 3.º choque (esquema ERC: após o 3.º choque).", "adr_cedo_fv");
  if (s.adrUltima !== null && s.t - s.adrUltima < 180) log(s, "erro", `Adrenalina repetida ao fim de ${Math.round(s.t - s.adrUltima)} s (intervalo 3–5 min).`, "adr_intervalo");
  s.adr += 1; s.adrUltima = s.t; s.primeiraAdr ??= s.t; log(s, "ok", s.sc.ped ? `Adrenalina ${pedDoses(s.sc.ped.peso).adrenalina} µg EV/IO (10 µg/kg; dose ${s.adr}).` : `Adrenalina 1 mg EV (dose ${s.adr}).`); return s;
}

function tratarCausa(s: State, c: Cause): State {
  if (s.causasTratadas.includes(c)) { log(s, "info", "Esta causa já foi tratada."); return s; }
  s.causasTratadas.push(c);
  if (s.cause === c) { s.causeTreated = true; log(s, "ok", `Causa reversível identificada e tratada: ${CAUSAS[c].nome} — ${CAUSAS[c].tratamento}`); }
  else log(s, "info", `${CAUSAS[c].nome}: sem evidência neste doente (tratamento ${CAUSAS[c].tratamento.toLowerCase()} não alterou o quadro).`);
  return s;
}

export function devePesquisarRitmo(s: State) { return s.cpr && s.cicloInicio !== null && s.t - s.cicloInicio >= 120; }
