import { getText } from "./http";
import { Connector, SourceItem } from "./types";

const E = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

export function parsePmcSummary(json: any): SourceItem[] {
  const r = json?.result ?? {};
  return (r.uids ?? []).map((uid: string) => {
    const x = r[uid]; const pmcid = (x.articleids ?? []).find((a: any) => a.idtype === "pmcid")?.value ?? `PMC${uid}`;
    const doi = (x.articleids ?? []).find((a: any) => a.idtype === "doi")?.value ?? null;
    const pmid = (x.articleids ?? []).find((a: any) => a.idtype === "pmid")?.value ?? null;
    return { source: "pmc", sources: ["pmc"], title: String(x.title ?? "").trim(), authors: (x.authors ?? []).slice(0, 6).map((a: any) => a.name),
      year: x.pubdate ? Number(String(x.pubdate).match(/\d{4}/)?.[0]) || null : null, venue: x.fulljournalname ?? null, doi, pmid, nct: null,
      url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`, abstract: "", evidence: "não classificado" } as SourceItem;
  }).filter((i: SourceItem) => i.title);
}

export const pmc: Connector = {
  id: "pmc", label: "PubMed Central (acesso aberto)",
  async search(q, f, keys) {
    const k = keys.ncbi ? `&api_key=${encodeURIComponent(keys.ncbi)}` : ""; const opt = { host: "ncbi", minMs: keys.ncbi ? 120 : 400 };
    const s = JSON.parse(await getText(`${E}/esearch.fcgi?db=pmc&retmode=json&retmax=${f.limit ?? 5}&term=${encodeURIComponent(`(${q}) AND open access[filter]`)}${k}`, opt));
    const ids: string[] = s.esearchresult?.idlist ?? [];
    if (!ids.length) return [];
    return parsePmcSummary(JSON.parse(await getText(`${E}/esummary.fcgi?db=pmc&retmode=json&id=${ids.join(",")}${k}`, opt)));
  },
};
