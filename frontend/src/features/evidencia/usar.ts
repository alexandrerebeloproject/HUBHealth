import { useEffect, useState } from "react";
/** Lê um valor do armazém da Evidência e volta a ler quando muda (noutro componente ou separador). */
export function useArmazem<T>(fn: () => T): T {
  const [v, setV] = useState(fn);
  useEffect(() => {
    const h = () => setV(fn());
    window.addEventListener("scc-evidencia", h); window.addEventListener("storage", h);
    return () => { window.removeEventListener("scc-evidencia", h); window.removeEventListener("storage", h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return v;
}
