import { MAIN_TABS, SectionId } from "../../layout/nav";

export default function Home({ onGo }: { onGo: (s: SectionId) => void }) {
  return (
    <div className="home">
      <section className="banner" aria-label="HUBHEALTH">
        <div className="banner-txt">
          <h2>HUBHEALTH</h2>
          <p>Segundo Cérebro Clínico: consultor, investigador e mentor num só lugar.</p>
        </div>
      </section>
      <div className="grid">
        {MAIN_TABS.map((t) => (
          <button key={t.id} className="card tile" onClick={() => onGo(t.id)}>
            <h3>{t.label}</h3>
            <p>{t.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
