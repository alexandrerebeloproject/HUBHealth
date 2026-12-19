import { Rhythm } from "./scenarios";
import { State, emParagem } from "./engine";

const g = (x: number, mu: number, sig: number, a: number) => a * Math.exp(-((x - mu) ** 2) / (2 * sig * sig));

/** Amostra sintética de ECG (mV arbitrários, ~[-1,1.3]) para o ritmo no instante t (s). Só para visualização. */
export function ecgSample(r: Rhythm, t: number, cpr = false): number {
  let v = 0;
  const beat = (rate: number, wide: boolean, p: boolean) => {
    const T = 60 / rate; const ph = (t % T) / T;
    return wide ? g(ph, 0.3, 0.06, 0.9) - g(ph, 0.42, 0.05, 0.5) + g(ph, 0.7, 0.07, 0.25)
      : (p ? g(ph, 0.15, 0.025, 0.14) : 0) - g(ph, 0.27, 0.01, 0.12) + g(ph, 0.3, 0.012, 1) - g(ph, 0.33, 0.01, 0.22) + g(ph, 0.55, 0.045, 0.3);
  };
  switch (r) {
    case "VF": v = 0.35 * Math.sin(2 * Math.PI * 5.1 * t) + 0.25 * Math.sin(2 * Math.PI * 3.3 * t + 1) + 0.18 * Math.sin(2 * Math.PI * 7.7 * t + 2); break;
    case "pVT": v = beat(190, true, false); break;
    case "TACHI": v = beat(180, true, false); break;
    case "ASY": v = 0.02 * Math.sin(2 * Math.PI * 0.4 * t) + 0.012 * Math.sin(2 * Math.PI * 13 * t); break;
    case "PEA": v = beat(48, false, false); break;
    case "BRADI": v = beat(32, false, true); break;
    case "ORG": v = beat(78, false, true); break;
    case "SINUS": v = beat(78, false, true); break;
  }
  if (cpr) v += 0.7 * Math.sin(2 * Math.PI * (110 / 60) * t) + 0.15 * Math.sin(2 * Math.PI * 3.7 * t);
  return v;
}

export interface Vitais { fc: number | null; spo2: number | null; pas: number | null; pad: number | null; etco2: number | null }
/** Sinais vitais visíveis no monitor (só se estiver ligado). */
export function vitais(s: State): Vitais {
  const vazio: Vitais = { fc: null, spo2: null, pas: null, pad: null, etco2: null };
  if (!s.monitor && !s.pads) return vazio;
  const par = emParagem(s); const etco2 = s.capno ? (par ? (s.cpr ? 12 : 4) : 38) : null;
  if (par) return { ...vazio, fc: s.rhythm === "PEA" ? 48 : s.rhythm === "ORG" ? 78 : s.rhythm === "pVT" ? 190 : null, etco2 };
  switch (s.rhythm) {
    case "BRADI": return s.sc.ped ? { fc: 50, spo2: 78, pas: 68, pad: 38, etco2 } : { fc: 32, spo2: 91, pas: 72, pad: 40, etco2 };
    case "TACHI": return { fc: 180, spo2: 92, pas: 78, pad: 45, etco2 };
    case "VF": return { ...vazio, etco2 };
    default: if (s.sc.ped && s.fim === "estavel") return { fc: 125, spo2: 95, pas: 92, pad: 55, etco2 };
      return { fc: s.pacing ? 70 : 78, spo2: s.o2 && s.fim === "ROSC" ? 99 : 97, pas: s.fim === "ROSC" ? 108 : 118, pad: s.fim === "ROSC" ? 66 : 72, etco2 };
  }
}
