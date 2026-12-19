// Quizzes criados pelo organizador: ficam guardados neste browser com o histórico de alterações e resultados.
import { BANCO, type Questao } from "./banco";
import { Config, ID_PROPRIAS } from "./gerar";
import { proprias, Registo, resultados } from "./registo";

export interface EventoQuiz { t: number; tipo: "criado" | "enviado" | "editada" | "removida" | "resultados" | "apagados" | "importado"; texto: string }
export interface QuizGuardado { id: string; criado: number; atualizado: number; cfg: Config; antigas?: Questao[]; historico: EventoQuiz[] }

const K = "scc.quiz.lista.v1";
const ev = () => window.dispatchEvent(new Event("scc-quiz"));
export const chaveQuiz = (titulo: string, seed: number) => `${titulo}|${seed}`;
export const listarQuizzes = (): QuizGuardado[] => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch { return []; } };
const gravar = (l: QuizGuardado[]) => { localStorage.setItem(K, JSON.stringify(l)); ev(); };
export const obterQuiz = (id: string) => listarQuizzes().find((q) => q.id === id);

/** Guarda (ou atualiza) o quiz quando é enviado/copiado/descarregado. Não duplica. */
export function guardarQuiz(cfg: Config, acao = "Ligação criada"): QuizGuardado {
  const l = listarQuizzes(); const id = chaveQuiz(cfg.titulo, cfg.seed); const agora = Date.now();
  const i = l.findIndex((q) => q.id === id);
  if (i < 0) { const q: QuizGuardado = { id, criado: agora, atualizado: agora, cfg, historico: [{ t: agora, tipo: "criado", texto: `Quiz criado com ${cfg.ids.length} questões` }, { t: agora, tipo: "enviado", texto: acao }] }; gravar([q, ...l]); return q; }
  const q = l[i]; const ultimo = q.historico[q.historico.length - 1];
  // A configuração guardada (com edições) prevalece; só regista o envio (sem repetir o mesmo evento seguido).
  if (!(ultimo?.tipo === "enviado" && ultimo.texto === acao && agora - ultimo.t < 60_000)) q.historico.push({ t: agora, tipo: "enviado", texto: acao });
  q.atualizado = agora; gravar(l); return q;
}

function mudar(id: string, f: (q: QuizGuardado) => void) { const l = listarQuizzes(); const q = l.find((x) => x.id === id); if (!q) return; f(q); q.atualizado = Date.now(); gravar(l); }
export const registarEvento = (id: string, tipo: EventoQuiz["tipo"], texto: string) => mudar(id, (q) => q.historico.push({ t: Date.now(), tipo, texto }));

/** Todas as perguntas que este quiz conhece (banco, próprias, as suas e versões antigas editadas). */
export function bancoDoQuiz(q: QuizGuardado): Questao[] { return [...(q.cfg.extra ?? []), ...(q.antigas ?? []), ...proprias(), ...BANCO]; }
export const perguntasDoQuiz = (q: QuizGuardado): Questao[] => { const b = bancoDoQuiz(q); return q.cfg.ids.map((id) => b.find((x) => x.id === id)).filter(Boolean) as Questao[]; };

function novoId(): number {
  const usados = [...proprias().map((x) => x.id), ...listarQuizzes().flatMap((q) => [...(q.cfg.extra ?? []), ...(q.antigas ?? [])].map((x) => x.id))];
  return Math.max(ID_PROPRIAS + 50000, ...usados) + 1;
}
const curto = (s: string) => (s.length > 70 ? s.slice(0, 70) + "…" : s);

/** Edita uma pergunta deste quiz: passa a ser uma pergunta do quiz (segue na ligação); a versão anterior fica no histórico. */
export function editarPergunta(id: string, antigaId: number, nova: { q: string; ok: string; erradas: [string, string, string]; e: string }) {
  mudar(id, (q) => {
    const antiga = bancoDoQuiz(q).find((x) => x.id === antigaId); if (!antiga) return;
    const n: Questao = { id: novoId(), cat: antiga.cat === "OUT" ? "OUT" : antiga.cat, ...nova };
    q.cfg = { ...q.cfg, ids: q.cfg.ids.map((x) => (x === antigaId ? n.id : x)), extra: [...(q.cfg.extra ?? []).filter((x) => x.id !== antigaId), n] };
    if (!(q.antigas ?? []).some((x) => x.id === antiga.id) && !BANCO.some((x) => x.id === antiga.id)) q.antigas = [...(q.antigas ?? []), antiga];
    const mud = [antiga.q !== n.q && "enunciado", antiga.ok !== n.ok && "resposta certa", antiga.erradas.join("|") !== n.erradas.join("|") && "opções erradas", antiga.e !== n.e && "explicação"].filter(Boolean).join(", ");
    q.historico.push({ t: Date.now(), tipo: "editada", texto: `Pergunta editada (${mud || "sem alterações"}): «${curto(antiga.q)}»` });
  });
}
export function removerPergunta(id: string, pid: number) {
  mudar(id, (q) => {
    const p = bancoDoQuiz(q).find((x) => x.id === pid); if (q.cfg.ids.length <= 1) return;
    if (p && !BANCO.some((x) => x.id === p.id) && !(q.antigas ?? []).some((x) => x.id === p.id)) q.antigas = [...(q.antigas ?? []), p];
    q.cfg = { ...q.cfg, ids: q.cfg.ids.filter((x) => x !== pid), extra: (q.cfg.extra ?? []).filter((x) => x.id !== pid) };
    q.historico.push({ t: Date.now(), tipo: "removida", texto: `Pergunta removida: «${curto(p?.q ?? String(pid))}»` });
  });
}
export const apagarQuiz = (id: string) => gravar(listarQuizzes().filter((q) => q.id !== id));
export const resultadosDoQuiz = (q: QuizGuardado, l: Registo[] = resultados()) => l.filter((r) => chaveQuiz(r.t, r.s) === q.id);

/** Resultados de quizzes que não estão no arquivo (ex.: criados noutro computador) ganham um cartão próprio. */
export function adotarOrfaos(): number {
  const l = listarQuizzes(); const ids = new Set(l.map((q) => q.id)); const novos: QuizGuardado[] = [];
  for (const r of resultados()) {
    const id = chaveQuiz(r.t, r.s); if (ids.has(id)) continue; ids.add(id);
    novos.push({ id, criado: r.recebido, atualizado: r.recebido, cfg: { titulo: r.t, ids: r.q, seed: r.s, mostrar: true }, historico: [{ t: r.recebido, tipo: "importado", texto: "Cartão criado a partir dos resultados recebidos (quiz criado noutro lado)" }] });
  }
  if (novos.length) gravar([...l, ...novos]);
  return novos.length;
}
