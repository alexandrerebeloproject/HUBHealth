import { getText } from "./http";
import { Connector, EvidenceKind, SourceItem } from "./types";

function kind(types: string[] | null, title: string): EvidenceKind {
  const t = (types ?? []).join("|") + " " + title;
  if (/meta-?analysis/i.test(t)) return "meta-análise";
  if (/systematic review/i.test(t)) return "revisão sistemática";
  if (/randomi[sz]ed/i.test(t)) return "RCT";
  if (/guideline/i.test(t)) return "guideline";
  if (/case report/i.test(t)) return "caso clínico";
  return "não classificado";
}

export function parseS2(json: any): SourceItem[] {
  return (json?.data ?? []).map((p: any) => ({
    source: "semanticscholar", sources: ["semanticscholar"], title: p.title ?? "", authors: (p.authors ?? []).slice(0, 6).map((a: any) => a.name),
    year: p.year ?? null, venue: p.venue || null, doi: p.externalIds?.DOI ?? null, pmid: p.externalIds?.PubMed ?? null, nct: null,
    url: p.url ?? (p.externalIds?.DOI ? `https://doi.org/${p.externalIds.DOI}` : ""), abstract: p.abstract ?? "",
    evidence: kind(p.publicationTypes, p.title ?? ""), citations: p.citationCount,
  }) as SourceItem).filter((i: SourceItem) => i.title);
}

export const semanticscholar: Connector = {
  id: "semanticscholar", label: "Semantic Scholar",
  async search(q, f, keys) {
    const fields = "title,year,authors,externalIds,venue,publicationTypes,abstract,url,citationCount";
    const j = JSON.parse(await getText(`https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(q)}&limit=${f.limit ?? 8}&fields=${fields}`,
      { host: "s2", minMs: keys.s2 ? 1000 : 3000, headers: keys.s2 ? { "x-api-key": keys.s2 } : undefined }));
    return parseS2(j);
  },
};
