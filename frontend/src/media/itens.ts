export type Tipo = "video" | "modelo";
export type Origem = "youtube" | "vimeo" | "ficheiro" | "sketchfab" | "glb" | "link";
export interface Marca { t: number; texto: string }
export interface ItemMedia {
  id: string; tipo: Tipo; origem: Origem; titulo: string; ref: string; // ref: id do vídeo/modelo, URL, ou chave do ficheiro local
  etiquetas: string[]; notas: string; marcas: Marca[]; visto: boolean; licenca?: string; autor?: string; url?: string; adicionado: number;
  tamanho?: number; formato?: string; hash?: string; mini?: string; // só modelos do banco local (mini: chave da miniatura em IndexedDB)
}

/** Extrai o id de um vídeo do YouTube (watch, youtu.be, embed, shorts). */
export function youtubeId(url: string): string | null {
  const m = url.trim().match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
export function vimeoId(url: string): string | null { const m = url.trim().match(/vimeo\.com\/(?:video\/)?(\d{6,12})/); return m ? m[1] : null; }
/** Extrai o uid (32 hex) de um modelo do Sketchfab. */
export function sketchfabUid(url: string): string | null {
  if (!/sketchfab\.com\/(?:[^/?#]+\/)*?(?:3d-models|models)\//i.test(url)) return null; // exclui coleções, perfis, etc.
  const m = url.match(/([0-9a-f]{32})(?:[^0-9a-f]|$)/i); return m ? m[1].toLowerCase() : null;
}

export function classificarLink(url: string): { tipo: Tipo; origem: Origem; ref: string } | null {
  const u = url.trim(); if (!/^https?:\/\//i.test(u)) return null;
  const y = youtubeId(u); if (y) return { tipo: "video", origem: "youtube", ref: y };
  const v = vimeoId(u); if (v) return { tipo: "video", origem: "vimeo", ref: v };
  const s = sketchfabUid(u); if (s) return { tipo: "modelo", origem: "sketchfab", ref: s };
  return { tipo: /\.(glb|gltf)(\?|$)/i.test(u) ? "modelo" : "video", origem: "link", ref: u };
}

/** URL de incorporação segura (só domínios permitidos pela CSP). */
export function urlEmbed(it: Pick<ItemMedia, "origem" | "ref">, inicio = 0): string | null {
  if (it.origem === "youtube") return `https://www.youtube-nocookie.com/embed/${it.ref}?rel=0${inicio > 0 ? `&start=${Math.floor(inicio)}` : ""}`;
  if (it.origem === "vimeo") return `https://player.vimeo.com/video/${it.ref}${inicio > 0 ? `#t=${Math.floor(inicio)}s` : ""}`;
  if (it.origem === "sketchfab") return `https://sketchfab.com/models/${it.ref}/embed?autostart=1&ui_hint=0`;
  return null;
}
export const urlOriginal = (it: Pick<ItemMedia, "origem" | "ref"> & { url?: string }): string | null =>
  it.url && /^https?:\/\//i.test(it.url) ? it.url : it.origem === "youtube" ? `https://www.youtube.com/watch?v=${it.ref}` : it.origem === "vimeo" ? `https://vimeo.com/${it.ref}` : it.origem === "sketchfab" ? `https://sketchfab.com/models/${it.ref}` : it.origem === "link" ? it.ref : null;

/** «1:23», «01:02:03» ou segundos → segundos. */
export function parseTempo(s: string): number | null {
  const t = s.trim(); if (!/^\d+(:\d{1,2}){0,2}$/.test(t)) return null;
  return t.split(":").map(Number).reduce((a, x) => a * 60 + x, 0);
}
export const fmtTempo = (n: number) => { const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = Math.floor(n % 60); return (h ? `${h}:${String(m).padStart(2, "0")}` : `${m}`) + `:${String(s).padStart(2, "0")}`; };

/** Título legível a partir de um endereço (ex.: «corazon heart» a partir do slug do Sketchfab). */
export function tituloDeUrl(url: string): string {
  try {
    const u = new URL(url); const seg = u.pathname.split("/").filter(Boolean).pop() ?? "";
    const limpo = decodeURIComponent(seg).replace(/\.(glb|gltf|html?)$/i, "").replace(/-?[0-9a-f]{32}$/i, "").replace(/[-_]+/g, " ").trim();
    return (limpo || u.hostname.replace(/^www\./, "")).slice(0, 80);
  } catch { return url.slice(0, 80); }
}

/** Títulos antigos que são só um endereço (ex.: «sketchfab.com/3d-models/…») passam a ser mostrados de forma legível. */
export function nomeVisivel(titulo: string): string {
  return /^(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*$/i.test(titulo.trim()) ? tituloDeUrl(/^https?:/i.test(titulo) ? titulo.trim() : `https://${titulo.trim()}`) : titulo;
}
