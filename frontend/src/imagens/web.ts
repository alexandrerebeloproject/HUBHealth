// Imagens com licença livre da Wikimedia Commons. Só saem do computador os termos da pesquisa.
import { HttpError, getJson } from "../sources/http";
import { Termos } from "./termos";

export interface ImgWeb { id: string; titulo: string; mini: string; grande: string; pagina: string; autor: string; licenca: string; licencaUrl?: string; desc: string }

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const semHtml = (h: string) => h.replace(/<(style|script)[^]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+);/gi, (m, e) => ENT[e.toLowerCase()] ?? m).replace(/\s+/g, " ").trim();
const seguro = (u: unknown, host: RegExp) => { try { const x = new URL(String(u)); return x.protocol === "https:" && host.test(x.hostname) ? x.href : ""; } catch { return ""; } };

export function lerCommons(j: any): ImgWeb[] {
  const ps: any[] = j?.query?.pages ? (Array.isArray(j.query.pages) ? j.query.pages : Object.values(j.query.pages)) : [];
  return ps.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).flatMap((p) => {
    const i = p.imageinfo?.[0]; if (!i || !/^image\/(jpeg|png|svg\+xml|gif|webp|tiff)$/.test(i.mime ?? "")) return [];
    const x = i.extmetadata ?? {}; const m = (k: string) => semHtml(String(x[k]?.value ?? "")); const licenca = m("LicenseShortName");
    const mini = seguro(i.thumburl ?? i.url, /^upload\.wikimedia\.org$/); const pagina = seguro(i.descriptionurl, /^commons\.wikimedia\.org$/); if (!licenca || !mini || !pagina) return [];
    if ((i.width ?? 999) < 200 && i.mime !== "image/svg+xml") return [];
    const titulo = String(p.title ?? "").replace(/^[^:]+:/, "").replace(/\.\w{3,4}$/, "").replace(/_/g, " "); if (/\b(logo|icon|flag|pictogram)\b/i.test(titulo)) return [];
    const maior = i.mime === "image/svg+xml" || i.width > 1280; const grande = maior ? mini.replace(/\/\d+px-/, "/1280px-") : /tiff/.test(i.mime) ? mini : seguro(i.url, /^upload\.wikimedia\.org$/) || mini;
    return [{ id: String(p.pageid ?? titulo), titulo, mini, grande, pagina, autor: m("Artist").slice(0, 120) || "autor não indicado", licenca, licencaUrl: seguro(x.LicenseUrl?.value, /./) || undefined, desc: m("ImageDescription").slice(0, 400) }];
  });
}
export const urlCommons = (q: string, k: number) => "https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({
  action: "query", format: "json", formatversion: "2", origin: "*", generator: "search", gsrnamespace: "6", gsrsearch: `${q} filetype:bitmap|drawing`, gsrlimit: String(k),
  prop: "imageinfo", iiprop: "url|mime|size|extmetadata", iiurlwidth: "500", iiextmetadatalanguage: "pt", iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|ImageDescription",
});

/** A Wikimedia responde «200» mesmo quando recusa (ex.: pesquisa ocupada): sem isto, um erro pareceria «sem resultados». */
export function validarCommons(t: string) { let e: any; try { e = JSON.parse(t).error; } catch { throw new HttpError(502, "resposta inválida"); } if (e) throw new HttpError(503, String(e.code ?? "erro").slice(0, 60)); }
const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function pedir(u: string) { const f = () => getJson(u, { host: "commons", minMs: 1000, validar: validarCommons }); try { return await f(); } catch (e) { const s = (e as HttpError).status; if (s !== 0 && s !== 429 && s !== 503) throw e; await pausa(4000); return f(); } }
export const mensagemWeb = (e: unknown) => { const s = (e as HttpError)?.status; return s === 429 || s === 503 ? "A Wikimedia está com muitos pedidos. Tente de novo dentro de um minuto." : s === 0 ? (typeof navigator !== "undefined" && navigator.onLine === false ? "Sem ligação à Internet." : "A Wikimedia não respondeu. Tente de novo dentro de um minuto.") : "Não foi possível pesquisar na Wikimedia."; };

/** Procura em inglês (onde há mais imagens); se vierem poucas, alarga a pesquisa e tenta em português. */
export async function procurarWeb(t: Termos, max = 8, buscar: (u: string) => Promise<any> = pedir): Promise<{ imagens: ImgWeb[]; enviados: string[] }> {
  const semExame = t.en.replace(/\s+(ECG|CT|MRI|chest X-ray|echocardiography)$/i, ""); const enviados: string[] = []; const vistos = new Map<string, ImgWeb>();
  for (const q of [...new Set([t.en, t.pt, semExame].map((x) => x.trim()).filter(Boolean))]) {
    enviados.push(q); let r: any; try { r = await buscar(urlCommons(q, max * 2)); } catch (e) { if (vistos.size) break; throw e; } // o que já se encontrou não se perde
    for (const x of lerCommons(r)) if (!vistos.has(x.id)) vistos.set(x.id, x);
    if (vistos.size >= Math.min(4, max)) break;
  }
  return { imagens: [...vistos.values()].slice(0, max), enviados };
}
