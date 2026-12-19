import { useEffect, useState } from "react";
import { ActEvent, PROVIDER_LABEL } from "../../brain/activity";
import { Icone, NomeIcone } from "../../lib/Icone";

const ICON: Record<ActEvent["kind"], NomeIcone> = { info: "direita", ok: "certo", warn: "alerta", provider: "hex", switch: "regenerar", wait: "ampulheta", error: "errado" };
const fmt = (ms: number) => (ms / 1000).toFixed(1).replace(".", ",") + " s";

function Lines({ events, live, now }: { events: ActEvent[]; live: boolean; now: number }) {
  return (
    <ol className="act">
      {events.map((e, i) => (
        <li key={i} className={`act-${e.kind}`}>
          <span className="act-t">+{fmt(e.t)}</span> <span className="act-i"><Icone n={ICON[e.kind]} /></span>
          {e.provider && <span className={`act-p ${e.provider}`}>{PROVIDER_LABEL[e.provider]}</span>} {e.text}
          {live && i === events.length - 1 && <span className="act-dots"> … ({fmt(Math.max(0, now - e.t))})</span>}
        </li>
      ))}
    </ol>
  );
}

/** Em direto: painel aberto com contador. Depois: resumo colapsável. */
export default function ActivityLog({ events, live, startedAt }: { events: ActEvent[]; live: boolean; startedAt?: number }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!live || !startedAt) return;
    const id = setInterval(() => setNow(Date.now() - startedAt), 250); return () => clearInterval(id);
  }, [live, startedAt]);
  if (!events.length && !live) return null;
  if (live) return <div className="act-box" role="status" aria-live="polite"><strong>A trabalhar…</strong><Lines events={events} live now={now} /></div>;
  const total = events[events.length - 1]?.t ?? 0;
  return <details className="act-box done"><summary>Atividade ({events.length} passos · {fmt(total)})</summary><Lines events={events} live={false} now={0} /></details>;
}
