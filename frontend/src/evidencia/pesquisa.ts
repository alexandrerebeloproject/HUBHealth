import { loadSettings } from "../lib/store";
import { searchAll } from "../sources";
import { semCache } from "../sources/http";
import { SourceItem } from "../sources/types";
/** Pesquisa nas fontes externas ativas nas Definições (sem YouTube). */
export async function pesquisarExterno(q: string, limit = 20, fresco = false): Promise<{ items: SourceItem[]; erros: string[] }> {
  const s = loadSettings(); const fontes = { ...(s.sources as any), youtube: false };
  if (!Object.values(fontes).some(Boolean)) fontes.pubmed = true;
  const corre = () => searchAll(q, fontes, { ncbi: s.ncbi_key, s2: s.s2_key, youtube: s.youtube_key }, { limit });
  const r = fresco ? await semCache(corre) : await corre();
  return { items: r.items.filter((i) => i.source !== "youtube"), erros: r.status.filter((x) => !x.ok).map((x) => `${x.label}: ${x.error}`) };
}
