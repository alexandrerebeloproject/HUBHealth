import { useState } from "react";
import EcgBackground from "../theme/EcgBackground";
import Memoria from "../features/memoria/Memoria";
import Simulacao from "../features/simulacao/Simulacao";
import FerramentasCardio from "../features/caso/FerramentasCardio";
import { GERAL_SUBTABS, CARDIO_SUBTABS, CROSS_TABS, MAIN_TABS, SectionId } from "./nav";
import Home from "../features/home/Home";
import Definicoes from "../features/definicoes/Definicoes";
import Chat from "../features/chat/Chat";
import Fontes from "../features/fontes/Fontes";
import NovoCaso from "../features/caso/NovoCaso";
import Calculadoras from "../features/caso/Calculadora";
import Seguranca from "../features/caso/Seguranca";
import Casos from "../features/caso/Casos";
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
            <button key={t.id} className={`nav-btn ${section === t.id ? "active" : ""}`} onClick={() => go(t.id)}>{t.label}<span className="nav-desc">{t.desc}</span></button>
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
          {(section === "cardio" || section === "geral") && (
            <div className="tabs" role="tablist">
              {(section === "cardio" ? CARDIO_SUBTABS : GERAL_SUBTABS).map((s, i) => (
                <button key={s} role="tab" aria-selected={sub === i} className={`tab ${sub === i ? "active" : ""}`} onClick={() => setSub(i)}>{s}</button>
              ))}
            </div>
          )}
          <main className="content">
            {section === "home" && <Home onGo={go} />}
            {section === "definicoes" && <Definicoes />}
            {section === "geral" && sub === 0 && <Chat key="geral" profileId="geral" />}
            {section === "geral" && sub === 1 && <NovoCaso />}
            {section === "geral" && sub === 2 && <Calculadoras />}
            {section === "geral" && sub === 3 && <Seguranca />}
            {section === "dialise" && <><FerramentasCardio sub={0} dialise /><Chat key="dialise" profileId="dialise" /></>}
            {section === "simulacao" && <Simulacao />}
            {section === "cardio" && <><FerramentasCardio sub={sub} /><Chat key={`cardio-${sub}`} profileId={`cardio-${sub}`} /></>}
            {section === "fontes" && <Fontes />}
            {section === "casos" && <Casos />}
            {section === "memoria" && <Memoria />}
          </main>
          <footer className="disclaimer">
            Apoio ao raciocínio clínico; não substitui julgamento profissional nem protocolos da instituição.
          </footer>
        </div>
      </div>
    </>
  );
}
