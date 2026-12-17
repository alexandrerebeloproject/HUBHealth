import { EVIDENCE_RANK, SourceItem } from "./types";

const normTitle = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const normDoi = (d: string | null) => d?.toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, "").trim() || null;

/** Funde duplicados (DOI → PMID → NCT → título) e ordena por hierarquia de evidência. */
export function mergeItems(lists: SourceItem[][]): SourceItem[] {
  const out: SourceItem[] = []; const idx = new Map<string, SourceItem>();
  for (const it of lists.flat()) {
    const keys = [normDoi(it.doi) && "d:" + normDoi(it.doi), it.pmid && "p:" + it.pmid, it.nct && "n:" + it.nct, normTitle(it.title).length > 20 && "t:" + normTitle(it.title)].filter(Boolean) as string[];
    const found = keys.map((k) => idx.get(k)).find(Boolean);
    if (found) {
      for (const s of it.sources) if (!found.sources.includes(s)) found.sources.push(s);
      found.doi ||= it.doi; found.pmid ||= it.pmid; found.nct ||= it.nct;
      if (it.abstract.length > found.abstract.length) found.abstract = it.abstract;
      if (EVIDENCE_RANK[it.evidence] < EVIDENCE_RANK[found.evidence]) found.evidence = it.evidence;
      found.citations = Math.max(found.citations ?? 0, it.citations ?? 0) || undefined;
      keys.forEach((k) => idx.set(k, found));
    } else { const c = { ...it, sources: [...it.sources] }; out.push(c); keys.forEach((k) => idx.set(k, c)); }
  }
  return out.sort((a, b) => EVIDENCE_RANK[a.evidence] - EVIDENCE_RANK[b.evidence] || (b.citations ?? 0) - (a.citations ?? 0) || (b.year ?? 0) - (a.year ?? 0));
}
