import { useState } from "react";
import { ARVORES, arvoreById, percursoTexto } from "../../decisao/arvores";
import { addCalculo } from "./rascunho";
import { Icone } from "../../lib/Icone";

type Passo = { no: string; escolha?: string };

export default function Decisao() {
  const [id, setId] = useState(ARVORES[0].id); const a = arvoreById(id)!;
  const [cam, setCam] = useState<Passo[]>([{ no: a.inicio }]); const [msg, setMsg] = useState("");
  const escolher = (i: number, label: string, vai: string) => setCam([...cam.slice(0, i), { no: cam[i].no, escolha: label }, { no: vai }]);
  const seguir = (i: number, vai: string) => setCam([...cam.slice(0, i + 1), { no: vai }]);
  const mudar = (n: string) => { setId(n); setCam([{ no: arvoreById(n)!.inicio }]); setMsg(""); };
  const txt = () => percursoTexto(a, cam);
  const ultimo = a.nos[cam[cam.length - 1].no];
  return (
    <div className="card dec">
      <h3 style={{ marginTop: 0 }}>Árvores de decisão</h3>
      <p className="hint">Resumos de consulta passo a passo. Confirmar sempre com o protocolo local e o julgamento clínico.</p>
      <div className="calc-chips" role="tablist" aria-label="Árvores">
        {ARVORES.map((x) => <button key={x.id} role="tab" aria-selected={x.id === id} className={`calc-chip ${x.id === id ? "active" : ""}`} onClick={() => mudar(x.id)}><span className="calc-nome">{x.titulo}</span></button>)}
      </div>
      <p className="hint">{a.area}</p>
      <ol className="dec-passos">
        {cam.map((p, i) => { const n = a.nos[p.no]; return (
          <li key={i} className={`dec-no ${n.alerta ? "alerta" : ""}`}>
            <p><strong>{n.texto}</strong></p>
            {n.acoes && <ul>{n.acoes.map((x) => <li key={x}>{x}</li>)}</ul>}
            {n.opcoes && <div className="dec-op">{n.opcoes.map((o) => <button key={o.vai} className={`btn ${p.escolha === o.label ? "primary" : ""}`} onClick={() => escolher(i, o.label, o.vai)}>{o.label}</button>)}</div>}
            {n.seguinte && i === cam.length - 1 && <button className="btn primary" onClick={() => seguir(i, n.seguinte!)}>Seguinte <Icone n="direita" /></button>}
          </li>
        ); })}
      </ol>
      {ultimo.fim && <p className="hint">Fim do percurso.</p>}
      <p className="hint"><strong>Referências:</strong> {a.ref}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={() => setCam([{ no: a.inicio }])}>Recomeçar</button>
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(txt()); setMsg("Copiado ✓"); }}>Copiar percurso</button>
        <button className="btn" onClick={() => { addCalculo(txt()); setMsg("Adicionado ao caso ✓"); }}>Adicionar ao caso atual</button>
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
    </div>
  );
}
