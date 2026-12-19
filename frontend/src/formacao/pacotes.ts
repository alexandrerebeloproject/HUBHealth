// Pacotes de formação: ficheiro JSON com flashcards, perguntas de quiz próprias e casos interativos,
// para partilhar entre formadores/formandos. Validado ao importar (nada é executado).
import { z } from "zod";
import { gravar, ler } from "../evidencia/armazem";
import { CasoInt, validarCaso } from "./casos";
import { adicionarCartoes, listarCartoes } from "./flashcards";
import { guardarPropria, proprias } from "../quiz/registo";

const KC = "scc.casos.guardados.v1";
export const casosGuardados = (): CasoInt[] => ler<CasoInt[]>(KC, []);
export const guardarCaso = (c: CasoInt) => { const l = casosGuardados().filter((x) => x.titulo !== c.titulo); gravar(KC, [c, ...l].slice(0, 100)); };
export const apagarCaso = (titulo: string) => gravar(KC, casosGuardados().filter((x) => x.titulo !== titulo));

const Cartao = z.object({ frente: z.string().min(1).max(600), verso: z.string().min(1).max(2000), baralho: z.string().max(80) });
const Pergunta = z.object({ q: z.string().min(3).max(600), ok: z.string().min(1).max(300), erradas: z.tuple([z.string().max(300), z.string().max(300), z.string().max(300)]), e: z.string().max(1200) });
export const Pacote = z.object({
  formato: z.literal("hubhealth-pacote"), versao: z.literal(1), titulo: z.string().max(120), autor: z.string().max(120).optional(), criado: z.string(),
  cartoes: z.array(Cartao).max(5000).default([]), perguntas: z.array(Pergunta).max(1000).default([]), casos: z.array(z.unknown()).max(200).default([]),
});
export type PacoteT = z.infer<typeof Pacote>;

export function criarPacote(titulo: string, autor: string, o: { baralhos: string[]; perguntas: boolean; casos: string[] }): PacoteT {
  return {
    formato: "hubhealth-pacote", versao: 1, titulo, autor: autor || undefined, criado: new Date().toISOString(),
    cartoes: listarCartoes().filter((c) => o.baralhos.includes(c.baralho)).map((c) => ({ frente: c.frente, verso: c.verso, baralho: c.baralho })),
    perguntas: o.perguntas ? proprias().map((q) => ({ q: q.q, ok: q.ok, erradas: q.erradas, e: q.e })) : [],
    casos: casosGuardados().filter((c) => o.casos.includes(c.titulo)),
  };
}
export function lerPacote(texto: string): { ok: true; p: PacoteT; casos: CasoInt[] } | { ok: false; erro: string } {
  let o: unknown; try { o = JSON.parse(texto); } catch { return { ok: false, erro: "O ficheiro não é JSON válido." }; }
  const r = Pacote.safeParse(o); if (!r.success) return { ok: false, erro: "Não é um pacote HUBHealth válido (formato ou campos em falta)." };
  return { ok: true, p: r.data, casos: r.data.casos.map(validarCaso).filter((c): c is CasoInt => !!c).map((c) => ({ ...c, ia: false })) };
}
export function importarPacote(p: PacoteT, casos: CasoInt[]): { cartoes: number; perguntas: number; casos: number } {
  const cartoes = adicionarCartoes(p.cartoes.map((c) => ({ ...c, baralho: c.baralho || p.titulo, origem: "manual" as const })));
  const existentes = new Set(proprias().map((q) => q.q.trim().toLowerCase())); let perguntas = 0;
  for (const q of p.perguntas) if (!existentes.has(q.q.trim().toLowerCase())) { guardarPropria(q); perguntas++; }
  casos.forEach(guardarCaso);
  return { cartoes, perguntas, casos: casos.length };
}
