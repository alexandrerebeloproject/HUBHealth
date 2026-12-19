import { useEffect, useRef } from "react";
import { ecgSample, Vitais } from "../../sim/ecg";
import { Rhythm } from "../../sim/scenarios";

/** Traçado de ECG em tempo real (varrimento) num canvas. Só mostra sinal se o monitor estiver ligado. */
export default function Monitor({ rhythm, cpr, ligado, v }: { rhythm: Rhythm; cpr: boolean; ligado: boolean; v: Vitais }) {
  const ref = useRef<HTMLCanvasElement>(null); const props = useRef({ rhythm, cpr, ligado }); props.current = { rhythm, cpr, ligado };
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const ctx = cv.getContext("2d")!; let W = cv.width, H = cv.height;
    let raf = 0, last = performance.now(), x = 0, t0 = 0, ly = H / 2; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    // O canvas acompanha o tamanho no ecrã (sem esticar o traçado).
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { const w = Math.max(200, Math.round(cv.clientWidth)), h = Math.max(80, Math.round(cv.clientHeight)); if (w === W && h === H) return; cv.width = W = w; cv.height = H = h; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); x = 0; ly = H / 2; }) : null; ro?.observe(cv);
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now; const px = Math.max(1, Math.round(dt * 90)); const { rhythm, cpr, ligado } = props.current;
      for (let i = 0; i < px; i++) {
        t0 += 1 / 90; const y = ligado ? H / 2 - ecgSample(rhythm, t0, cpr) * (H * 0.32) : H / 2;
        ctx.fillStyle = "#000"; ctx.fillRect(x + 1, 0, 14, H); ctx.strokeStyle = "#39ff88"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, ly); ctx.lineTo(x + 1, y); ctx.stroke();
        ly = y; x = (x + 1) % W; if (x === 0) ly = y;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame); return () => { cancelAnimationFrame(raf); ro?.disconnect(); };
  }, []);
  const n = (x: number | null, d = "--") => (x === null ? d : String(x));
  return (
    <div className="monitor" aria-label="Monitor">
      <canvas ref={ref} width={720} height={170} />
      {!ligado && <p className="hint" style={{ textAlign: "center", margin: "4px 0" }}>Monitor desligado — ligue o monitor ou coloque as pás para ver o ritmo.</p>}
      <div className="monitor-vitais">
        <span style={{ color: "#39ff88" }}>FC {n(v.fc)}</span><span style={{ color: "#4fc3f7" }}>SpO₂ {n(v.spo2)}{v.spo2 !== null ? "%" : ""}</span>
        <span style={{ color: "#ff5252" }}>PA {v.pas !== null ? `${v.pas}/${v.pad}` : "--/--"}</span><span style={{ color: "#ffd54f" }}>EtCO₂ {n(v.etco2)}{v.etco2 !== null ? " mmHg" : ""}</span>
      </div>
    </div>
  );
}
