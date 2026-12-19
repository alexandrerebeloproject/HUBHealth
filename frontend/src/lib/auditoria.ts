// Registo de auditoria: cada pedido a um modelo de IA (só metadados: quando, qual, para quê, quantos caracteres).
// Nunca guarda o conteúdo enviado. Fica só neste computador.
export interface Entrada { t: number; provider: string; modelo: string; fim: string; chars: number; anexos: number; ok: boolean; erro?: string; ms: number }
const K = "scc.auditoria.v1"; const MAX = 1000;
export const listarAuditoria = (): Entrada[] => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch { return []; } };
export function registarAuditoria(e: Entrada) { try { localStorage.setItem(K, JSON.stringify([e, ...listarAuditoria()].slice(0, MAX))); } catch { /* quota */ } }
export const limparAuditoria = () => localStorage.removeItem(K);
const cel = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
export const auditoriaCsv = (l: Entrada[]) => "\ufeff" + [["Data", "Fornecedor", "Modelo", "Finalidade", "Caracteres enviados", "Anexos", "Resultado", "Duração (ms)"].map(cel).join(";"),
  ...l.map((e) => [new Date(e.t).toLocaleString("pt-PT"), e.provider, e.modelo, e.fim, e.chars, e.anexos, e.ok ? "ok" : `erro: ${e.erro ?? ""}`, e.ms].map(cel).join(";"))].join("\r\n");
/** Finalidade inferida do início do prompt de sistema (para não ter de passar em todas as chamadas). */
export function finalidade(system: string): string {
  const s = system.slice(0, 400).toLowerCase();
  if (system.includes("És uma SEGUNDA OPINIÃO")) return "2.ª opinião";
  if (s.includes("ficha de leitura crítica")) return "leitura crítica";
  if (s.includes("compara recomendações")) return "comparar guidelines";
  if (s.includes("flashcards")) return "gerar flashcards";
  if (s.includes("caso clínico fictício")) return "caso interativo";
  if (/organiza as notas/.test(s)) return "nota estruturada";
  if (/ecg/.test(s) && /json/.test(s)) return "leitura de ECG";
  if (/queries|pesquisa bibliogr|termos de pesquisa/.test(s)) return "gerar pesquisa";
  return "chat / análise";
}
