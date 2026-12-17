import { CROSS_TABS, MAIN_TABS, SectionId } from "../../layout/nav";

const TILES: { id: SectionId; label: string; desc: string }[] = [
  ...MAIN_TABS,
  { id: "casos", label: "Casos", desc: "Casos guardados" },
  { id: "memoria", label: "Memória", desc: "Notas, grafo e exportação" },
  { id: "fontes", label: "Fontes & Pasta Local", desc: "Biblioteca e fontes externas" },
  { id: "definicoes", label: "Definições", desc: "IA, chaves e pasta" },
];
void CROSS_TABS;

export default function Home({ onGo }: { onGo: (s: SectionId) => void }) {
  return (
    <div className="home">
      <section className="banner" aria-label="HUBHEALTH">
        <div className="banner-txt">
          <p className="kicker">Consultor clínico · investigador · mentor</p>
          <h2><span>HUB</span>HEALTH</h2>
          <p>Segundo Cérebro Clínico num só lugar.</p>
          <button className="banner-down" aria-label="Ver áreas" onClick={() => document.getElementById("hex-areas")?.scrollIntoView({ behavior: "smooth" })}>⌄</button>
        </div>
      </section>
      <section id="hex-areas" className="hexwrap" aria-label="Áreas">
        <div className="hexrow">
          {TILES.map((t, i) => (
            <button key={t.id} className={`hex hx${i % 6} ${i % 2 ? "dn" : ""}`} onClick={() => onGo(t.id)} aria-label={`${t.label}: ${t.desc}`}>
              <span className="hex-in">
                <b>{t.label}</b>
                <small>{t.desc}</small>
                <i>SABER MAIS</i>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
