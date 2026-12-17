import { clinicaltrials } from "./clinicaltrials";
import { mergeItems } from "./merge";
import { openalex } from "./openalex";
import { pmc } from "./pmc";
import { pubmed } from "./pubmed";
import { semanticscholar } from "./semanticscholar";
import { Connector, Keys, SearchFilters, SourceId, SourceItem } from "./types";
import { youtube } from "./youtube";

export const CONNECTORS: Connector[] = [pubmed, pmc, clinicaltrials, semanticscholar, openalex, youtube];
export const DEFAULT_SOURCES: Record<SourceId, boolean> = { pubmed: true, pmc: false, clinicaltrials: false, semanticscholar: true, openalex: true, youtube: false };

export interface SourceStatus { id: SourceId; label: string; ok: boolean; count: number; error?: string }

/** Consulta as fontes ativas em paralelo; a falha de uma não bloqueia as outras. */
/** pubmed: query com operadores/MeSH (PubMed, PMC); general: palavras-chave simples (restantes fontes). */
export type Queries = string | { pubmed: string; general: string };
const PUBMED_LIKE = new Set(["pubmed", "pmc"]);

export async function searchAll(query: Queries, enabled: Record<SourceId, boolean>, keys: Keys, f: SearchFilters = {}): Promise<{ items: SourceItem[]; status: SourceStatus[] }> {
  const active = CONNECTORS.filter((c) => enabled[c.id]);
  const res = await Promise.allSettled(active.map((c) => c.search(typeof query === "string" ? query : PUBMED_LIKE.has(c.id) ? query.pubmed : query.general, f, keys)));
  const status: SourceStatus[] = res.map((r, i) => r.status === "fulfilled"
    ? { id: active[i].id, label: active[i].label, ok: true, count: r.value.length }
    : { id: active[i].id, label: active[i].label, ok: false, count: 0, error: (r.reason as Error)?.message ?? "erro" });
  return { items: mergeItems(res.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))), status };
}
