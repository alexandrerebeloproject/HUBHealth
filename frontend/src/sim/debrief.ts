import { CAUSAS } from "./scenarios";
import { CHOCAVEL, fracaoTotal, State } from "./engine";

export const ERRO: Record<string, { texto: string; ref: string; peso: number }> = {
  pausa_longa: { texto: "Pausas longas nas compressões", ref: "ERC 2025: interrupção peri-choque <5 s (carregar durante as compressões); nenhuma pausa deve exceder 10 s.", peso: 4 },
  choque_nao_chocavel: { texto: "Choque num ritmo não chocável", ref: "Só FV/TVsp são chocáveis; em AESP/assistolia faça compressões, adrenalina e trate causas reversíveis.", peso: 10 },
  choque_sem_afastar: { texto: "Choque sem aviso «Afastem-se!»", ref: "Segurança: ninguém em contacto com a vítima/maca, O₂ afastado, antes de cada choque.", peso: 8 },
  choque_sem_carga: { texto: "Choque sem carregar o desfibrilhador", ref: "Carregue durante as compressões para encurtar a pausa.", peso: 3 },
  choque_sem_sync: { texto: "Choque não sincronizado em taquicardia com pulso", ref: "Em taquicardia instável com pulso use cardioversão SINCRONIZADA (120–150 J); choque assíncrono pode induzir FV.", peso: 15 },
  sync_em_fv: { texto: "Modo sincronizado em FV/TVsp", ref: "Em FV/TVsp o choque é assíncrono; o modo sync não descarrega e atrasa o tratamento.", peso: 6 },
  adr_cedo_fv: { texto: "Adrenalina antes do 3.º choque em ritmo chocável", ref: "ERC 2025: ritmo chocável — adrenalina 1 mg após o 3.º choque; amiodarona 300 mg após o 3.º e 150 mg após o 5.º.", peso: 6 },
  calcio_bic_rotina: { texto: "Cálcio/bicarbonato sem indicação específica", ref: "ERC 2025: não dar cálcio, bicarbonato de sódio ou corticoides por rotina na paragem; só em indicações muito específicas (ex.: hipercaliemia).", peso: 8 },
  fluidos_sem_indicacao: { texto: "Fluidos na RCP sem hipovolemia", ref: "ERC 2025: fluidos durante a RCP só se a causa for hipovolemia.", peso: 4 },
  tot_sem_capno: { texto: "Tubo traqueal sem capnografia em onda", ref: "ERC 2025: um traçado sustentado de EtCO₂ é obrigatório para excluir posição esofágica.", peso: 8 },
  adr_intervalo: { texto: "Adrenalina repetida com intervalo <3 min", ref: "Repetir adrenalina a cada 3–5 min (alternadamente, em ciclos de 2 min).", peso: 5 },
  adr_indevida: { texto: "Adrenalina em bolus fora de paragem", ref: "O bolus de 1 mg é para paragem cardíaca.", peso: 8 },
  amio_cedo: { texto: "Amiodarona antes do 3.º choque", ref: "300 mg após o 3.º choque; 150 mg após o 5.º.", peso: 6 },
  amio_indevida: { texto: "Amiodarona em ritmo não chocável", ref: "Só indicada em FV/TVsp refratária.", peso: 6 },
  amio_dose: { texto: "Dose de amiodarona fora do esquema", ref: "300 mg e depois 150 mg.", peso: 4 },
  atropina_indevida: { texto: "Atropina fora de indicação", ref: "Atropina 500 µg EV (máx. 3 mg) na bradicardia instável; não em paragem.", peso: 6 },
  sem_monitor: { texto: "Tentou analisar sem monitor/pás", ref: "Ligue o monitor/desfibrilhador e coloque as pás cedo.", peso: 3 },
  sem_acesso: { texto: "Fármaco sem acesso EV/IO", ref: "Obtenha acesso EV/IO sem interromper compressões.", peso: 3 },
  sem_pads: { texto: "Carregou sem pás colocadas", ref: "Coloque pás/elétrodos antes de carregar.", peso: 2 },
  cpr_sem_indicacao: { texto: "Compressões em doente com pulso", ref: "Confirme sinais de circulação antes de iniciar compressões.", peso: 8 },
  ordem_sbv: { texto: "Compressões antes de segurança, resposta e respiração", ref: "ERC 2025: verificar (segurança, resposta) → chamar 112 → abrir via aérea e ver a respiração (≤10 s) → iniciar RCP → DAE.", peso: 6 },
  dae_indisponivel: { texto: "Usou DAE ainda não disponível", ref: "Peça o DAE e continue as compressões até chegar.", peso: 2 },
  sem_fluxo: { texto: "4 min sem compressões", ref: "Sem compressões, a sobrevivência desce 10% por minuto.", peso: 40 },
  pacing_indevido: { texto: "Pacing sem indicação", ref: "Pacing é para bradicardia instável refratária à atropina.", peso: 4 },
  inf_indevida: { texto: "Perfusão de adrenalina sem indicação", ref: "Reserva-se para bradicardia instável refratária.", peso: 4 },
};

export interface Metrica { nome: string; valor: string; alvo: string; ok: boolean | null }
export interface Debrief { metricas: Metrica[]; erros: { codigo: string; n: number; texto: string; ref: string }[]; pontos: number; nota: string; causa?: string; perguntas: string[]; resultado: string }
const mmss = (x: number | null) => (x === null ? "—" : `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, "0")}`);

export function debrief(s: State): Debrief {
  const par = !s.sc.pulso; const choc = CHOCAVEL.includes(s.sc.ritmo);
  const f = fracaoTotal(s); const longas = s.pausas.filter((p) => p > 10).length; const m: Metrica[] = [];
  if (par) {
    m.push({ nome: "Tempo até à 1.ª compressão", valor: mmss(s.cprFirst), alvo: "≤ 0:30 (SBV) / ≤ 1:00", ok: s.cprFirst !== null && s.cprFirst <= (s.sc.modo === "sbv" ? 30 : 60) });
    m.push({ nome: "Fração de compressões", valor: `${Math.round(f * 100)}%`, alvo: "≥ 60% (ideal >80%)", ok: f >= 0.6 });
    m.push({ nome: "Pausa mais longa", valor: `${Math.max(0, ...s.pausas)} s`, alvo: "peri-choque <5 s; nunca >10 s", ok: longas === 0 });
    if (choc) m.push({ nome: "Tempo até ao 1.º choque", valor: mmss(s.primeiroChoque), alvo: "o mais cedo possível (IHCA <3:00, ERC 2025)", ok: s.primeiroChoque !== null && s.primeiroChoque <= 180 });
    else m.push({ nome: "Tempo até à 1.ª adrenalina", valor: mmss(s.primeiraAdr), alvo: "logo que possível (≤ 3:00)", ok: s.sc.modo === "sbv" ? null : s.primeiraAdr !== null && s.primeiraAdr <= 180 });
    m.push({ nome: "Pedido de ajuda / 112", valor: mmss(s.ajuda), alvo: "nos primeiros 60 s", ok: s.ajuda !== null && s.ajuda <= 60 });
    if (s.cause) m.push({ nome: "Causa reversível tratada", valor: s.causeTreated ? "sim" : "não", alvo: "identificar (4H/4T) em ritmos não chocáveis", ok: choc ? null : s.causeTreated });
    m.push({ nome: "Choques / adrenalina / antiarrítmico", valor: `${s.shocks} / ${s.adr} / ${s.amio + s.lido}`, alvo: "segundo o algoritmo", ok: null });
  } else {
    m.push({ nome: "Tempo até estabilizar", valor: mmss(s.fimT), alvo: "o mais cedo possível", ok: s.fim === "estavel" });
  }
  const cont: Record<string, number> = {}; s.erros.forEach((c) => (cont[c] = (cont[c] ?? 0) + 1));
  const erros = Object.entries(cont).map(([codigo, n]) => ({ codigo, n, texto: ERRO[codigo]?.texto ?? codigo, ref: ERRO[codigo]?.ref ?? "" }));
  let pontos = 100; for (const e of erros) pontos -= Math.min(20, (ERRO[e.codigo]?.peso ?? 3) * e.n);
  if (par) { if (s.cprFirst === null) pontos -= 30; else if (s.cprFirst > 60) pontos -= 15; else if (s.cprFirst > 30 && s.sc.modo === "sbv") pontos -= 8; if (f < 0.6) pontos -= 15; if (choc && (s.primeiroChoque === null || s.primeiroChoque > 180)) pontos -= 10; if (s.ajuda === null) pontos -= 5;
    if (!choc && s.cause && !s.causeTreated && s.sc.modo !== "sbv") pontos -= 15; }
  pontos = Math.max(0, Math.min(100, Math.round(pontos)));
  const resultado = s.fim === "ROSC" ? "ROSC alcançado" : s.fim === "estavel" ? "Doente estabilizado" : s.fim === "morte" ? "Sem ROSC / sessão terminada" : "Em curso";
  const perguntas = ["O que correu melhor? O que faria de diferente?", "Em que momento perdeu mais tempo e porquê?", choc ? "Porque se adia a adrenalina até ao 3.º choque no ritmo chocável?" : "Quais das causas 4H/4T eram sugeridas pelo cenário e que pistas as indicavam?", "Como comunicou com a equipa (líder, tarefas, ciclo de 2 min)?", "O que mudaria na preparação do carro de emergência/desfibrilhador?"];
  return { metricas: m, erros, pontos, nota: pontos >= 85 ? "Muito bom" : pontos >= 70 ? "Bom" : pontos >= 50 ? "A melhorar" : "Rever o algoritmo", causa: s.cause ? `${CAUSAS[s.cause].nome} — ${CAUSAS[s.cause].pista}` : undefined, perguntas, resultado };
}

export function resumoTexto(s: State, d: Debrief): string {
  return `Cenário de simulação (fictício): ${s.sc.titulo}. Resultado: ${d.resultado}; pontuação ${d.pontos}/100.\nMétricas: ${d.metricas.map((m) => `${m.nome} ${m.valor}`).join("; ")}.\nErros: ${d.erros.length ? d.erros.map((e) => `${e.texto} (×${e.n})`).join("; ") : "nenhum"}.\nPode fazer o debriefing comigo, com perguntas socráticas e referência às guidelines ERC?`;
}
