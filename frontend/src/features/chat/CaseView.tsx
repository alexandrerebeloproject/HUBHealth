import Markdown from "../../lib/Markdown";
import { CaseResult } from "../../brain/orchestrator";
import { ENF_TITULOS, ItemT, SECTIONS } from "../../brain/schema";
import { SourceRef } from "../../lib/store";
import { openCitation } from "../../rag/open";

const BADGE: Record<string, string> = { FACTO: "ok", "INFERÊNCIA": "warn", "HIPÓTESE": "" };

function Items({ items }: { items: ItemT[] }) {
  const list = items.filter((i) => i.texto.trim());
  if (!list.length) return <p className="hint">(sem conteúdo)</p>;
  return <ul className="items">{list.map((i, k) => (
    <li key={k}>
      <span className={`badge ${BADGE[i.tipo]}`}>{i.tipo}{i.rebaixado ? " (rebaixado: sem fonte)" : ""}</span>{" "}
      {i.texto}{i.fontes.map((n) => <sup key={n} className="cite"> [F{n}]</sup>)}
      {i.evidencia && <div className="hint">Evidência: {i.evidencia}</div>}
    </li>))}</ul>;
}

export default function CaseView({ r }: { r: CaseResult }) {
  const b = r.blocoB; const v = r.verification;
  const open = (s: SourceRef) => (s.url ? window.open(s.url, "_blank") : openCitation(s.path, s.page).catch(() => {}));
  return (
    <div className="case">
      {b.red_flags.length > 0 && <div className="msg err"><strong>Red flags:</strong> {b.red_flags.join(" · ")}</div>}
      <h4>Bloco A — Reunião clínica multidisciplinar</h4>
      <div className="narr"><Markdown text={r.narrative} /></div>

      <h4>Bloco B — Painel estruturado</h4>
      {SECTIONS.map((s) => <details key={s.key}><summary>{s.titulo}</summary><Items items={b[s.key] as ItemT[]} /></details>)}
      <details><summary>Consultoria clínica</summary>
        <p><strong>Hipótese principal:</strong></p><Items items={[b.consultoria.hipotese_principal]} />
        <p><strong>Alternativas:</strong></p><Items items={b.consultoria.alternativas} />
        {b.consultoria.apoia_contradiz.map((a, k) => <p key={k} className="hint"><strong>{a.hipotese}</strong> — apoia: {a.apoia.join("; ")} · contradiz: {a.contradiz.join("; ")}</p>)}
        {b.consultoria.exames_em_falta.length > 0 && <p><strong>Exames em falta:</strong> {b.consultoria.exames_em_falta.join("; ")}</p>}
        {b.consultoria.vieses.length > 0 && <p><strong>Riscos de erro diagnóstico:</strong> {b.consultoria.vieses.join("; ")}</p>}
      </details>
      <details><summary>Enfermagem avançada</summary>
        {Object.entries(ENF_TITULOS).map(([k, t]) => (b.enfermagem[k]?.length ? <div key={k}><strong>{t}</strong><ul>{b.enfermagem[k].map((x: string, i: number) => <li key={i}>{x}</li>)}</ul></div> : null))}
      </details>
      <details><summary>O que esta evidência significa para ESTE doente</summary><Items items={b.evidencia_para_este_doente} /></details>
      <details open><summary>{`O que provavelmente passaria despercebido`}</summary><Items items={b.passaria_despercebido} /></details>
      <details><summary>Perguntas socráticas e oportunidades de investigação</summary>
        <ul>{b.perguntas_socraticas.map((q, i) => <li key={i}>{q}</li>)}</ul>
        {b.oportunidades_investigacao.length > 0 && <><strong>Oportunidades de investigação</strong><ul>{b.oportunidades_investigacao.map((q, i) => <li key={i}>{q}</li>)}</ul></>}
      </details>
      <details><summary>Debate da equipa</summary>{b.debate.map((d, i) => <p key={i}><strong>{d.papel}:</strong> {d.intervencao}</p>)}</details>
      <details><summary>Factos extraídos e dados em falta</summary>
        <ul>{r.facts.factos.map((f, i) => <li key={i}>{f}</li>)}</ul>
        {r.facts.dados_em_falta.length > 0 && <><strong>Em falta</strong><ul>{r.facts.dados_em_falta.map((f, i) => <li key={i}>{f}</li>)}</ul></>}
      </details>

      <h4>Fontes</h4>
      <div className="sources">{r.sources.length === 0 && <span className="hint">Nenhuma fonte recuperada: tudo é conhecimento geral do modelo.</span>}
        {r.sources.map((s) => <button key={s.n} className="src" onClick={() => open(s)}>[F{s.n}] {s.title.slice(0, 70)}{s.year ? ` (${s.year})` : ""}{s.page ? ` · p.${s.page}` : ""}</button>)}</div>
      <p className="hint">Verificação: {v.rebaixados} afirmações rebaixadas por falta de fonte · {v.fontesRemovidas} citações inexistentes removidas · {v.citacoesNarrativaInvalidas} na narrativa
        {v.seccoesVazias.length > 0 && <> · <span className="badge warn">secções sem conteúdo: {v.seccoesVazias.length}</span></>}
        {v.reexecucoes.length > 0 && <> · reexecutado: {v.reexecucoes.join(", ")}</>}</p>
    </div>
  );
}
