import { CROSS_TABS, MAIN_TABS, SectionId } from "./nav";

export interface Rota { section: SectionId; sub: number }
const IDS = new Set<string>(["home", ...MAIN_TABS.map((t) => t.id), ...CROSS_TABS.map((t) => t.id)]);

/** "#/cardio/2" → { section: "cardio", sub: 2 }. Qualquer coisa desconhecida → início. */
export function lerRota(hash: string): Rota {
  const [, s = "", n = "0"] = hash.replace(/^#/, "").split("/");
  if (!IDS.has(s)) return { section: "home", sub: 0 };
  const sub = Math.max(0, Math.min(9, parseInt(n, 10) || 0));
  return { section: s as SectionId, sub };
}
export const fazerRota = (r: Rota) => (r.section === "home" ? "#/" : `#/${r.section}${r.sub ? `/${r.sub}` : ""}`);

/** Perfil de conversa → rota onde esse chat vive. */
export function rotaDoPerfil(profile: string): Rota {
  if (profile === "geral") return { section: "geral", sub: 0 };
  if (profile === "dialise") return { section: "dialise", sub: 0 };
  const m = profile.match(/^cardio-(\d)$/);
  return m ? { section: "cardio", sub: Number(m[1]) } : { section: "geral", sub: 0 };
}

/** Navega (cria entrada no histórico: o botão «voltar» funciona). */
export function irPara(r: Rota) { const h = fazerRota(r); if (location.hash !== h) location.hash = h; }
