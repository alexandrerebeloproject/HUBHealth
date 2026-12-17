export type SourceId = "pubmed" | "pmc" | "clinicaltrials" | "semanticscholar" | "openalex" | "youtube";

export type EvidenceKind = "guideline" | "meta-análise" | "revisão sistemática" | "RCT" | "coorte/observacional" | "caso clínico" | "ensaio registado" | "vídeo educacional" | "não classificado";

/** Hierarquia: menor = mais forte. */
export const EVIDENCE_RANK: Record<EvidenceKind, number> = {
  guideline: 1, "meta-análise": 2, "revisão sistemática": 3, RCT: 4, "coorte/observacional": 5,
  "ensaio registado": 6, "caso clínico": 7, "não classificado": 8, "vídeo educacional": 9,
};

export interface SourceItem {
  source: SourceId; sources: SourceId[];
  title: string; authors: string[]; year: number | null; venue: string | null;
  doi: string | null; pmid: string | null; nct: string | null; url: string;
  abstract: string; evidence: EvidenceKind; citations?: number;
}

export interface SearchFilters { cochrane?: boolean; systematic?: boolean; meta?: boolean; rct?: boolean; guideline?: boolean; limit?: number }
export interface Keys { ncbi?: string; s2?: string; youtube?: string }
export interface Connector { id: SourceId; label: string; search(query: string, f: SearchFilters, keys: Keys): Promise<SourceItem[]> }
