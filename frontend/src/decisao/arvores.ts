// Árvores de decisão determinísticas (resumos de consulta). Cada nó tem texto, opções ou ações.
export interface No { texto: string; opcoes?: { label: string; vai: string }[]; acoes?: string[]; seguinte?: string; fim?: boolean; alerta?: boolean }
export interface Arvore { id: string; titulo: string; area: string; ref: string; inicio: string; nos: Record<string, No> }

export const ARVORES: Arvore[] = [
  {
    id: "hiperk", titulo: "Hipercaliémia aguda no adulto", area: "Diálise / Nefrologia",
    ref: "UK Kidney Association — Treatment of Acute Hyperkalaemia in Adults (2020, atual. 2023); ERC — circunstâncias especiais (paragem por hipercaliemia).",
    inicio: "k", nos: {
      k: { texto: "K⁺ sérico confirmado (excluir hemólise da amostra). Qual a situação?", opcoes: [{ label: "Paragem cardíaca", vai: "paragem" }, { label: "K⁺ ≥ 6,5 mmol/L ou alterações no ECG", vai: "grave" }, { label: "K⁺ 6,0–6,4 sem alterações no ECG", vai: "moderada" }, { label: "K⁺ 5,5–5,9", vai: "ligeira" }] },
      paragem: { alerta: true, texto: "Paragem cardíaca com hipercaliemia suspeita/confirmada.", acoes: ["SAV: compressões, desfibrilhação se ritmo chocável; tratar como causa reversível (4H/4T).", "Cálcio EV em bólus: cloreto de cálcio 10% 10 ml (ou gluconato de cálcio 10% 30 ml).", "Insulina de ação rápida 10 U + 25 g de glicose EV em bólus; vigiar glicemia.", "Bicarbonato de sódio 50 mmol EV se acidose grave ou insuficiência renal.", "Considerar diálise durante/após a RCP onde houver capacidade."], fim: true },
      grave: { texto: "Há alterações no ECG? (T apiculadas, PR longo/P ausente, QRS largo, bradicardia, ritmo sinusoidal)", opcoes: [{ label: "Sim", vai: "calcio" }, { label: "Não", vai: "shift" }] },
      calcio: { alerta: true, texto: "Proteger o miocárdio (não baixa o K⁺).", acoes: ["Gluconato de cálcio 10% 30 ml EV em 5–10 min (ou cloreto de cálcio 10% 10 ml, de preferência por acesso central).", "ECG contínuo; repetir a dose se as alterações persistirem após 5–10 min.", "Cuidado no doente digitalizado (administrar mais lentamente)."], seguinte: "shift" },
      shift: { texto: "Deslocar o K⁺ para dentro das células.", acoes: ["Insulina de ação rápida 10 U + 25 g de glicose EV em 15 min.", "Vigiar glicemia (risco de hipoglicemia até 6 h); se glicemia prévia < 7 mmol/L, perfusão de glicose 10% a seguir.", "Salbutamol 10–20 mg nebulizado como adjuvante (cautela na doença coronária/taquiarritmia)."], seguinte: "remover" },
      moderada: { texto: "Hipercaliémia moderada sem alterações no ECG.", acoes: ["Insulina-glicose como na forma grave; considerar salbutamol.", "ECG e monitorização conforme o contexto."], seguinte: "remover" },
      remover: { texto: "Remover o K⁺ do organismo e tratar a causa.", acoes: ["Suspender/rever fármacos: IECA/ARA, espironolactona/eplerenona, AINE, suplementos de K⁺, trimetoprim, heparina.", "Ligantes de K⁺ (ex.: ciclossilicato de zircónio sódico, patirómero) conforme disponibilidade e protocolo.", "Diálise se refratária, lesão renal grave/anúria ou doente em programa de diálise.", "Repetir K⁺ às 1, 2, 4, 6 e 24 h; procurar a causa (LRA, rabdomiólise, acidose, dieta)."], fim: true },
      ligeira: { texto: "Hipercaliémia ligeira.", acoes: ["Rever fármacos e ingestão; tratar a causa.", "Repetir K⁺ conforme o contexto clínico (função renal, tendência)."], fim: true },
    },
  },
  {
    id: "hid", titulo: "Hipotensão intradialítica", area: "Diálise / Nefrologia",
    ref: "KDOQI Clinical Practice Guidelines for Cardiovascular Disease in Dialysis Patients; European Best Practice Guideline on haemodynamic instability (2007); revisões posteriores.",
    inicio: "ini", nos: {
      ini: { texto: "Queda sintomática da PA durante a hemodiálise (ex.: PAS < 90 ou queda ≥ 20 mmHg com sintomas). Há sinais de gravidade (inconsciência, dor torácica, arritmia, choque, dispneia súbita)?", opcoes: [{ label: "Sim", vai: "grave" }, { label: "Não", vai: "imediato" }] },
      grave: { alerta: true, texto: "Hipotensão grave na sessão.", acoes: ["ABCDE e pedir ajuda; suspender a ultrafiltração (considerar terminar a sessão devolvendo o sangue).", "Trendelenburg; bólus de soro fisiológico 100–250 ml (repetir conforme resposta).", "ECG e monitorização; glicemia.", "Pensar em causas graves: hemorragia, sépsis (cateter), SCA/arritmia, tamponamento, reação ao dialisador/anafilaxia, embolia gasosa, hemólise."], fim: true },
      imediato: { texto: "Medidas imediatas.", acoes: ["Reduzir ou suspender temporariamente a ultrafiltração.", "Posição de Trendelenburg.", "Se não melhorar: bólus de soro fisiológico 100–250 ml.", "Reavaliar PA a cada 5 min antes de retomar a UF."], seguinte: "rec" },
      rec: { texto: "Os episódios são recorrentes?", opcoes: [{ label: "Sim", vai: "prev" }, { label: "Não", vai: "fimok" }] },
      prev: { texto: "Prevenção nas próximas sessões.", acoes: ["Reavaliar o peso seco (clínica, bioimpedância se disponível).", "Limitar o ganho interdialítico: aconselhamento sobre sal e líquidos.", "Arrefecer o dialisado (≈ 0,5 °C abaixo da temperatura corporal).", "Rever anti-hipertensores antes da sessão; evitar refeições durante a HD.", "Considerar prolongar o tempo ou aumentar a frequência da diálise.", "Avaliar função cardíaca (ecocardiograma) e anemia."], fim: true },
      fimok: { texto: "Episódio isolado resolvido.", acoes: ["Registar e vigiar; rever peso seco e ganho interdialítico."], fim: true },
    },
  },
  {
    id: "dt", titulo: "Dor torácica aguda (suspeita de SCA)", area: "Cardiologia",
    ref: "ESC 2023 Guidelines for the management of acute coronary syndromes; ERC 2025 (peri-paragem).",
    inicio: "ini", nos: {
      ini: { texto: "ABCDE, monitorização e ECG de 12 derivações em < 10 min. O doente está instável (choque, arritmia grave, insuficiência respiratória, paragem iminente)?", opcoes: [{ label: "Sim", vai: "inst" }, { label: "Não", vai: "ecg" }] },
      inst: { alerta: true, texto: "Doente instável.", acoes: ["Chamar a equipa de emergência; algoritmos ERC (peri-paragem / taquiarritmia / bradicardia).", "Se SCA provável: reperfusão emergente (contactar hemodinâmica)."], fim: true },
      ecg: { texto: "O ECG mostra supradesnivelamento de ST ou equivalente (BCRE com clínica sugestiva, enfarte posterior, oclusão de alto risco)?", opcoes: [{ label: "Sim", vai: "stemi" }, { label: "Não", vai: "trop" }] },
      stemi: { alerta: true, texto: "STEMI / oclusão coronária.", acoes: ["Ativar a Via Verde Coronária.", "ICP primária se possível em < 120 min do diagnóstico; senão fibrinólise (< 10 min) se não houver contraindicações.", "Antiagregação e anticoagulação segundo o protocolo local."], fim: true },
      trop: { texto: "Troponina de alta sensibilidade (algoritmo ESC 0h/1h ou 0h/2h):", opcoes: [{ label: "Elevada / delta significativo", vai: "nstemi" }, { label: "Zona de observação", vai: "obs" }, { label: "Regra de exclusão (negativa)", vai: "alt" }] },
      nstemi: { texto: "SCA sem supradesnivelamento de ST.", acoes: ["Estratificar o risco: muito alto risco (instabilidade, dor refratária, arritmia, IC) → coronariografia imediata (< 2 h); alto risco → < 24 h.", "Antiagregação e anticoagulação segundo o protocolo."], fim: true },
      obs: { texto: "Zona de observação.", acoes: ["Repetir troponina (ex.: às 3 h), ECG seriados e ecocardiograma.", "Reavaliar a probabilidade clínica e outras causas."], seguinte: "alt" },
      alt: { texto: "Excluir causas graves não coronárias.", acoes: ["Dissecção aórtica (dor dilacerante, assimetria de pulsos/PA) → angio-TC.", "TEP (Wells/PERC, D-dímeros) → angio-TC.", "Pneumotórax, tamponamento (ecografia), rotura esofágica.", "Depois: causas benignas (musculoesquelética, refluxo, ansiedade)."], fim: true },
    },
  },
];

export const arvoreById = (id: string) => ARVORES.find((a) => a.id === id);

/** Percurso legível (para copiar ou enviar para o chat). */
export function percursoTexto(a: Arvore, caminho: { no: string; escolha?: string }[]): string {
  const l = [`Árvore de decisão: ${a.titulo}`];
  for (const p of caminho) { const n = a.nos[p.no]; l.push(`- ${n.texto}${p.escolha ? ` → ${p.escolha}` : ""}`); if (n.acoes) n.acoes.forEach((x) => l.push(`   • ${x}`)); }
  l.push(`(Ref.: ${a.ref}. Resumo de consulta; seguir o protocolo local.)`);
  return l.join("\n");
}
