// Pedido de "abrir X" entre áreas (ex.: a pesquisa global abre uma conversa noutra secção).
// Fica em sessionStorage até o componente de destino o consumir (pode montar mais tarde, em lazy-load).
const K = "scc.pedido.";
export function pedirAbrir(tipo: string, id: string) {
  sessionStorage.setItem(K + tipo, id);
  window.dispatchEvent(new CustomEvent("scc-pedido", { detail: tipo }));
}
export function consumirPedido(tipo: string): string | null {
  const v = sessionStorage.getItem(K + tipo); if (v !== null) sessionStorage.removeItem(K + tipo); return v;
}
import { useEffect, useRef } from "react";
/** Chama `fn` ao montar (se houver pedido pendente) e sempre que chegar um pedido deste tipo. */
export function usePedido(tipo: string, fn: (id: string) => void) {
  const atual = useRef(fn); atual.current = fn; // sempre a versão mais recente (com o estado atual do ecrã)
  useEffect(() => {
    const ver = () => { const v = consumirPedido(tipo); if (v !== null) atual.current(v); };
    ver(); const h = (e: Event) => { if ((e as CustomEvent).detail === tipo) ver(); };
    window.addEventListener("scc-pedido", h); return () => window.removeEventListener("scc-pedido", h);
  }, [tipo]);
}
