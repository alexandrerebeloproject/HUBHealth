import { useEffect, useRef, useState } from "react";
import Galeria from "../imagens/Galeria";
import { Termos, doDicionario } from "../../imagens/termos";

const TEMAS = ["Taquicardia ventricular ECG", "Fibrilhação auricular ECG", "Flutter auricular ECG", "Bloqueio AV completo ECG", "Enfarte com supradesnivelamento ECG", "Hipercaliemia ECG", "Tamponamento cardíaco ecocardiograma", "Edema pulmonar radiografia", "Pneumotórax radiografia", "Coronariografia", "Pacemaker radiografia", "Fístula arteriovenosa de diálise"];

/** Banco de exemplos: a mesma pesquisa do chat, sem precisar de conversa. */
export default function Imagens() {
  const [t, setT] = useState<Termos | null>(null); const gal = useRef<HTMLDivElement>(null);
  useEffect(() => { if (t) gal.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [t]);
  return <div className="card">
    <p className="hint" style={{ marginTop: 0 }}>Procura exemplos nas figuras dos seus PDFs, nas imagens da sua pasta e na Wikimedia Commons (licença livre). Para juntar os seus exemplos, guarde imagens desidentificadas na pasta de artigos, com um nome que diga o que mostram.</p>
    <div className="gal-temas">{TEMAS.map((x) => <button key={x} type="button" className="ci-btn" aria-pressed={!!t && t.en === doDicionario(x)?.en} onClick={() => setT(doDicionario(x))}>{x}</button>)}</div>
    <div ref={gal} style={{ scrollMarginTop: 12 }}><Galeria key={t?.en ?? "livre"} valor={{ termos: t, auto: !!t }} /></div>
  </div>;
}
