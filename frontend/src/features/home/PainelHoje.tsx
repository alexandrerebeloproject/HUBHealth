import { useEffect, useState } from "react";
import { devidos, listarCartoes } from "../../formacao/flashcards";
import { totalNovos } from "../../evidencia/alertas";
import { devidas, listarCamas } from "../../turno/turno";
import { Conversation, listAllConversations } from "../../lib/store";
import { pedirAbrir } from "../../lib/pedido";
import { fazerRota, rotaDoPerfil } from "../../layout/rota";

/** Painel discreto na página inicial: o que está pendente hoje + últimas conversas. Só lê dados locais. */
export default function PainelHoje() {
  const [convs, setConvs] = useState<Conversation[]>([]);
  useEffect(() => { listAllConversations().then((l) => setConvs(l.sort((a, b) => b.updated - a.updated).slice(0, 3))).catch(() => {}); }, []);
  const fc = devidos(listarCartoes()).length; const al = totalNovos(); const tf = devidas(listarCamas(), new Date()).length;
  const itens = [
    fc > 0 && { t: `${fc} flashcard${fc > 1 ? "s" : ""} para rever`, h: "#/formacao" },
    al > 0 && { t: `${al} artigo${al > 1 ? "s" : ""} novo${al > 1 ? "s" : ""} nos alertas`, h: "#/evidencia/4" },
    tf > 0 && { t: `${tf} tarefa${tf > 1 ? "s" : ""} do turno a vencer`, h: "#/turno/2" },
  ].filter(Boolean) as { t: string; h: string }[];
  if (!itens.length && !convs.length) return null;
  return (
    <aside className="hm-painel" aria-label="Hoje">
      {itens.length > 0 && <><h3>Hoje</h3><ul>{itens.map((i) => <li key={i.h}><a href={i.h}>{i.t} ›</a></li>)}</ul></>}
      {convs.length > 0 && <><h3>Continuar</h3><ul>{convs.map((c) => <li key={c.id}><a href={fazerRota(rotaDoPerfil(c.profile))} onClick={() => setTimeout(() => pedirAbrir("conversa", c.id), 0)}>{c.title.slice(0, 48)}</a></li>)}</ul></>}
      <p className="hint"><kbd>Ctrl K</kbd> procurar em tudo</p>
    </aside>
  );
}
