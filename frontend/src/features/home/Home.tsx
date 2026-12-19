import { MAIN_TABS, SectionId } from "../../layout/nav";
import PainelHoje from "./PainelHoje";

const TILES: { id: SectionId; label: string; desc: string }[] = [
  ...MAIN_TABS,
  { id: "casos", label: "Casos", desc: "Casos guardados" },
  { id: "memoria", label: "Memória", desc: "Notas e exportação" },
  { id: "evidencia", label: "Evidência", desc: "Referências, leitura crítica, revisões" },
  { id: "turno", label: "Turno & Notas", desc: "Linha temporal, SOAP/SBAR, turno" },
  { id: "formacao", label: "Formação", desc: "Flashcards, casos, competências" },
  { id: "biblioteca", label: "Biblioteca 3D & Vídeos", desc: "Anatomia, fisiologia, intervenções" },
  { id: "fontes", label: "Fontes & Pasta Local", desc: "Biblioteca e fontes" },
  { id: "definicoes", label: "Definições", desc: "IA, chaves e pasta" },
];
const POR_LINHA = 3;
const ROWS = Array.from({ length: Math.ceil(TILES.length / POR_LINHA) }, (_, i) => TILES.slice(i * POR_LINHA, (i + 1) * POR_LINHA));

export default function Home({ onGo }: { onGo: (s: SectionId) => void }) {
  return (
    <div className="hm" aria-label="HUBHEALTH">
      <nav className="hm-hexes" aria-label="Áreas">
        {ROWS.map((row, r) => (
          <div className={`hm-row ${r % 2 ? "odd" : ""}`} key={r}>
            {row.map((t) => (
              <button key={t.id} className="hm-hex" onClick={() => onGo(t.id)} aria-label={`${t.label}: ${t.desc}`}>
                <span><b>{t.label}</b><small>{t.desc}</small></span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <PainelHoje />
      <h2 className="hm-title"><span>HUB</span>HEALTH</h2>
    </div>
  );
}
