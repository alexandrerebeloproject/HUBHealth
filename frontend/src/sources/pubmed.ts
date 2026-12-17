import { getText } from "./http";
import { Connector, EvidenceKind, Keys, SearchFilters, SourceItem } from "./types";

const E = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

/** Acrescenta filtros de tipo de estudo à query do PubMed. */
export function buildPubmedTerm(q: string, f: SearchFilters): string {
  const parts: string[] = [];
  if (f.cochrane) parts.push('"Cochrane Database Syst Rev"[Journal]');
  if (f.systematic) parts.push("systematic[sb]");
  if (f.meta) parts.push('"Meta-Analysis"[pt]');
  if (f.rct) parts.push('"Randomized Controlled Trial"[pt]');
  if (f.guideline) parts.push('("Practice Guideline"[pt] OR "Guideline"[pt])');
  return parts.length ? `(${q}) AND (${parts.join(" OR ")})` : q;
}

export function evidenceFromTypes(types: string[], venue: string | null): EvidenceKind {
  const t = types.join("|").toLowerCase();
  if (/practice guideline|guideline|consensus development/.test(t)) return "guideline";
  if (/meta-analysis/.test(t)) return "meta-análise";
  if (/systematic review/.test(t) || /cochrane/i.test(venue ?? "")) return "revisão sistemática";
  if (/randomized controlled trial|clinical trial/.test(t)) return "RCT";
  if (/case reports/.test(t)) return "caso clínico";
  if (/observational|cohort|comparative study|multicenter study/.test(t)) return "coorte/observacional";
  return "não classificado";
}

export function parsePubmedXml(xml: string): SourceItem[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  return [...doc.querySelectorAll("PubmedArticle")].map((a) => {
    const pmid = a.querySelector("MedlineCitation > PMID")?.textContent ?? null;
    const title = (a.querySelector("ArticleTitle")?.textContent ?? "").trim();
    const abstract = [...a.querySelectorAll("Abstract > AbstractText")].map((n) => {
      const l = n.getAttribute("Label"); return (l ? l + ": " : "") + (n.textContent ?? "");
    }).join(" ");
    const authors = [...a.querySelectorAll("AuthorList > Author")].slice(0, 6).map((x) => `${x.querySelector("LastName")?.textContent ?? ""} ${x.querySelector("Initials")?.textContent ?? ""}`.trim()).filter(Boolean);
    const y = a.querySelector("JournalIssue > PubDate > Year")?.textContent ?? a.querySelector("JournalIssue > PubDate > MedlineDate")?.textContent?.match(/\d{4}/)?.[0];
    const venue = a.querySelector("Journal > Title")?.textContent ?? null;
    const doi = a.querySelector('ArticleIdList > ArticleId[IdType="doi"]')?.textContent?.trim() ?? null;
    const types = [...a.querySelectorAll("PublicationType")].map((n) => n.textContent ?? "");
    return { source: "pubmed", sources: ["pubmed"], title, authors, year: y ? Number(y) : null, venue, doi, pmid, nct: null,
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, abstract, evidence: evidenceFromTypes(types, venue) } as SourceItem;
  }).filter((i) => i.title);
}

export const pubmed: Connector = {
  id: "pubmed", label: "PubMed",
  async search(q, f, keys: Keys) {
    const limit = f.limit ?? 8; const k = keys.ncbi ? `&api_key=${encodeURIComponent(keys.ncbi)}` : "";
    const opt = { host: "ncbi", minMs: keys.ncbi ? 120 : 400 };
    const s = JSON.parse(await getText(`${E}/esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=${limit}&term=${encodeURIComponent(buildPubmedTerm(q, f))}${k}`, opt));
    const ids: string[] = s.esearchresult?.idlist ?? [];
    if (!ids.length) return [];
    return parsePubmedXml(await getText(`${E}/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(",")}${k}`, opt));
  },
};
