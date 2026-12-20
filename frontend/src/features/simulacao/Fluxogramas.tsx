import { useState } from "react";
import { FLUXOGRAMAS, Bloco, Fluxo, fluxoMd } from "../../sim/fluxogramas";
import { imprimir } from "../../memoria/pdf";
import { Icone } from "../../lib/Icone";

const GRUPOS: Fluxo["grupo"][] = ["SBV / DAE", "SAV", "Ritmos", "Pós-ROSC"];
const peso = (bs: Bloco[]): number => bs.reduce((n, b) => n + (b.k === "decisao" ? 1 + Math.max(peso(b.sim.b), peso(b.nao.b)) + Math.min(peso(b.sim.b), peso(b.nao.b)) : b.k === "grelha" ? 3 : 1), 0);

function No({ b }: { b: Exclude<Bloco, { k: "decisao" } | { k: "grelha" }> }) {
  if (b.k === "volta") return <div className="fx-no fx-volta"><Icone n="regenerar" /> {b.t}</div>;
  return <div className={`fx-no fx-${b.k}`}><strong>{b.t}</strong>{b.d && <span>{b.d}</span>}</div>;
}
const Seta = () => <div className="fx-seta" aria-hidden />;

function Coluna({ blocos }: { blocos: Bloco[] }) {
  return (
    <div className="fx-col">
      {blocos.map((b, i) => (
        <div key={i} className="fx-item">
          {i > 0 && <Seta />}
          {b.k === "decisao" ? (
            <div className="fx-dec">
              <div className="fx-no fx-decisao"><strong>{b.t}</strong></div>
              <div className="fx-ramos">
                {[b.sim, b.nao].map((r, j) => (
                  <div key={j} className={`fx-ramo ${j === 0 ? "e" : "d"}`} style={{ flex: Math.max(1, Math.min(3, peso(r.b))) }}>
                    <span className={`fx-rot ${/^Sim/.test(r.r) ? "sim" : /^Não/.test(r.r) ? "nao" : "ne"}`}>{r.r}</span>
                    <Coluna blocos={r.b} />
                  </div>
                ))}
              </div>
            </div>
          ) : b.k === "grelha" ? (
            <div className="fx-grelha">{b.itens.map((it) => <div key={it.t} className="fx-no fx-acao"><strong>{it.t}</strong><span>{it.d}</span></div>)}</div>
          ) : <No b={b} />}
        </div>
      ))}
    </div>
  );
}

export default function Fluxogramas() {
  const [id, setId] = useState(FLUXOGRAMAS[0].id); const f = FLUXOGRAMAS.find((x) => x.id === id)!;
  return (
    <div className="fx">
      <div className="card fx-menu" role="tablist" aria-label="Algoritmos">
        {GRUPOS.map((g) => (
          <div key={g} className="fx-grupo"><span className="fx-g-nome">{g}</span>
            {FLUXOGRAMAS.filter((x) => x.grupo === g).map((x) => <button key={x.id} role="tab" aria-selected={id === x.id} className={`fx-chip ${id === x.id ? "ativo" : ""}`} onClick={() => setId(x.id)}>{x.curto}</button>)}
          </div>
        ))}
      </div>
      <div className="card fx-pagina">
        <div className="fx-topo">
          <h2>{f.titulo}</h2>
          <button className="ci-btn" onClick={() => imprimir(f.titulo, fluxoMd(f))}><Icone n="imprimir" /> Imprimir / PDF</button>
        </div>
        <div className="fx-legenda" aria-hidden>
          <span className="fx-l chocavel">Chocável</span><span className="fx-l naochoc">Não chocável</span><span className="fx-l farmaco">Fármaco</span><span className="fx-l decisao">Decisão</span><span className="fx-l alerta">Atenção</span>
        </div>
        <div className="fx-quadro"><Coluna blocos={f.blocos} /></div>
        <div className="fx-chave"><h3>Pontos-chave</h3><ul>{f.chave.map((c) => <li key={c}>{c}</li>)}</ul></div>
        {f.nota && <p className="hint">{f.nota}</p>}
        <p className="hint">Resumo de consulta rápida em português, baseado nas ERC Guidelines 2025 sempre que indicado (o ERC publica em inglês; este texto é um resumo próprio). Não substitui as guidelines em vigor nem o protocolo local.</p>
      </div>
    </div>
  );
}
