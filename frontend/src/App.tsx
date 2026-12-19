import { useEffect, useState } from "react";
import Shell from "./layout/Shell";
import QuizParticipante from "./features/quiz/QuizParticipante";
import { lazy, Suspense } from "react";
const MonitorInstrutor = lazy(() => import("./features/simulacao/MonitorInstrutor"));
import { descodificar, idDeHash } from "./quiz/gerar";

export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => { const h = () => setHash(window.location.hash); window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h); }, []);
  const q = idDeHash(hash);
  if (q !== null) {
    const cfg = descodificar(q);
    return cfg ? <QuizParticipante cfg={cfg} /> : <div style={{ padding: 24 }}>Ligação de quiz inválida ou incompleta. Peça uma nova a quem a enviou.</div>;
  }
  if (hash.startsWith("#/monitor")) return <Suspense fallback={null}><MonitorInstrutor /></Suspense>;
  return <Shell />;
}
