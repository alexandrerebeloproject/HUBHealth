import { useState } from "react";
import Markdown from "../../lib/Markdown";
import { saveConversation } from "../../lib/store";
import { descodificarPartilha } from "../../lib/partilha";
import { fazerRota, rotaDoPerfil } from "../../layout/rota";
import { Icone } from "../../lib/Icone";

/** Vista só de leitura de uma conversa recebida por ligação. */
export default function PartilhaVista({ cod }: { cod: string }) {
  const p = descodificarPartilha(cod); const [ok, setOk] = useState(false);
  if (!p) return <div className="partilha card"><h2>Ligação inválida</h2><p>Esta ligação de partilha está incompleta ou corrompida. Peça uma nova a quem a enviou.</p><a href="#/">Ir para o início</a></div>;
  const importar = async () => {
    await saveConversation({ id: crypto.randomUUID(), profile: p.perfil, title: `${p.titulo} (partilhada)`, updated: Date.now(), messages: p.msgs.map((m) => ({ role: m.r === "u" ? "user" : "assistant", content: m.c, ...(m.f ? { sources: m.f.map((f) => ({ n: f.n, title: f.t, year: f.y, page: null, path: "", doi: null, type: "partilhada", url: f.u, origin: "externa" as const })) } : {}) })) });
    setOk(true); location.hash = fazerRota(rotaDoPerfil(p.perfil));
  };
  return (
    <div className="partilha">
      <div className="card">
        <p className="hint"><Icone n="hex" /> HUBHEALTH · Conversa partilhada (só leitura). O conteúdo veio dentro da ligação; não foi guardado em nenhum servidor. Apoio ao raciocínio clínico; não substitui julgamento profissional.</p>
        <h2 style={{ margin: "4px 0" }}>{p.titulo}</h2>
        <button className="btn primary" disabled={ok} onClick={importar}>Importar para as minhas conversas</button> <a className="btn" href="#/">Abrir o HUBHealth</a>
      </div>
      {p.msgs.map((m, i) => (
        <div key={i} className={`card msg-p ${m.r === "u" ? "u" : "a"}`}>
          <p className="hint">{m.r === "u" ? "Pergunta" : "Resposta"}</p>
          {m.r === "a" ? <Markdown text={m.c} /> : <p style={{ whiteSpace: "pre-wrap" }}>{m.c}</p>}
          {m.f && <p className="hint">Fontes: {m.f.map((f) => `[F${f.n}] ${f.t}${f.y ? ` (${f.y})` : ""}`).join(" · ")}</p>}
        </div>
      ))}
    </div>
  );
}
