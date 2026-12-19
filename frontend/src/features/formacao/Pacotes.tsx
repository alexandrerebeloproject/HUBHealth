import { useState } from "react";
import { baixar, nomeFicheiro } from "../../lib/baixar";
import { proprias } from "../../quiz/registo";
import { baralhos, listarCartoes } from "../../formacao/flashcards";
import { apagarCaso, casosGuardados, criarPacote, importarPacote, lerPacote } from "../../formacao/pacotes";
import { useArmazem } from "../evidencia/usar";
import { Icone } from "../../lib/Icone";

export default function Pacotes() {
  const cartoes = useArmazem(listarCartoes); const casos = useArmazem(casosGuardados); const bs = baralhos(cartoes); const nq = proprias().length;
  const [titulo, setTitulo] = useState(""); const [autor, setAutor] = useState(""); const [selB, setSelB] = useState<string[]>([]); const [selC, setSelC] = useState<string[]>([]); const [comQ, setComQ] = useState(false);
  const [msg, setMsg] = useState("");
  const alt = (l: string[], set: (x: string[]) => void, v: string) => set(l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  const exportar = () => { const p = criarPacote(titulo.trim() || "Pacote de formação", autor.trim(), { baralhos: selB, perguntas: comQ, casos: selC }); baixar(`${nomeFicheiro(p.titulo)}.hubhealth.json`, JSON.stringify(p, null, 1), "application/json"); setMsg(`Exportado: ${p.cartoes.length} cartões, ${p.perguntas.length} perguntas, ${p.casos.length} casos.`); };
  const importarF = async (f: File) => {
    const r = lerPacote(await f.text()); if (!r.ok) { setMsg(r.erro); return; }
    if (!window.confirm(`Importar «${r.p.titulo}»${r.p.autor ? ` de ${r.p.autor}` : ""}? ${r.p.cartoes.length} cartões, ${r.p.perguntas.length} perguntas, ${r.casos.length} casos.`)) return;
    const n = importarPacote(r.p, r.casos); setMsg(`Importado: ${n.cartoes} cartões novos, ${n.perguntas} perguntas novas, ${n.casos} casos.`);
  };
  return (
    <div className="ev">
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Pacotes de formação</h3>
        <p className="hint">Junte baralhos de flashcards, as suas perguntas de quiz e casos interativos guardados num ficheiro para enviar a colegas ou formandos. Quem recebe importa aqui. Não inclua dados de doentes.</p>
        <label className="btn"><Icone n="importar" /> Importar pacote (.json)<input type="file" accept=".json,application/json" hidden onChange={(e) => { if (e.target.files?.[0]) importarF(e.target.files[0]); e.target.value = ""; }} /></label>
        {msg && <p className="hint" role="status">{msg}</p>}
      </div>
      <div className="card">
        <h4 style={{ marginTop: 0 }}>Criar pacote</h4>
        <div className="ev-barra"><input className="search" style={{ flex: 1 }} aria-label="Título do pacote" placeholder="Título (ex.: Curso SAV — turma de março)" value={titulo} onChange={(e) => setTitulo(e.target.value)} /><input className="search" aria-label="Autor" placeholder="Autor (opcional)" value={autor} onChange={(e) => setAutor(e.target.value)} /></div>
        <p className="hint">Baralhos de flashcards</p>
        <div className="calc-chips">{bs.length ? bs.map((b) => <label key={b} className={`calc-chip ${selB.includes(b) ? "active" : ""}`}><input type="checkbox" checked={selB.includes(b)} onChange={() => alt(selB, setSelB, b)} /> <span className="calc-nome">{b} ({cartoes.filter((c) => c.baralho === b).length})</span></label>) : <span className="hint">Sem baralhos.</span>}</div>
        <label className="hint"><input type="checkbox" checked={comQ} disabled={!nq} onChange={(e) => setComQ(e.target.checked)} /> Incluir as minhas {nq} perguntas de quiz</label>
        <p className="hint">Casos interativos guardados (use «Guardar caso» no fim de um caso)</p>
        <div className="calc-chips">{casos.length ? casos.map((c) => <span key={c.titulo} className={`calc-chip ${selC.includes(c.titulo) ? "active" : ""}`}><label><input type="checkbox" checked={selC.includes(c.titulo)} onChange={() => alt(selC, setSelC, c.titulo)} /> <span className="calc-nome">{c.titulo}</span></label><button className="calc-fav" aria-label={`Apagar caso ${c.titulo}`} onClick={() => apagarCaso(c.titulo)}>×</button></span>) : <span className="hint">Sem casos guardados.</span>}</div>
        <button className="btn primary" disabled={!selB.length && !comQ && !selC.length} onClick={exportar}><Icone n="descarregar" /> Exportar pacote</button>
      </div>
    </div>
  );
}
