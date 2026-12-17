import { BlocoB, BlocoBT, FINAL_PHRASE, HIDDEN_HEADING, missingKeys, parseJsonLoose, SECTIONS } from "./schema";
import { sanitizeNarrative, verifyBlocoB, Verification } from "./verify";
import type { Block } from "./retrieve";
import type { SourceRef } from "../lib/store";

export type LLMFn = (system: string, user: string, opts?: { json?: boolean; onToken?: (t: string) => void }) => Promise<string>;

export interface Deps {
  llm: LLMFn;
  retrieve: (query: string) => Promise<{ sources: SourceRef[]; blocks: Block[] }>;
  onStep?: (msg: string) => void;
  onToken?: (t: string) => void;
}

export interface CaseResult {
  facts: { factos: string[]; dados_em_falta: string[] };
  sources: SourceRef[];
  blocoB: BlocoBT;
  narrative: string;
  verification: Verification & { reexecucoes: string[]; fraseFinalAdicionada: boolean };
}

const ROLES = "Enfermeiro Especialista em Pessoa em Situação Crítica, Cardiologista, Intensivista, Radiologista, Patologista Clínico, Especialista em Evidence-Based Practice, Investigador e Especialista em Segurança do Doente";

const SKELETON = `{
 "debate": [{"papel": "...", "intervencao": "... (inclui discordâncias entre especialistas)"}],
 "red_flags": ["sinais de instabilidade, se existirem"],
${SECTIONS.map((s) => ` "${s.key}": [Item],`).join("\n")}
 "consultoria": {"hipotese_principal": Item, "alternativas": [Item], "apoia_contradiz": [{"hipotese": "", "apoia": [""], "contradiz": [""]}], "exames_em_falta": [""], "vieses": ["ancoragem, fecho prematuro, ..."]},
 "enfermagem": {"diagnosticos": [""], "prioridades": [""], "riscos": [""], "complicacoes": [""], "intervencoes_independentes": [""], "intervencoes_interdependentes": [""], "monitorizacao": [""], "indicadores": [""], "educacao": [""], "seguranca": [""], "continuidade": [""], "melhoria": [""]},
 "evidencia_para_este_doente": [Item],
 "perguntas_socraticas": ["Porquê esse diagnóstico? Há hipótese melhor? Que guideline? Que artigo contradiz? Que indicador monitorizar primeiro?"],
 "oportunidades_investigacao": [""],
 "passaria_despercebido": [Item]
}
Item = {"texto": "...", "tipo": "FACTO" | "INFERÊNCIA" | "HIPÓTESE", "evidencia": "nível (ex.: GRADE moderado; Classe I/Nível A ESC; guideline; RCT; opinião de especialista) ou 'sem suporte nas fontes (conhecimento geral)'", "fontes": [números das fontes [Fn] que suportam]}`;

export const factsPrompt = `Extrai os factos do caso clínico. Responde SÓ com JSON: {"factos": ["facto objetivo e atómico", ...], "dados_em_falta": ["dado que seria importante e não foi fornecido", ...]}. Não interpretes nem inventes.`;

export const synthPrompt = (profile: string) => `${profile}

Raciocinas como equipa multidisciplinar (${ROLES}). Primeiro simula o debate entre eles (campo "debate", com discordâncias reais), depois sintetiza.
Responde SÓ com um objeto JSON com esta estrutura (todas as chaves obrigatórias; nenhuma lista vazia nas 15 secções):
${SKELETON}
Regras: cada conclusão importante tem "fontes" com números [Fn] que existem na lista de fontes; se não houver fonte, usa "fontes": [] e declara "sem suporte nas fontes (conhecimento geral)". FACTO só se estiver no caso ou suportado por fonte; senão INFERÊNCIA ou HIPÓTESE. Não inventes doses, scores nem valores. "passaria_despercebido": ligações escondidas, padrões repetidos, análise "insignificante" que muda tudo, exame que contradiz os restantes, diagnóstico raro suportado pelas fontes, guideline recente que muda a abordagem. "evidencia_para_este_doente": o que a evidência significa para ESTE doente, não revisão genérica.`;

export const narrativePrompt = `Escreves a narrativa de uma reunião clínica multidisciplinar em português europeu, em PROSA (sem tópicos nem listas), a partir do JSON recebido: conta a história do caso e faz intervir cada especialista do campo "debate", integrando interpretação clínica, correlação laboratorial/imagiológica, ECG/ecocardiograma quando existirem, fisiopatologia, guidelines e artigos. Cada conclusão leva o marcador [Fn] das suas fontes (só os números presentes no JSON). Distingue na escrita o que é facto, inferência e hipótese. Inclui um parágrafo final com o título "${HIDDEN_HEADING}". Termina EXATAMENTE com a frase: ${FINAL_PHRASE}`;

async function jsonCall(llm: LLMFn, system: string, user: string): Promise<unknown | null> {
  for (let i = 0; i < 2; i++) {
    const out = await llm(system + (i ? "\nResponde apenas com JSON válido." : ""), user, { json: true });
    const j = parseJsonLoose(out); if (j) return j;
  }
  return null;
}

export const sourcesBlock = (blocks: Block[]) => blocks.length
  ? "FONTES RECUPERADAS (únicas citáveis):\n" + blocks.map((s) => `[F${s.n}] ${s.title}${s.year ? ` (${s.year})` : ""}${s.page ? `, p.${s.page}` : ""} — ${s.type}\n"""${s.text.slice(0, 1800)}"""`).join("\n\n")
  : "Não foram recuperadas fontes: todas as conclusões são 'sem suporte nas fontes (conhecimento geral)'.";

export async function runCase(caseText: string, profilePrompt: string, d: Deps, factsOverride?: CaseResult["facts"]): Promise<CaseResult> {
  const reexec: string[] = [];
  let facts: CaseResult["facts"];
  if (factsOverride) { d.onStep?.("1/5 A usar os factos corrigidos pelo utilizador…"); facts = factsOverride; }
  else {
    d.onStep?.("1/5 A extrair factos do caso…");
    const fj: any = (await jsonCall(d.llm, factsPrompt, caseText)) ?? {};
    facts = { factos: Array.isArray(fj.factos) ? fj.factos.map(String) : [], dados_em_falta: Array.isArray(fj.dados_em_falta) ? fj.dados_em_falta.map(String) : [] };
  }

  d.onStep?.("2/5 A procurar fontes (biblioteca local e externas)…");
  const { sources, blocks } = await d.retrieve(`${caseText}\n${facts.factos.slice(0, 8).join("; ")}`);

  d.onStep?.("3/5 Debate multidisciplinar e síntese (15 secções)…");
  const synthUser = `CASO:\n${caseText}\n\nFACTOS EXTRAÍDOS:\n${facts.factos.map((f) => "- " + f).join("\n")}\n\nDADOS EM FALTA:\n${facts.dados_em_falta.map((f) => "- " + f).join("\n")}\n\n${sourcesBlock(blocks)}`;
  const system = synthPrompt(profilePrompt);
  let raw: any = (await jsonCall(d.llm, system, synthUser)) ?? {};
  let b = BlocoB.parse(raw) as BlocoBT;

  // Reexecuta só o que falta (uma vez)
  const miss = missingKeys(b);
  if (miss.length) {
    reexec.push(...miss);
    d.onStep?.(`3/5 A completar secções em falta (${miss.length})…`);
    const fix: any = (await jsonCall(d.llm, system, `${synthUser}\n\nJÁ PRODUZIDO (não repetir):\n${JSON.stringify(raw).slice(0, 6000)}\n\nFALTAM ESTAS CHAVES — devolve JSON só com elas: ${miss.join(", ")}`)) ?? {};
    raw = { ...raw, ...fix }; b = BlocoB.parse(raw) as BlocoBT;
  }

  d.onStep?.("4/5 A redigir a narrativa da reunião clínica…");
  const nUser = JSON.stringify(b);
  const gen = async () => d.llm(narrativePrompt, nUser, { onToken: d.onToken });
  let narrative = (await gen()).trim();
  if (!narrative.toLowerCase().includes(HIDDEN_HEADING.toLowerCase())) {
    reexec.push("narrativa:passaria_despercebido"); d.onStep?.("4/5 A refazer a narrativa (faltava a secção final)…");
    narrative = (await gen()).trim();
  }
  if (!narrative.toLowerCase().includes(HIDDEN_HEADING.toLowerCase()))
    narrative += `\n\n${HIDDEN_HEADING}\n${b.passaria_despercebido.map((i) => i.texto).filter(Boolean).join(" ")}`;
  let fraseAdicionada = false;
  if (!narrative.endsWith(FINAL_PHRASE)) { narrative = narrative.replace(/\s+$/, "") + "\n\n" + FINAL_PHRASE; fraseAdicionada = true; }

  d.onStep?.("5/5 A verificar citações e etiquetas…");
  const v = verifyBlocoB(b, sources.length);
  const san = sanitizeNarrative(narrative, sources.length);
  return { facts, sources, blocoB: b, narrative: san.text, verification: { ...v, citacoesNarrativaInvalidas: san.invalid, reexecucoes: reexec, fraseFinalAdicionada: fraseAdicionada } };
}
