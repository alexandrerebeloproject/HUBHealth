import { ReactNode, useState } from "react";
import { Icone } from "../lib/Icone";

const K = "scc.ferramentas.aberto";
/** Ferramentas (calculadoras, ECG, análise de ficheiros) num painel lateral recolhível, ao lado do chat.
 *  Os dois ficam sempre montados: as ferramentas enviam anexos e texto para o chat por eventos. */
export default function ComFerramentas({ ferramentas, chat }: { ferramentas: ReactNode; chat: ReactNode }) {
  const [aberto, setAberto0] = useState(() => localStorage.getItem(K) !== "0" && window.innerWidth > 900);
  const setAberto = (v: boolean) => { setAberto0(v); localStorage.setItem(K, v ? "1" : "0"); };
  return (
    <div className={`cf ${aberto ? "aberto" : "fechado"}`}>
      <aside className="cf-painel" aria-label="Ferramentas" hidden={!aberto}>{ferramentas}</aside>
      <div className="cf-chat">
        <button className="cf-toggle" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? <><Icone n="esquerda" /> Esconder ferramentas</> : <><Icone n="ferramentas" /> Ferramentas e calculadoras <Icone n="direita" /></>}</button>
        {chat}
      </div>
    </div>
  );
}
