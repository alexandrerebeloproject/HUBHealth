import { useEffect, useState } from "react";

/** Avisa quando foi publicada uma versão nova (evita o Ctrl+F5 depois de cada merge). */
export default function Atualizacao() {
  const [nova, setNova] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const ver = () => fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.v && j.v !== __BUILD__) setNova(true); }).catch(() => {});
    ver(); const t = setInterval(ver, 10 * 60 * 1000);
    const vis = () => { if (document.visibilityState === "visible") ver(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, []);
  if (!nova) return null;
  return (
    <div className="upd" role="status">
      Há uma versão nova da app. <button className="btn" onClick={() => location.reload()}>Atualizar agora</button>
      <button className="upd-x" aria-label="Fechar aviso" onClick={() => setNova(false)}>×</button>
    </div>
  );
}
