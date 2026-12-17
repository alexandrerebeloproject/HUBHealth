import { getText } from "./http";
import { Connector, EvidenceKind, SourceItem } from "./types";

export function abstractFromInverted(inv: Record<string, number[]> | null | undefined): string {
  if (!inv) return "";
  const w: string[] = [];
  for (const [word, pos] of Object.entries(inv)) for (const p of pos) w[p] = word;
  return w.filter(Boolean).join(" ");
}

export function parseOpenAlex(json: any): SourceItem[] {
  return (json?.results ?? []).map((w: any) => {
    const title = w.title ?? w.display_name ?? "";
    const ev: EvidenceKind = /meta-?analysis/i.test(title) ? "meta-análise" : /systematic review/i.test(title) ? "revisão sistemática" : /randomi[sz]ed/i.test(title) ? "RCT" : /guideline/i.test(title) ? "guideline" : "não classificado";
    return { source: "openalex", sources: ["openalex"], title, authors: (w.authorships ?? []).slice(0, 6).map((a: any) => a.author?.display_name).filter(Boolean),
      year: w.publication_year ?? null, venue: w.primary_location?.source?.display_name ?? null,
      doi: w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//, "") : null, pmid: w.ids?.pmid ? String(w.ids.pmid).replace(/\D/g, "") : null, nct: null,
      url: w.doi ?? w.id, abstract: abstractFromInverted(w.abstract_inverted_index), evidence: ev, citations: w.cited_by_count } as SourceItem;
  }).filter((i: SourceItem) => i.title);
}

export const openalex: Connector = {
  id: "openalex", label: "OpenAlex",
  async search(q, f) {
    return parseOpenAlex(JSON.parse(await getText(`https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=${f.limit ?? 8}`, { host: "oa", minMs: 200 })));
  },
};
