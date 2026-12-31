import { Conversation } from "./store";

/** Conversa → Markdown (para exportar/imprimir). Inclui as fontes citadas de cada resposta. */
export function conversaParaMd(c: Conversation, perfil = ""): string {
  const l = [`# ${c.title}`, "", `_${perfil ? perfil + " · " : ""}${new Date(c.updated).toLocaleString("pt-PT")} · exportado do HUBHealth (apoio ao raciocínio clínico; não substitui julgamento profissional)_`, ""];
  for (const m of c.messages) {
    if (!m.content) continue;
    l.push(m.role === "user" ? "## Pergunta" : "## Resposta", "", m.content, "");
    if (m.role === "assistant" && m.sources?.length) {
      l.push("**Fontes:**", "");
      for (const s of m.sources) l.push(`- [F${s.n}] ${s.title}${s.year ? ` (${s.year})` : ""}${s.page ? `, p. ${s.page}` : ""}${s.doi ? ` — doi:${s.doi}` : s.url ? ` — ${s.url}` : ""}`);
      l.push("");
    }
    if (m.imagens?.local?.length || m.imagens?.web?.length) {
      l.push("**Imagens de exemplo:**", "");
      for (const i of m.imagens.local ?? []) l.push(`- ${i.legenda || i.titulo} (${i.path}${i.page ? `, p. ${i.page}` : ""})`);
      for (const i of m.imagens.web ?? []) l.push(`- [${i.titulo.replace(/[[\]]/g, "")}](${i.pagina}), ${i.autor}, ${i.licenca}`);
      l.push("");
    }
  }
  return l.join("\n");
}

/** Lista de conversas: fixadas primeiro, depois mais recentes; filtro por texto (título e conteúdo, sem acentos). */
export function ordenarFiltrar(l: Conversation[], q: string): Conversation[] {
  const n = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const ps = n(q).split(/\s+/).filter(Boolean);
  return l.filter((c) => { if (!ps.length) return true; const t = n(c.title + " " + c.messages.map((m) => m.content).join(" ")); return ps.every((p) => t.includes(p)); })
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updated - a.updated);
}
