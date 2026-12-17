import { getText } from "./http";
import { Connector, SourceItem } from "./types";

export function parseTrials(json: any): SourceItem[] {
  return (json?.studies ?? []).map((s: any) => {
    const p = s.protocolSection ?? {}; const id = p.identificationModule ?? {};
    const nct = id.nctId ?? null;
    const start = p.statusModule?.startDateStruct?.date ?? "";
    return { source: "clinicaltrials", sources: ["clinicaltrials"], title: id.officialTitle ?? id.briefTitle ?? "", authors: [],
      year: Number(String(start).match(/\d{4}/)?.[0]) || null, venue: `ClinicalTrials.gov · ${p.statusModule?.overallStatus ?? ""}`.trim(),
      doi: null, pmid: null, nct, url: `https://clinicaltrials.gov/study/${nct}`,
      abstract: p.descriptionModule?.briefSummary ?? "", evidence: "ensaio registado" } as SourceItem;
  }).filter((i: SourceItem) => i.nct);
}

export const clinicaltrials: Connector = {
  id: "clinicaltrials", label: "ClinicalTrials.gov",
  async search(q, f) {
    const j = JSON.parse(await getText(`https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(q)}&pageSize=${f.limit ?? 5}&format=json`, { host: "ct", minMs: 300 }));
    return parseTrials(j);
  },
};
