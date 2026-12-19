// Canal entre a janela do formando e o monitor do instrutor (2.º ecrã), no mesmo browser. Nada sai do computador.
import type { Vitais } from "./ecg";
import type { Rhythm } from "./scenarios";
export interface EstadoMonitor { tipo: "estado"; titulo: string; t: number; rhythm: Rhythm; cpr: boolean; ligado: boolean; v: Vitais; ciclo: number | null; analisar: boolean; ev: { t: number; tipo: string; texto: string }[]; fim: string | null; causa: string | null; adrenalinaHa: number | null; choques: number }
export type MsgCanal = EstadoMonitor | { tipo: "fim-sessao" } | { tipo: "ola" };
export const NOME_CANAL = "scc-sim";
export const abrirCanal = (): BroadcastChannel | null => (typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(NOME_CANAL) : null);
