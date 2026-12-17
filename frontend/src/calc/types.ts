export interface Field {
  id: string; label: string; type: "number" | "select" | "bool";
  options?: { v: number | string; label: string }[]; unit?: string; min?: number; max?: number; step?: number; optional?: boolean; hint?: string;
}
export interface Result { score: number | null; max?: number; nivel: string; interpretacao: string; detalhe?: string[]; alerta?: "baixo" | "moderado" | "alto"; erro?: string }
export interface Calc { id: string; nome: string; descricao: string; campos: Field[]; calcula(v: Record<string, any>): Result }

export const err = (erro: string): Result => ({ score: null, nivel: "—", interpretacao: "", erro });
export const num = (x: unknown): number | null => (x === "" || x === null || x === undefined || Number.isNaN(Number(x)) ? null : Number(x));
export const opts = (...l: [number | string, string][]) => l.map(([v, label]) => ({ v, label }));
