// Índice da pesquisa global (Ctrl+K): puro, para poder ser testado.
import { Rota } from "./rota";

export interface Entrada { tipo: "Secção" | "Conversa" | "Caso" | "Nota" | "Biblioteca" | "Calculadora" | "Referência" | "Coração 3D"; titulo: string; detalhe?: string; texto: string; rota: Rota; pedido?: [string, string] }

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Todas as palavras da pesquisa têm de aparecer; o título pesa mais; mais recente desempata (ordem de entrada). */
export function procurar(q: string, todas: Entrada[], max = 30): Entrada[] {
  const ps = norm(q).split(/\s+/).filter(Boolean);
  if (!ps.length) return todas.filter((e) => e.tipo === "Secção").slice(0, max);
  const out: { e: Entrada; s: number; i: number }[] = [];
  todas.forEach((e, i) => {
    const t = norm(e.titulo), x = norm(e.texto); let s = 0;
    for (const p of ps) { if (t.includes(p)) s += t.startsWith(p) ? 4 : 3; else if (x.includes(p)) s += 1; else return; }
    if (e.tipo === "Secção") s += 1;
    out.push({ e, s, i });
  });
  return out.sort((a, b) => b.s - a.s || a.i - b.i).slice(0, max).map((o) => o.e);
}

/** Excerto à volta da primeira ocorrência. */
export function excerto(texto: string, q: string, n = 90): string {
  const p = norm(q).split(/\s+/).filter(Boolean)[0]; const t = texto.replace(/\s+/g, " ");
  const i = p ? norm(t).indexOf(p) : -1;
  if (i < 0) return t.slice(0, n);
  const a = Math.max(0, i - 30); return (a ? "…" : "") + t.slice(a, a + n) + (a + n < t.length ? "…" : "");
}
