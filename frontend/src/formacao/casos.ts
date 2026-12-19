// Casos clínicos interativos: a IA gera um caso fictício por etapas; também há casos prontos (sem IA).
export interface Passo { info: string; pergunta: string; opcoes: string[]; correta: number; explicacao: string }
export interface CasoInt { titulo: string; area: string; apresentacao: string; passos: Passo[]; conclusao: string; pontosChave: string[]; ia?: boolean }

export function validarCaso(o: any): CasoInt | null {
  if (!o || typeof o !== "object" || typeof o.titulo !== "string" || typeof o.apresentacao !== "string" || !Array.isArray(o.passos)) return null;
  const passos: Passo[] = o.passos.filter((p: any) => p && typeof p.pergunta === "string" && Array.isArray(p.opcoes) && p.opcoes.length >= 2 && p.opcoes.length <= 5 && p.opcoes.every((x: any) => typeof x === "string") && Number.isInteger(p.correta) && p.correta >= 0 && p.correta < p.opcoes.length)
    .map((p: any) => ({ info: typeof p.info === "string" ? p.info : "", pergunta: p.pergunta, opcoes: p.opcoes, correta: p.correta, explicacao: typeof p.explicacao === "string" ? p.explicacao : "" }));
  if (passos.length < 2) return null;
  return { titulo: o.titulo.slice(0, 120), area: typeof o.area === "string" ? o.area : "", apresentacao: o.apresentacao, passos: passos.slice(0, 8), conclusao: typeof o.conclusao === "string" ? o.conclusao : "", pontosChave: Array.isArray(o.pontosChave) ? o.pontosChave.filter((x: any) => typeof x === "string").slice(0, 8) : [], ia: true };
}
export const PROMPT_CASO = (tema: string, nivel: string) => `Cria um caso clínico FICTÍCIO e interativo para formação de profissionais de saúde (enfermagem/medicina) em português europeu.
Tema: ${tema}. Nível: ${nivel}. Usa recomendações atuais (ERC, ESC, KDIGO, DGS quando aplicável) e não inventes doses fora do habitual.
O caso evolui em 4 a 6 etapas; cada etapa revela nova informação e faz UMA pergunta de escolha múltipla (4 opções, uma correta) sobre a decisão seguinte.
Devolve APENAS JSON: {"titulo":"…","area":"…","apresentacao":"…","passos":[{"info":"nova informação desta etapa","pergunta":"…","opcoes":["…","…","…","…"],"correta":0,"explicacao":"porque é a correta e porque as outras não"}],"conclusao":"desfecho","pontosChave":["…"]}
Sem nomes reais nem dados identificativos.`;
export const pontuar = (respostas: number[], c: CasoInt) => Math.round((respostas.filter((r, i) => r === c.passos[i]?.correta).length / c.passos.length) * 100);

export const CASOS_PRONTOS: CasoInt[] = [
  {
    titulo: "Dispneia num doente em hemodiálise", area: "Diálise / Nefrologia",
    apresentacao: "Homem de 67 anos, DRC 5 em hemodiálise (seg-qua-sex), chega na segunda-feira de manhã ao SU com dispneia e fraqueza. Faltou à sessão de sexta. PA 168/92, FC 54, SpO₂ 90% em ar ambiente, crepitações bibasais.",
    passos: [
      { info: "ECG: ondas T apiculadas e QRS 130 ms. Gasimetria venosa: K⁺ 7,1 mmol/L, pH 7,26.", pergunta: "Qual a primeira intervenção?", opcoes: ["Gluconato de cálcio 10% EV", "Furosemida 80 mg EV", "Resina permutadora oral", "Bicarbonato isolado"], correta: 0, explicacao: "Com alterações no ECG, o cálcio EV estabiliza a membrana miocárdica em minutos. Não baixa o K⁺, por isso segue-se logo o tratamento que o desloca para dentro das células. A furosemida pouco faz num doente anúrico." },
      { info: "Após o cálcio, o QRS estreita para 110 ms.", pergunta: "Qual o passo seguinte para baixar o K⁺ rapidamente?", opcoes: ["Insulina rápida 10 U + 25 g de glicose EV", "Repetir apenas o cálcio", "Aguardar a diálise sem mais medidas", "Soro fisiológico 2 L"], correta: 0, explicacao: "A insulina com glicose desloca o K⁺ para dentro das células em 15–30 min (pode juntar-se salbutamol). Fluidos em volume agravariam o edema pulmonar." },
      { info: "Glicemia 30 min depois: 62 mg/dL. K⁺ 6,2 mmol/L.", pergunta: "O que fazer agora?", opcoes: ["Tratar a hipoglicemia e manter vigilância de glicemia", "Nova dose de insulina", "Ignorar: é esperado", "Suspender a monitorização"], correta: 0, explicacao: "A hipoglicemia é o efeito adverso mais comum. Vigiar a glicemia até 6 h e dar glicose se baixar." },
      { info: "Nefrologia de serviço contactada; a máquina fica disponível em 1 h.", pergunta: "Tratamento definitivo?", opcoes: ["Hemodiálise urgente com remoção de K⁺ e ultrafiltração", "Alta com dieta pobre em potássio", "Apenas ligante de K⁺ e reavaliar amanhã", "Diurético em alta dose"], correta: 0, explicacao: "No doente em programa de diálise, a hemodiálise trata a hipercaliémia e a sobrecarga de volume. Os ligantes são adjuvantes." },
    ],
    conclusao: "O doente faz hemodiálise com dialisado de K⁺ 2 mmol/L e ultrafiltração de 3 L. Tem alta para a sessão seguinte, com reforço da adesão.",
    pontosChave: ["Hipercaliémia com ECG alterado: cálcio primeiro", "Insulina + glicose desloca o K⁺; vigiar hipoglicemia", "Em diálise: a diálise é o tratamento definitivo", "Prevenção: adesão às sessões e revisão da dieta e dos fármacos"],
  },
  {
    titulo: "Dor torácica na enfermaria", area: "Cardiologia",
    apresentacao: "Mulher de 74 anos, internada por pneumonia, diabética, refere opressão torácica há 20 min com sudorese. PA 102/64, FC 98, SpO₂ 95%.",
    passos: [
      { info: "Está consciente e orientada.", pergunta: "Primeira prioridade?", opcoes: ["ECG de 12 derivações em < 10 min", "Analgesia e reavaliar daqui a 1 h", "Raio-X de tórax", "Troponina e esperar o resultado"], correta: 0, explicacao: "Na suspeita de SCA, o ECG em menos de 10 min decide entre a via STEMI e as restantes." },
      { info: "ECG: supradesnivelamento de ST de 3 mm em II, III e aVF, com infradesnivelamento em I e aVL.", pergunta: "Qual a atitude?", opcoes: ["Ativar a Via Verde Coronária para ICP primária", "Esperar pela troponina", "Repetir o ECG daqui a 6 h", "Prova de esforço"], correta: 0, explicacao: "STEMI inferior: reperfusão urgente. ICP primária se for possível em < 120 min do diagnóstico." },
      { info: "PA desce para 84/50 após nitroglicerina sublingual. ECG em V4R com supra de ST.", pergunta: "Interpretação e conduta?", opcoes: ["Enfarte do VD: evitar nitratos e dar fluidos com cautela", "Dar mais nitratos", "Furosemida EV", "Morfina em dose alta"], correta: 0, explicacao: "O enfarte do VD depende da pré-carga: os nitratos e os diuréticos causam hipotensão. Dar pequenos bólus de fluidos e vigiar." },
    ],
    conclusao: "É feita ICP da coronária direita com stent, com recuperação hemodinâmica.",
    pontosChave: ["ECG em < 10 min", "STEMI inferior: pedir V4R", "Enfarte do VD: evitar nitratos e diuréticos", "Tempo é miocárdio"],
  },
];
