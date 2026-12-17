import { useEffect, useRef } from "react";

/** Fundo: gradiente + grelha + círculos HUD (CSS/SVG) + linha de ECG animada (canvas). */
export default function EcgBackground({ alert = false }: { alert?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, t = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Forma de um batimento (x 0..1 -> y -1..1)
    const beat = (p: number) => {
      const g = (c: number, s: number, a: number) => a * Math.exp(-((p - c) ** 2) / (2 * s * s));
      return g(0.15, 0.025, 0.18) - g(0.3, 0.006, 0.18) + g(0.32, 0.007, 1) - g(0.345, 0.008, 0.35) + g(0.55, 0.04, 0.3);
    };
    const period = 260; // px por batimento

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const base = h * 0.72, amp = h * 0.12;
      const color = alert ? "255,59,59" : "190,225,255";
      const offset = reduce ? 0 : t;
      const sweep = reduce ? w : (t * 1.0) % (w + 200);
      ctx.lineWidth = 2; ctx.lineJoin = "round";
      ctx.shadowBlur = 12; ctx.shadowColor = `rgba(${color},.8)`;
      for (let x = 0; x < w; x += 2) {
        const dist = sweep - x;
        const a = reduce ? 0.6 : dist < 0 ? 0 : Math.max(0, 1 - dist / 700);
        if (a <= 0.01) continue;
        const p = (((x + offset * 0) % period) + period) % period / period;
        const y = base - beat(p) * amp;
        const p2 = (((x + 2) % period) + period) % period / period;
        const y2 = base - beat(p2) * amp;
        ctx.strokeStyle = `rgba(${color},${a})`;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y2); ctx.stroke();
      }
      t += 5; // ~300 px/s a 60fps
      raf = requestAnimationFrame(draw);
    };
    if (reduce) draw(); else raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [alert]);

  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-grid" />
      <svg className="bg-hud" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
        {[120, 200, 290, 390, 500].map((r, i) => (
          <circle key={r} cx="560" cy="300" r={r} fill="none" stroke="rgba(80,160,255,.18)"
            strokeWidth="1" strokeDasharray={i % 2 ? "4 10" : "none"} />
        ))}
        <circle cx="560" cy="300" r="290" fill="none" stroke="rgba(76,201,240,.35)" strokeWidth="2"
          strokeDasharray="120 260" className="spin" />
      </svg>
      <canvas ref={ref} className="bg-ecg" />
    </div>
  );
}
