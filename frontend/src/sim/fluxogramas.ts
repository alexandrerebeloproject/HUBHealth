// Fluxogramas de consulta rápida (SAV adulto ERC 2025; SBV/DAE segundo a brochura ERC 2025).
// Resumos de apoio: confirmar sempre na versão em vigor e no protocolo local. Sem cenários pediátricos.
import { CAUSAS } from "./scenarios";

export type Tipo = "inicio" | "acao" | "chocavel" | "naochoc" | "farmaco" | "alerta" | "fim";
export type Bloco =
  | { k: Tipo; t: string; d?: string }
  | { k: "volta"; t: string }
  | { k: "grelha"; itens: { t: string; d: string }[] }
  | { k: "decisao"; t: string; sim: Ramo; nao: Ramo };
export interface Ramo { r: string; b: Bloco[] }
export interface Fluxo { id: string; grupo: "SBV / DAE" | "SAV" | "Ritmos" | "Pós-ROSC"; curto: string; titulo: string; blocos: Bloco[]; chave: string[]; nota?: string }

const A = (t: string, d?: string): Bloco => ({ k: "acao", t, d });
const CH = (t: string, d?: string): Bloco => ({ k: "chocavel", t, d });
const NC = (t: string, d?: string): Bloco => ({ k: "naochoc", t, d });
const F = (t: string, d?: string): Bloco => ({ k: "farmaco", t, d });
const AL = (t: string, d?: string): Bloco => ({ k: "alerta", t, d });
const FIM = (t: string, d?: string): Bloco => ({ k: "fim", t, d });
const INI = (t: string, d?: string): Bloco => ({ k: "inicio", t, d });
const V = (t: string): Bloco => ({ k: "volta", t });
const D = (t: string, sim: Ramo, nao: Ramo): Bloco => ({ k: "decisao", t, sim, nao });

const SAV_FONTE = "SAV adulto: ERC Guidelines 2025 Adult Advanced Life Support (Soar et al., Resuscitation 215:110769).";
const ROSC = FIM("ROSC: cuidados pós-reanimação", "Abordagem ABCDE, O₂ 94–98%, normocapnia, ECG 12 derivações");

export const FLUXOGRAMAS: Fluxo[] = [
  {
    id: "sbv", grupo: "SBV / DAE", curto: "SBV adulto", titulo: "SBV adulto — verificar, chamar, RCP",
    blocos: [
      INI("Vítima inconsciente ou a colapsar"),
      A("VERIFICAR", "Segurança (sua, da vítima e de circunstantes) · sacudir ligeiramente os ombros: «Está bem?»"),
      D("Responde?",
        { r: "Sim", b: [A("Deixar na posição em que está", "Avaliar, pedir ajuda se preciso e reavaliar com regularidade")] },
        { r: "Não", b: [
          A("CHAMAR ajuda", "Gritar por ajuda · 112 em alta voz · no hospital: ativar equipa e pedir DAE"),
          A("Abrir a via aérea", "Inclinar a cabeça e elevar o queixo"),
          D("Respira normalmente? (ver, ouvir, sentir, ≤10 s)",
            { r: "Sim", b: [A("Vigiar e posição lateral de segurança", "Manter contacto com o 112 / equipa")] },
            { r: "Não, ou ofegante (agónica)", b: [
              CH("Iniciar RCP 30:2", "Centro do tórax, 5–6 cm, 100–120/min, deixar reexpandir · sem treino: só compressões contínuas"),
              A("Ligar o DAE logo que chegue", "Pás sem parar a RCP e seguir as instruções (ver DAE)"),
              FIM("Continuar a RCP até", "Chegar o INEM/equipa · vítima acordar, mexer-se e respirar normalmente · exaustão"),
            ] }),
        ] }),
    ],
    chave: ["Respiração ofegante/agónica = paragem cardíaca. Movimentos tipo convulsão breves não excluem paragem.", "Não interromper as compressões mais de 10 s para as 2 insuflações (≈1 s cada, com elevação visível do tórax).", "Sozinho: só vá buscar o DAE se o conseguir trazer e aplicar em ≤1 minuto; senão, comece a RCP.", "Superfície firme; trocar de reanimador cada 2 min com mínima interrupção."],
    nota: "Fonte: brochura ERC 2025 (SBV).",
  },
  {
    id: "dae", grupo: "SBV / DAE", curto: "DAE", titulo: "DAE — desfibrilhação automática externa",
    blocos: [
      INI("Chega o DAE"),
      A("Ligar o DAE", "Seguir as instruções de voz · manter a RCP enquanto prepara as pás"),
      A("Colocar as pás na pele nua", "Infraclavicular direita (ao lado do esterno) e axilar esquerda · evitar tecido mamário"),
      A("«Ninguém toca na vítima»", "O DAE analisa o ritmo"),
      D("Choque aconselhado?",
        { r: "Sim", b: [A("Garantir que ninguém toca", "«Afastem-se!»"), CH("Carregar no botão de choque"), A("RCP imediata durante 2 min")] },
        { r: "Não", b: [NC("«Choque não aconselhado»"), A("RCP imediata durante 2 min", "Sem verificar pulso")] }),
      V("Nova análise do DAE a cada 2 min, até chegar a equipa"),
    ],
    chave: ["O DAE só descarrega se detetar ritmo chocável.", "Cada minuto de atraso na desfibrilhação reduz a sobrevivência em cerca de 10%.", "Retomar as compressões IMEDIATAMENTE após o choque."],
    nota: "Fonte: brochura ERC 2025 (SBV/DAE).",
  },
  {
    id: "sav", grupo: "SAV", curto: "SAV geral", titulo: "SAV adulto — algoritmo geral",
    blocos: [
      INI("Não responde e não respira normalmente"),
      A("Ativar a equipa de reanimação", "No hospital: pedir carro de emergência e desfibrilhador"),
      CH("RCP 30:2 e colocar monitor/pás", "Desfibrilhar em <3 min · pás ântero-laterais"),
      A("Avaliar o ritmo"),
      D("Ritmo chocável?",
        { r: "FV / TV sem pulso", b: [CH("Choque", "Bifásico ≥150 J · pausa peri-choque <5 s"), A("RCP imediata 2 min"), F("Adrenalina e amiodarona após o 3.º choque", "Adrenalina 1 mg a cada 3–5 min · amiodarona 300 mg (150 mg após o 5.º)"), V("Reavaliar o ritmo (ver FV/TVsp)")] },
        { r: "AESP / assistolia", b: [F("Adrenalina 1 mg o mais cedo possível", "Repetir a cada 3–5 min"), A("RCP imediata 2 min"), V("Reavaliar o ritmo (ver AESP / Assistolia)")] }),
      ROSC,
    ],
    chave: ["Durante a RCP: compressões de qualidade, minimizar pausas, O₂ máximo, capnografia em onda, acesso EV (IO após 2 tentativas falhadas).", "Tratar causas reversíveis (4H/4T) sem demora.", "Ritmo organizado → pesquisar pulso; sinais de ROSC → cuidados pós-reanimação.", "Considerar ECPR em doentes selecionados quando a RCP convencional falha, onde exista capacidade."],
    nota: SAV_FONTE,
  },
  {
    id: "fv", grupo: "SAV", curto: "FV / TVsp", titulo: "FV / TV sem pulso (ritmo chocável)",
    blocos: [
      INI("FV ou TV sem pulso confirmada", "FV de qualquer amplitude (mesmo fina) deve ser desfibrilhada"),
      A("Continuar a RCP enquanto carrega", "Pás ântero-laterais (apical debaixo da axila) · carregar durante as compressões"),
      CH("CHOQUE ≥150 J bifásico", "Se não souber a energia: usar a máxima · depois é razoável escalar"),
      A("RCP imediata durante 2 min", "Não parar para ver o ritmo/pulso logo após o choque"),
      D("Ao fim de 2 min: ritmo ainda chocável?",
        { r: "Sim", b: [
          CH("Novo choque", "Choques únicos seguidos de 2 min de RCP"),
          F("3.º choque: adrenalina 1 mg + amiodarona 300 mg", "Lidocaína 100 mg como alternativa · adrenalina repetida a cada 3–5 min"),
          F("5.º choque: amiodarona 150 mg", "Lidocaína +50 mg como alternativa"),
          AL("FV refratária (≥3 choques)", "Confirmar pás corretas · escalar energia · mudar vetor (ântero-posterior) · pás novas"),
          V("Ciclos de 2 min até o ritmo mudar"),
        ] },
        { r: "Não", b: [
          A("Ritmo organizado: pesquisar pulso", "Máx. 10 s, só com complexos organizados"),
          D("Pulso presente?", { r: "Sim", b: [ROSC] }, { r: "Não", b: [NC("Seguir AESP / assistolia", "Adrenalina 1 mg logo que possível")] }),
        ] }),
    ],
    chave: ["Até 3 choques empilhados só se FV/TVsp em paragem testemunhada e monitorizada, com desfibrilhador imediato.", "Via EV primeiro; IO se não conseguir EV em 2 tentativas.", "Duplo choque sequencial não é recomendado por rotina. O soco precordial já não consta das guidelines.", "Tratar 4H/4T em cada ciclo de 2 min."],
    nota: SAV_FONTE,
  },
  {
    id: "aesp", grupo: "SAV", curto: "AESP", titulo: "AESP — atividade elétrica sem pulso",
    blocos: [
      INI("AESP", "Atividade elétrica organizada no monitor, sem pulso"),
      NC("RCP 30:2 de qualidade", "5–6 cm, 100–120/min, minimizar pausas · ventilação com O₂ máximo"),
      A("Acesso EV (IO após 2 tentativas falhadas)"),
      F("Adrenalina 1 mg o mais cedo possível", "Repetir a cada 3–5 min"),
      A("Procurar e tratar causas reversíveis (4H/4T)", "Fluidos só se hipovolemia · POCUS por operador treinado, sem prolongar pausas"),
      A("Capnografia em onda", "Para monitorizar a qualidade da RCP"),
      D("Ao fim de 2 min: sinais de ROSC?",
        { r: "Sim", b: [A("Pesquisar pulso", "Consciência, movimento propositado, onda arterial, subida súbita de EtCO₂"), ROSC] },
        { r: "Não", b: [D("Ritmo passou a chocável (FV/TVsp)?", { r: "Sim", b: [CH("Mudar para FV / TVsp", "Choque ≥150 J")] }, { r: "Não", b: [V("Continuar ciclos de 2 min")] })] }),
    ],
    chave: ["Não dar cálcio, bicarbonato ou corticoides por rotina (só indicações específicas, ex.: hipercaliemia).", "Um EtCO₂ baixo isolado não deve decidir parar a reanimação.", "Pistas rápidas: tamponamento e pneumotórax hipertensivo na ecografia; hipovolemia → volume.", "ECPR em doentes selecionados, onde exista capacidade."],
    nota: SAV_FONTE,
  },
  {
    id: "asy", grupo: "SAV", curto: "Assistolia", titulo: "Assistolia",
    blocos: [
      INI("Assistolia (linha isoelétrica)"),
      AL("Confirmar que é assistolia", "Pás/derivações bem ligadas · aumentar o ganho · outra derivação"),
      A("Procurar ondas P isoladas", "Assistolia ventricular com ondas P responde melhor ao pacing (ver Bradicardia)"),
      NC("RCP 30:2 de qualidade", "5–6 cm, 100–120/min · O₂ máximo"),
      A("Acesso EV (IO após 2 tentativas falhadas)"),
      F("Adrenalina 1 mg o mais cedo possível", "Repetir a cada 3–5 min"),
      A("Tratar causas reversíveis (4H/4T)", "Hipóxia, hipovolemia, hipo/hipercaliemia, hipotermia, tensão, tamponamento, tóxicos, trombose"),
      D("Ao fim de 2 min: ritmo e sinais de ROSC?",
        { r: "Chocável ou ROSC", b: [D("FV/TVsp?", { r: "Sim", b: [CH("Mudar para FV / TVsp")] }, { r: "ROSC", b: [ROSC] })] },
        { r: "Persiste assistolia", b: [V("Continuar ciclos de 2 min e decidir sobre prolongar a reanimação em equipa")] }),
    ],
    chave: ["A assistolia não é chocável: não desfibrilhar.", "Capnografia em onda; EtCO₂ baixo isolado não decide parar.", "Hipotermia: manter a reanimação prolongada e reaquecer."],
    nota: SAV_FONTE,
  },
  {
    id: "brady", grupo: "Ritmos", curto: "Bradicardia", titulo: "Bradicardia",
    blocos: [
      INI("Bradicardia (FC <60/min)", "ABCDE · monitor · acesso EV · ECG 12 derivações · tratar causa"),
      D("Sinais adversos? (choque, síncope, isquemia, insuficiência cardíaca)",
        { r: "Instável", b: [
          AL("Atropina é ineficaz em", "BAV de alto grau com QRS largo · e em transplantados cardíacos"),
          F("Atropina 500 µg EV/IO", "Repetir a cada 3–5 min até 3 mg"),
          D("Resposta satisfatória?",
            { r: "Sim", b: [FIM("Vigiar e tratar a causa")] },
            { r: "Não", b: [
              F("Alternativas", "Isoprenalina 5 µg/min · adrenalina 2–10 µg/min · glucagon (β-bloq./BCC) · aminofilina 100–200 mg (transplante, lesão medular)"),
              A("Pacing", "Transcutâneo como ponte (ou punho enquanto prepara) · transvenoso precoce se refratário"),
              A("Pedir ajuda diferenciada", "Cardiologia / cuidados intensivos"),
            ] }),
        ] },
        { r: "Estável", b: [
          D("Risco de assistolia?",
            { r: "Sim", b: [A("Monitorizar e pacing urgente", "Assistolia recente · BAV Mobitz II · BAV completo com QRS largo · pausa ventricular >3 s")] },
            { r: "Não", b: [FIM("Observar e vigiar", "Procurar e tratar a causa; ECG seriado")] }),
        ] }),
    ],
    chave: ["Perante «assistolia», procurar ondas P: respondem melhor ao pacing.", "Bloqueio nodal (ex.: enfarte inferior) costuma responder à atropina; bloqueio infranodal não.", "Atenção a fármacos: β-bloqueantes, bloqueadores dos canais de cálcio, digoxina; e a hipercaliemia."],
    nota: "Instável: ERC 2025. «Risco de assistolia» segundo o algoritmo de bradicardia ERC 2021; confirmar na versão em vigor.",
  },
  {
    id: "tachi-i", grupo: "Ritmos", curto: "Taquicardia instável", titulo: "Taquiarritmia instável",
    blocos: [
      INI("Taquiarritmia com pulso", "ABCDE · monitor · acesso EV · ECG 12 derivações · O₂ se hipóxia"),
      D("Sinais adversos? (choque PAS <90, síncope, insuficiência cardíaca, isquemia)",
        { r: "Instável", b: [
          CH("Cardioversão elétrica SINCRONIZADA", "TV com pulso: 120–150 J · flutter/TSV: 70–120 J · FA: energia máxima · escalar se falhar"),
          AL("Doente consciente", "Sedação/anestesia cuidadosa antes (risco de deterioração hemodinâmica)"),
          D("Reverteu?",
            { r: "Sim", b: [FIM("Vigiar", "ECG 12 derivações · tratar a causa")] },
            { r: "Não", b: [
              F("Amiodarona 300 mg EV em 10–20 min", "Ou procainamida 10–15 mg/kg em 20 min"),
              A("Repetir a cardioversão"),
              F("Perfusão de amiodarona 900 mg/24 h"),
            ] }),
        ] },
        { r: "Estável", b: [A("Tratamento farmacológico", "Ver «Taquicardia estável»")] }),
    ],
    chave: ["O choque tem de ser sincronizado com a onda R.", "Cardioversão é o tratamento preferido no doente instável ou logo após ROSC.", "Torsade de pointes: sulfato de magnésio e tratar a causa; sem pulso → tratar como paragem (FV/TVsp)."],
    nota: "Fonte: ERC Guidelines 2025 (taquiarritmia instável).",
  },
  {
    id: "tachi-e", grupo: "Ritmos", curto: "Taquicardia estável", titulo: "Taquicardia estável com pulso",
    blocos: [
      INI("Taquicardia estável", "ECG 12 derivações · monitor · acesso EV · tratar causas (dor, febre, hipovolemia)"),
      D("QRS largo (≥0,12 s)?",
        { r: "QRS largo", b: [
          D("Regular?",
            { r: "Sim", b: [F("Provável TV: amiodarona 300 mg EV", "Em 20–60 min, depois 900 mg/24 h"), AL("Se TSV com bloqueio de ramo", "Tratar como TSV (adenosina)")] },
            { r: "Não", b: [AL("Pedir ajuda diferenciada", "FA com bloqueio de ramo · FA pré-excitada · TV polimórfica (torsades: magnésio 2 g em 10 min)")] }),
        ] },
        { r: "QRS estreito", b: [
          D("Regular?",
            { r: "Sim", b: [
              A("Manobras vagais"),
              F("Adenosina 6 mg → 12 mg → 12 mg", "Bólus rápido EV seguido de flush · registar ECG durante"),
              D("Reverteu?", { r: "Sim", b: [FIM("TSV por reentrada", "ECG 12 derivações · vigiar")] }, { r: "Não", b: [A("Pensar em flutter", "Controlo da frequência (β-bloqueante/diltiazem) · ajuda diferenciada")] }),
            ] },
            { r: "Não", b: [A("Provável fibrilhação auricular", "Controlo da frequência (β-bloqueante ou diltiazem) · considerar anticoagulação · ajuda diferenciada")] }),
        ] }),
    ],
    chave: ["Se surgirem sinais adversos, passar a «Taquiarritmia instável» (cardioversão).", "Adenosina: avisar do desconforto transitório; cuidado em asma e pré-excitação com FA.", "TV monomórfica estável com doença estrutural: cardioversão recomendada se o risco de sedação for aceitável."],
    nota: "Resumo segundo o algoritmo de taquicardia ERC 2021 (não conferido com o texto ERC 2025): confirmar na versão em vigor e no protocolo local.",
  },
  {
    id: "posrosc", grupo: "Pós-ROSC", curto: "Pós-ROSC", titulo: "Cuidados pós-reanimação",
    blocos: [
      INI("ROSC", "Retorno da circulação espontânea"),
      A("ABCDE", "Via aérea avançada (intubação) se houver competências"),
      A("Oxigénio e ventilação", "Titular O₂ para SpO₂ 94–98% · normocapnia"),
      A("Objetivo hemodinâmico", "PA sistólica >100 mmHg ou PAM >60–65 mmHg"),
      A("ECG de 12 derivações"),
      D("Supradesnivelamento de ST ou forte suspeita de oclusão coronária?",
        { r: "Sim", b: [F("Angiografia coronária imediata", "Instabilidade hemodinâmica/elétrica reforça a urgência")] },
        { r: "Não", b: [A("Investigar a causa da paragem", "Angiografia/TC conforme a suspeita clínica")] }),
      D("Doente comatoso?",
        { r: "Sim", b: [A("Prevenir a febre", "Temperatura alvo ≤37,5 °C"), A("Prognóstico multimodal", "Exame clínico, eletrofisiologia, biomarcadores, imagem · não antes de ≥72 h")] },
        { r: "Não", b: [A("Vigilância e transferência", "Orientar para o destino adequado")] }),
      FIM("Transferir para UCI", "Reabilitação, rastreio cognitivo/emocional e fadiga até 3 meses; investigar paragens inexplicadas"),
    ],
    chave: ["Evitar hiperóxia e hipocapnia/hipercapnia.", "Avaliação funcional antes da alta e referenciação para reabilitação."],
    nota: "Fonte: brochura ERC 2025 (cuidados pós-reanimação, págs. 43–45).",
  },
  {
    id: "4h4t", grupo: "SAV", curto: "4H / 4T", titulo: "Causas reversíveis (4H / 4T)",
    blocos: [
      INI("Em cada ciclo de 2 min", "Procurar e tratar sem demora"),
      { k: "grelha", itens: (Object.keys(CAUSAS) as (keyof typeof CAUSAS)[]).map((c) => ({ t: CAUSAS[c].nome, d: `${CAUSAS[c].pista} → ${CAUSAS[c].tratamento}` })) },
    ],
    chave: ["Os «4H»: hipóxia, hipovolemia, hipo/hipercaliemia (e outras metabólicas), hipotermia.", "Os «4T»: tensão (pneumotórax hipertensivo), tamponamento, tóxicos, trombose (coronária/pulmonar).", "POCUS por operador treinado pode ajudar, sem prolongar as pausas."],
    nota: SAV_FONTE,
  },
  {
    id: "via", grupo: "SAV", curto: "Via aérea", titulo: "Via aérea e ventilação durante o SAV",
    blocos: [
      INI("Paragem em curso", "Oxigénio na concentração mais alta possível"),
      A("Técnicas básicas primeiro", "Insuflador com máscara bem vedada e via aérea permeável · dois reanimadores se necessário · ≈1 s por insuflação"),
      A("Dispositivo supraglótico", "i-gel preferido ao tubo laríngeo"),
      D("Operador com taxa de sucesso alta (>95% em ≤2 tentativas)?",
        { r: "Sim", b: [A("Intubação traqueal", "Pausa nas compressões <5 s"), AL("Capnografia em onda obrigatória", "Traçado sustentado de EtCO₂ exclui tubo esofágico")] },
        { r: "Não", b: [A("Manter SGA / ventilação básica", "Sem atrasar a RCP")] }),
      A("Com via aérea avançada", "10 insuflações/min sem pausar as compressões (fuga com SGA: pausar para ventilar em 30:2)"),
    ],
    chave: ["Ventilador mecânico: volume controlado ou regulado por pressão, 6–8 mL/kg de peso ideal, FiO₂ máxima, FR 10/min, PEEP 0–5 cmH₂O, trigger inspiratório desligado."],
    nota: SAV_FONTE,
  },
];

/** Texto em Markdown (para imprimir / guardar em PDF), com os ramos indentados. */
export function fluxoMd(f: Fluxo): string {
  const L: string[] = [`# ${f.titulo}`, ""];
  const rec = (bs: Bloco[], n: number) => {
    const ind = "  ".repeat(n);
    for (const b of bs) {
      if (b.k === "decisao") { L.push(`${ind}- **Decisão: ${b.t}**`); L.push(`${ind}  - **${b.sim.r}:**`); rec(b.sim.b, n + 2); L.push(`${ind}  - **${b.nao.r}:**`); rec(b.nao.b, n + 2); }
      else if (b.k === "grelha") b.itens.forEach((i) => L.push(`${ind}- **${i.t}:** ${i.d}`));
      else if (b.k === "volta") L.push(`${ind}- ↺ ${b.t}`);
      else L.push(`${ind}- **${b.t}**${b.d ? `: ${b.d}` : ""}`);
    }
  };
  rec(f.blocos, 0);
  L.push("", "## Pontos-chave", "", ...f.chave.map((c) => `- ${c}`));
  if (f.nota) L.push("", `_${f.nota}_`);
  L.push("", "_Resumo de consulta rápida; não substitui as guidelines em vigor nem o protocolo local._");
  return L.join("\n");
}
