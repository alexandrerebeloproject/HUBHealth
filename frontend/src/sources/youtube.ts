import { getText } from "./http";
import { Connector, SourceItem } from "./types";

export function parseYoutube(json: any): SourceItem[] {
  return (json?.items ?? []).filter((i: any) => i.id?.videoId).map((i: any) => ({
    source: "youtube", sources: ["youtube"], title: i.snippet?.title ?? "", authors: [i.snippet?.channelTitle].filter(Boolean),
    year: Number(String(i.snippet?.publishedAt ?? "").slice(0, 4)) || null, venue: "YouTube", doi: null, pmid: null, nct: null,
    url: `https://www.youtube.com/watch?v=${i.id.videoId}`, abstract: i.snippet?.description ?? "", evidence: "vídeo educacional",
  }) as SourceItem);
}

/** Nota: transcrições não são acessíveis a partir do browser sem OAuth; só metadados. */
export const youtube: Connector = {
  id: "youtube", label: "YouTube (nível de evidência baixo)",
  async search(q, f, keys) {
    if (!keys.youtube) throw new Error("falta a chave YouTube Data API");
    return parseYoutube(JSON.parse(await getText(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=${f.limit ?? 5}&q=${encodeURIComponent(q)}&key=${encodeURIComponent(keys.youtube)}`, { host: "yt", minMs: 200 })));
  },
};
