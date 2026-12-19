// Flashcards com repetição espaçada (algoritmo SM-2). Tudo guardado neste computador.
import { BANCO, Cat } from "../quiz/banco";
import { ERRO } from "../sim/debrief";
import { gravar, ler, uid } from "../evidencia/armazem";

export type Origem = "quiz" | "nota" | "simulação" | "ia" | "manual";
export interface Cartao { id: string; frente: string; verso: string; baralho: string; origem: Origem; ef: number; intervalo: number; reps: number; proxima: number; criado: number; revisoes: number; acertos: number }
const K = "scc.flashcards.v1"; const DIA = 86_400_000;
export const listarCartoes = (): Cartao[] => ler<Cartao[]>(K, []);
const gravarL = (l: Cartao[]) => gravar(K, l);
const chave = (c: Pick<Cartao, "frente">) => c.frente.trim().toLowerCase();

export function adicionarCartoes(novos: { frente: string; verso: string; baralho: string; origem: Origem }[], agora = Date.now()): number {
  const l = listarCartoes(); const vistos = new Set(l.map(chave)); let n = 0;
  for (const c of novos) {
    if (!c.frente.trim() || !c.verso.trim() || vistos.has(chave(c))) continue;
    vistos.add(chave(c)); n++;
    l.push({ ...c, frente: c.frente.trim(), verso: c.verso.trim(), id: uid(), ef: 2.5, intervalo: 0, reps: 0, proxima: agora, criado: agora, revisoes: 0, acertos: 0 });
  }
  gravarL(l); return n;
}
export const apagarCartao = (id: string) => gravarL(listarCartoes().filter((c) => c.id !== id));
export const apagarBaralho = (b: string) => gravarL(listarCartoes().filter((c) => c.baralho !== b));

/** SM-2: q = 0..5 (0–2 errou, 3 difícil, 4 bem, 5 fácil). Devolve o cartão atualizado. */
export function sm2(c: Cartao, q: number, agora = Date.now()): Cartao {
  const r = { ...c, revisoes: c.revisoes + 1, acertos: c.acertos + (q >= 3 ? 1 : 0) };
  if (q < 3) { r.reps = 0; r.intervalo = 0; r.proxima = agora + 10 * 60_000; }
  else {
    r.reps = c.reps + 1;
    r.intervalo = r.reps === 1 ? 1 : r.reps === 2 ? 6 : Math.round(c.intervalo * c.ef);
    r.proxima = agora + r.intervalo * DIA;
  }
  r.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  return r;
}
export function responder(id: string, q: number, agora = Date.now()) { gravarL(listarCartoes().map((c) => (c.id === id ? sm2(c, q, agora) : c))); }
export const devidos = (l: Cartao[], agora = Date.now(), baralho?: string) => l.filter((c) => c.proxima <= agora && (!baralho || c.baralho === baralho)).sort((a, b) => a.proxima - b.proxima);
export const baralhos = (l = listarCartoes()) => [...new Set(l.map((c) => c.baralho))].sort((a, b) => a.localeCompare(b, "pt"));

// ---------- Fontes de cartões ----------
export const doQuiz = (cats: Cat[]) => BANCO.filter((q) => cats.includes(q.cat)).map((q) => ({ frente: q.q, verso: `${q.ok}\n\n${q.e}`, baralho: `Quiz ${q.cat}`, origem: "quiz" as const }));
/** Notas com «pergunta :: resposta» (uma por linha) passam a cartões. */
export function dasNotas(notas: { texto: string; tags: string[] }[]) {
  const out: { frente: string; verso: string; baralho: string; origem: Origem }[] = [];
  for (const n of notas) for (const l of n.texto.split(/\r?\n/)) { const i = l.indexOf("::"); if (i > 0) out.push({ frente: l.slice(0, i).trim(), verso: l.slice(i + 2).trim(), baralho: n.tags[0] ? `Notas #${n.tags[0]}` : "Notas", origem: "nota" }); }
  return out;
}
/** Erros cometidos nas simulações → cartão «o que estava errado e porquê». */
export function dosErros(codigos: string[]) {
  return [...new Set(codigos)].filter((c) => ERRO[c]).map((c) => ({ frente: `Simulação: porque é que isto é um erro? «${ERRO[c].texto}»`, verso: ERRO[c].ref, baralho: "Erros da simulação", origem: "simulação" as const }));
}
export const PROMPT_CARTOES = `Cria flashcards de estudo em português europeu a partir do texto do utilizador (clínica/enfermagem). Cada cartão: uma pergunta curta e objetiva na frente e a resposta essencial no verso (máx. 2 frases), sem inventar nada que não esteja no texto. Devolve APENAS JSON: {"cartoes":[{"frente":"…","verso":"…"}]} com 5 a 12 cartões.`;
export function cartoesDeJson(o: any, baralho: string) {
  const l = Array.isArray(o?.cartoes) ? o.cartoes : [];
  return l.filter((c: any) => typeof c?.frente === "string" && typeof c?.verso === "string").slice(0, 30).map((c: any) => ({ frente: c.frente.slice(0, 400), verso: c.verso.slice(0, 1200), baralho, origem: "ia" as const }));
}
