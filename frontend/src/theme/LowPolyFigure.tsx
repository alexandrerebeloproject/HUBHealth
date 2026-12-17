import { useEffect, useRef } from "react";

/** Silhueta humana "holográfica": malha de partículas ligadas, gerada em canvas. */
export default function LowPolyFigure() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = 360, H = 560, dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Silhueta como união de elipses (cabeça, tronco, braços, pernas)
    const shapes = [
      { cx: 180, cy: 70, rx: 38, ry: 48 },
      { cx: 180, cy: 190, rx: 72, ry: 100 },
      { cx: 95, cy: 215, rx: 20, ry: 100 },
      { cx: 265, cy: 215, rx: 20, ry: 100 },
      { cx: 150, cy: 400, rx: 28, ry: 130 },
      { cx: 210, cy: 400, rx: 28, ry: 130 },
    ];
    const inside = (x: number, y: number) =>
      shapes.some((s) => ((x - s.cx) / s.rx) ** 2 + ((y - s.cy) / s.ry) ** 2 <= 1);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pts: { x: number; y: number; ph: number }[] = [];
    while (pts.length < 420) {
      const x = rnd() * W, y = rnd() * H;
      if (inside(x, y)) pts.push({ x, y, ph: rnd() * 6.28 });
    }
    let raf = 0, t = 0;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const sx = reduce ? 0 : Math.sin(t / 90) * 3;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, d = Math.hypot(dx, dy);
          if (d < 34) {
            ctx.strokeStyle = `rgba(76,160,255,${0.35 * (1 - d / 34)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(pts[i].x + sx, pts[i].y); ctx.lineTo(pts[j].x + sx, pts[j].y); ctx.stroke();
          }
        }
      }
      for (const p of pts) {
        const a = 0.55 + 0.4 * Math.sin(t / 30 + p.ph);
        ctx.fillStyle = `rgba(150,215,255,${reduce ? 0.8 : a})`;
        ctx.beginPath(); ctx.arc(p.x + sx, p.y, 1.8, 0, 6.283); ctx.fill();
      }
      // coração destacado
      const pulse = reduce ? 1 : 1 + 0.15 * Math.sin(t / 8);
      ctx.fillStyle = "rgba(255,59,59,.9)"; ctx.shadowBlur = 14; ctx.shadowColor = "#ff3b3b";
      ctx.beginPath(); ctx.arc(205 + sx, 150, 6 * pulse, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      t++;
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} className="figure" style={{ width: 360, height: 560 }} aria-hidden="true" />;
}
