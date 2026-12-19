const KEY = "scc.sim.sessoes.v1";
export interface Sessao { data: number; cenario: string; pontos: number; resultado: string; fracao: number | null; tempoCompressao: number | null; tempoChoque: number | null; erros: number; duracao?: number; equipa?: string; closedLoop?: number; codigos?: string[] }
export const listarSessoes = (): Sessao[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
export function guardarSessao(x: Sessao) { const l = [x, ...listarSessoes()].slice(0, 200); try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* quota */ } }
export const limparSessoes = () => localStorage.removeItem(KEY);
