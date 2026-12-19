// Partilha de conversa/caso por ligação: o conteúdo vai comprimido DENTRO do endereço (#/partilha/…).
// O texto após «#» não é enviado a nenhum servidor; quem tiver a ligação lê o conteúdo. Desidentifica antes.
import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";
import { redact } from "../caso/deidentify";

export interface Partilhado { v: 1; titulo: string; perfil: string; msgs: { r: "u" | "a"; c: string; f?: { n: number; t: string; y: number | null; u?: string }[] }[] }
const b64u = (u: Uint8Array) => { let s = ""; u.forEach((b) => (s += String.fromCharCode(b))); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const deB64u = (s: string) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
export const LIMITE = 60_000; // caracteres do endereço (margem para browsers e apps de mensagens)

export function codificarPartilha(c: { title: string; profile: string; messages: { role: string; content: string; sources?: { n: number; title: string; year: number | null; url?: string }[] }[] }): { url: string; tamanho: number; excede: boolean } {
  const p: Partilhado = { v: 1, titulo: redact(c.title), perfil: c.profile, msgs: c.messages.filter((m) => m.content).map((m) => ({ r: m.role === "user" ? "u" : "a", c: redact(m.content), ...(m.sources?.length ? { f: m.sources.map((s) => ({ n: s.n, t: s.title, y: s.year, ...(s.url ? { u: s.url } : {}) })) } : {}) })) };
  const cod = b64u(deflateSync(strToU8(JSON.stringify(p)), { level: 9 }));
  const url = `${location.origin}${location.pathname}#/partilha/${cod}`;
  return { url, tamanho: url.length, excede: url.length > LIMITE };
}
export function descodificarPartilha(cod: string): Partilhado | null {
  try { const o = JSON.parse(strFromU8(inflateSync(deB64u(cod)))); return o?.v === 1 && Array.isArray(o.msgs) && typeof o.titulo === "string" ? o : null; } catch { return null; }
}
export const codigoDeHash = (h: string) => { const m = /^#\/partilha\/([A-Za-z0-9_-]+)$/.exec(h); return m ? m[1] : null; };
