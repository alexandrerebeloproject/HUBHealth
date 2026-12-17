import { useState } from "react";
import EcgBackground from "../theme/EcgBackground";
import { CARDIO_SUBTABS, CROSS_TABS, MAIN_TABS, SectionId } from "./nav";
import Home from "../features/home/Home";
import Definicoes from "../features/definicoes/Definicoes";
import Chat from "../features/chat/Chat";
import Fontes from "../features/fontes/Fontes";
import Placeholder from "../features/placeholder/Placeholder";

const TITLES: Record<string, string> = Object.fromEntries([
  ...MAIN_TABS.map((t) => [t.id, t.label]),
  ...CROSS_TABS.map((t) => [t.id, t.label]),
]);

export default function Shell() {
  const [section, setSection] = useState<SectionId>("home");
  const [sub, setSub] = useState(0);

  const go = (s: SectionId) => { setSection(s); setSub(0); };

  return (
    <>
      <EcgBackground />
      <div className="shell">
        <nav className="sidebar" aria-label="Navegação principal">
          <div className="brand">Segundo Cérebro Clínico</div>
          <button className={`nav-btn ${section === "home" ? "active" : ""}`} onClick={() => go("home")}>Início</button>
          {MAIN_TABS.map((t) => (
            <button key={t.id} className={`nav-btn ${section === t.id ? "active" : ""}`} onClick={() => go(t.id)}>{t.label}</button>
          ))}
          <div className="nav-sep" />
          {CROSS_TABS.map((t) => (
            <button key={t.id} className={`nav-btn ${section === t.id ? "active" : ""}`} onClick={() => go(t.id)}>{t.label}</button>
          ))}
        </nav>
        <div className="main">
          <header className="topbar">
            <h1>{section === "home" ? "Início" : TITLES[section]}</h1>
          </header>
          {section === "cardio" && (
            <div className="tabs" role="tablist">
              {CARDIO_SUBTABS.map((s, i) => (
                <button key={s} role="tab" aria-selected={sub === i} className={`tab ${sub === i ? "active" : ""}`} onClick={() => setSub(i)}>{s}</button>
              ))}
            </div>
          )}
          <main className="content">
            {section === "home" && <Home onGo={go} />}
            {section === "definicoes" && <Definicoes />}
            {["geral", "dialise", "simulacao"].includes(section) && <Chat key={section} profileId={section} />}
            {section === "cardio" && <Chat key={`cardio-${sub}`} profileId={`cardio-${sub}`} />}
            {section === "fontes" && <Fontes />}
            {["casos", "memoria"].includes(section) && <Placeholder title={TITLES[section]} />}
          </main>
          <footer className="disclaimer">
            Apoio ao raciocínio clínico; não substitui julgamento profissional nem protocolos da instituição.
          </footer>
        </div>
      </div>
    </>
  );
}
