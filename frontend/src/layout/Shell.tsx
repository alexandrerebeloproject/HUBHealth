import { lazy, Suspense, useEffect, useState } from "react";
import EcgBackground from "../theme/EcgBackground";
import Home from "../features/home/Home";
import { CROSS_TABS, MAIN_TABS, SectionId, SUBTABS } from "./nav";
import { irPara, lerRota } from "./rota";
import Pesquisa from "./Pesquisa";
import Atualizacao from "./Atualizacao";
import ComFerramentas from "./ComFerramentas";
import { Icone } from "../lib/Icone";

// Cada secção só é descarregada quando é aberta (a app abre mais depressa).
const Memoria = lazy(() => import("../features/memoria/Memoria"));
const Simulacao = lazy(() => import("../features/simulacao/Simulacao"));
const FerramentasCardio = lazy(() => import("../features/caso/FerramentasCardio"));
const Biblioteca = lazy(() => import("../features/biblioteca/Biblioteca"));
const Definicoes = lazy(() => import("../features/definicoes/Definicoes"));
const Chat = lazy(() => import("../features/chat/Chat"));
const Fontes = lazy(() => import("../features/fontes/Fontes"));
const NovoCaso = lazy(() => import("../features/caso/NovoCaso"));
const Calculadoras = lazy(() => import("../features/caso/Calculadora"));
const Seguranca = lazy(() => import("../features/caso/Seguranca"));
const Decisao = lazy(() => import("../features/caso/Decisao"));
const Farmacos = lazy(() => import("../features/caso/Farmacos"));
const Casos = lazy(() => import("../features/caso/Casos"));
const Evidencia = lazy(() => import("../features/evidencia/Evidencia"));
const Turno = lazy(() => import("../features/turno/Turno"));
const Formacao = lazy(() => import("../features/formacao/Formacao"));

const TODAS = [...MAIN_TABS, ...CROSS_TABS];

export default function Shell() {
  const [rota, setRota] = useState(() => lerRota(location.hash));
  const [menu, setMenu] = useState(false); const [pk, setPk] = useState(false);
  const { section, sub } = rota;

  useEffect(() => {
    const h = () => { setRota(lerRota(location.hash)); setMenu(false); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPk((x) => !x); return; }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === "0") { e.preventDefault(); irPara({ section: "home", sub: 0 }); return; }
        const n = Number(e.key); if (n >= 1 && n <= 9 && TODAS[n - 1]) { e.preventDefault(); irPara({ section: TODAS[n - 1].id, sub: 0 }); }
      }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => {
    const t = section === "home" ? "" : TODAS.find((x) => x.id === section)?.label ?? "";
    document.title = t ? `${t} · HUBHealth` : "HUBHealth";
  }, [section]);

  const go = (s: SectionId) => irPara({ section: s, sub: 0 });
  const setSub = (i: number) => irPara({ section, sub: i });
  const atual = TODAS.find((t) => t.id === section);

  return (
    <>
      <EcgBackground />
      <Atualizacao />
      <Pesquisa aberta={pk} fechar={() => setPk(false)} />
      <div className="shell">
        <div className="main">
          {section !== "home" && (
            <header className="topbar">
              <button className="brand-btn" onClick={() => go("home")} aria-label="Início" title="Início (Alt+0)"><Icone n="hex" /> HUBHEALTH</button>
              <button className="menu-btn" aria-expanded={menu} aria-controls="hexnav" onClick={() => setMenu(!menu)}><Icone n="menu" /> <span>{atual?.label}</span></button>
              <nav id="hexnav" className={`hexnav ${menu ? "aberto" : ""}`} aria-label="Áreas">
                {TODAS.map((t, i) => (
                  <button key={t.id} className={`hexchip ${section === t.id ? "active" : ""}`} onClick={() => go(t.id)} aria-current={section === t.id ? "page" : undefined} title={`${t.label} (Alt+${i + 1})`} aria-label={t.label}><span>{t.curto ?? t.label}</span></button>
                ))}
              </nav>
              <button className="pk-btn" onClick={() => setPk(true)} title="Pesquisa global (Ctrl+K)" aria-label="Pesquisa global"><Icone n="procurar" /> <span>Procurar</span> <kbd>Ctrl K</kbd></button>
            </header>
          )}
          {SUBTABS[section] && (
            <div className="tabs" role="tablist">
              {SUBTABS[section]!.map((s, i) => (
                <button key={s} role="tab" aria-selected={sub === i} className={`tab ${sub === i ? "active" : ""}`} onClick={() => setSub(i)}>{s}</button>
              ))}
            </div>
          )}
          <main className={`content ${section === "home" ? "home-content" : section === "simulacao" ? "" : "stage"}`}>
            <Suspense fallback={<p className="hint" style={{ padding: 20 }}>A carregar…</p>}>
              {section === "home" && <Home onGo={go} />}
              {section === "definicoes" && <Definicoes />}
              {section === "geral" && sub === 0 && <Chat key="geral" profileId="geral" />}
              {section === "geral" && sub === 1 && <NovoCaso />}
              {section === "geral" && sub === 2 && <Calculadoras />}
              {section === "geral" && sub === 3 && <Decisao />}
              {section === "geral" && sub === 4 && <Farmacos />}
              {section === "geral" && sub === 5 && <Seguranca />}
              {section === "dialise" && <ComFerramentas ferramentas={<FerramentasCardio sub={0} dialise />} chat={<Chat key="dialise" profileId="dialise" />} />}
              {section === "simulacao" && <Simulacao />}
              {section === "cardio" && <ComFerramentas ferramentas={<FerramentasCardio key={sub} sub={sub} />} chat={<Chat key={`cardio-${sub}`} profileId={`cardio-${sub}`} />} />}
              {section === "fontes" && <Fontes />}
              {section === "casos" && <Casos />}
              {section === "memoria" && <Memoria />}
              {section === "evidencia" && <Evidencia sub={sub} />}
              {section === "turno" && <Turno sub={sub} />}
              {section === "formacao" && <Formacao sub={sub} />}
              {section === "biblioteca" && <Biblioteca />}
            </Suspense>
          </main>
          <footer className="disclaimer">
            Apoio ao raciocínio clínico; não substitui julgamento profissional nem protocolos da instituição.
          </footer>
        </div>
      </div>
    </>
  );
}
