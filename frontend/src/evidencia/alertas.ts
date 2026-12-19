// Alertas de literatura: pesquisas guardadas; ao verificar, mostra só o que é novo desde a última vez.
// Só corre quando o utilizador abre a secção ou carrega em «Verificar» (sem pedidos em segundo plano).
import { SourceItem } from "../sources/types";
import { gravar, ler, uid } from "./armazem";

export interface Alerta { id: string; consulta: string; criado: number; ultima: number | null; vistos: string[]; novos: SourceItem[] }
const K = "scc.alertas.v1";
export const listarAlertas = (): Alerta[] => ler<Alerta[]>(K, []);
const gravarL = (l: Alerta[]) => gravar(K, l);
export const criarAlerta = (consulta: string) => { const a: Alerta = { id: uid(), consulta: consulta.trim(), criado: Date.now(), ultima: null, vistos: [], novos: [] }; gravarL([a, ...listarAlertas()]); return a; };
export const apagarAlerta = (id: string) => gravarL(listarAlertas().filter((a) => a.id !== id));
export const idItem = (i: Pick<SourceItem, "doi" | "pmid" | "title">) => (i.doi ? "d:" + i.doi.toLowerCase() : i.pmid ? "p:" + i.pmid : "t:" + i.title.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 80));
/** Regista o resultado de uma verificação. Na primeira verificação, tudo conta como «já visto» (linha de base). */
export function registarVerificacao(id: string, itens: SourceItem[], agora = Date.now()): Alerta | undefined {
  const l = listarAlertas(); const a = l.find((x) => x.id === id); if (!a) return;
  const vistos = new Set(a.vistos);
  const novos = a.ultima === null ? [] : itens.filter((i) => !vistos.has(idItem(i)));
  itens.forEach((i) => vistos.add(idItem(i)));
  const ant = new Set(a.novos.map(idItem));
  a.novos = [...novos.filter((i) => !ant.has(idItem(i))), ...a.novos].slice(0, 50);
  a.vistos = [...vistos].slice(-2000); a.ultima = agora; gravarL(l); return a;
}
export const marcarLidos = (id: string) => gravarL(listarAlertas().map((a) => (a.id === id ? { ...a, novos: [] } : a)));
export const totalNovos = () => listarAlertas().reduce((s, a) => s + a.novos.length, 0);
export const precisaVerificar = (a: Alerta, agora = Date.now()) => a.ultima === null || agora - a.ultima > 24 * 3600_000;
