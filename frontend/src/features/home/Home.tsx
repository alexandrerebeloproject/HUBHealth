import LowPolyFigure from "../../theme/LowPolyFigure";
import { MAIN_TABS, SectionId } from "../../layout/nav";

export default function Home({ onGo }: { onGo: (s: SectionId) => void }) {
  return (
    <div className="hero">
      <div>
        <h2>Segundo Cérebro Clínico</h2>
        <p>Consultor clínico, investigador e mentor num só lugar. Escolha uma área para começar.</p>
        <div className="grid">
          {MAIN_TABS.map((t) => (
            <button key={t.id} className="card tile" onClick={() => onGo(t.id)}>
              <h3>{t.label}</h3>
              <p>{t.desc}</p>
            </button>
          ))}
        </div>
      </div>
      <LowPolyFigure />
    </div>
  );
}
