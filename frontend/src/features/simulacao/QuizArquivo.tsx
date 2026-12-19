import { useEffect, useState } from "react";
import { CATS, Cat, Questao } from "../../quiz/banco";
import { codificar, lerCodigos, ligacao } from "../../quiz/gerar";
import { apagarResultados, estatisticas, juntarResultados, proprias, Registo, registarNovos, resultados } from "../../quiz/registo";
import { adotarOrfaos, apagarQuiz, bancoDoQuiz, chaveQuiz, editarPergunta, EventoQuiz, guardarQuiz, listarQuizzes, perguntasDoQuiz, QuizGuardado, registarEvento, removerPergunta, resultadosDoQuiz } from "../../quiz/quizzes";
import { baixar, nomeFicheiro } from "../../lib/baixar";
import { Icone } from "../../lib/Icone";

const useQuizLS = () => { const [, f] = useState(0); useEffect(() => { const h = () => f((x) => x + 1); window.addEventListener("scc-quiz", h); return () => window.removeEventListener("scc-quiz", h); }, []); };
const data = (t: number) => new Date(t).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
const dataHora = (t: number) => new Date(t).toLocaleString("pt-PT", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const certas = (r: Registo) => r.k.split("").filter((x) => x === "1").length;
const pct = (r: Registo) => (r.k.length ? Math.round((certas(r) / r.k.length) * 100) : 0);

/** Cola mensagens com códigos HHQ1: regista uma vez e ficam guardados, cada um no cartão do seu quiz. */
function RegistarCodigos({ compacto }: { compacto?: boolean }) {
  const [txt, setTxt] = useState(""); const [msg, setMsg] = useState("");
  const registar = () => {
    const l = lerCodigos(txt); const novos = registarNovos(l); adotarOrfaos();
    const por = new Map<string, string[]>(); for (const r of novos) { const k = chaveQuiz(r.t, r.s); por.set(k, [...(por.get(k) ?? []), r.n]); }
    for (const [k, nomes] of por) registarEvento(k, "resultados", `${nomes.length} resultado(s) registado(s): ${nomes.join(", ")}`);
    setMsg(l.length ? `${novos.length} resultado(s) novo(s) registado(s)${l.length > novos.length ? ` (${l.length - novos.length} repetido(s) ignorado(s))` : ""}.` : "Não encontrei nenhum código HHQ1 no texto colado.");
    if (novos.length) setTxt("");
  };
  return (
    <div className={compacto ? "" : "card"}>
      {!compacto && <h3 style={{ marginTop: 0 }}>Registar resultados recebidos</h3>}
      <p className="hint">Cole uma ou várias mensagens dos participantes (WhatsApp/email). Cada resultado é registado <strong>uma só vez</strong>, fica guardado e aparece no cartão do quiz respetivo; não precisa de o colar de novo.</p>
      <textarea className="search" rows={compacto ? 3 : 4} style={{ width: "100%", boxSizing: "border-box" }} value={txt} placeholder="Cole aqui as mensagens recebidas…" onChange={(e) => setTxt(e.target.value)} />
      <p><button className="btn" disabled={!txt.trim()} onClick={registar}>Registar resultados</button> {msg && <span className="hint" role="status">{msg}</span>}</p>
    </div>
  );
}

export default function QuizArquivo() {
  useQuizLS(); const [aberto, setAberto] = useState<string | null>(null); const [msg, setMsg] = useState("");
  useEffect(() => { adotarOrfaos(); }, []);
  const lista = listarQuizzes().sort((a, b) => b.criado - a.criado); const regs = resultados();
  const q = aberto ? lista.find((x) => x.id === aberto) : null;
  if (q) return <Detalhe q={q} voltar={() => setAberto(null)} />;
  const exportar = () => baixar(`quizzes-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ versao: 1, quizzes: listarQuizzes(), resultados: resultados(), proprias: proprias() }, null, 1), "application/json");
  const importar = async (f: File) => {
    try {
      const o = JSON.parse(await f.text()); if (!Array.isArray(o.quizzes) || !Array.isArray(o.resultados)) throw new Error("Ficheiro inválido.");
      const atuais = listarQuizzes(); const ids = new Set(atuais.map((x) => x.id)); const novosQ = (o.quizzes as QuizGuardado[]).filter((x) => x?.id && x.cfg && !ids.has(x.id));
      localStorage.setItem("scc.quiz.lista.v1", JSON.stringify([...atuais, ...novosQ]));
      const nr = juntarResultados(o.resultados); adotarOrfaos(); window.dispatchEvent(new Event("scc-quiz"));
      setMsg(`Importado: ${novosQ.length} quiz(zes) e ${nr} resultado(s) novos.`);
    } catch (e: any) { setMsg(e.message ?? "Erro ao importar."); }
  };
  return (
    <div className="qz">
      <RegistarCodigos />
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Os meus quizzes</h3>
        <p className="hint">Cada quiz fica aqui quando copia, partilha ou descarrega a ligação em «Criar e enviar». Clique num cartão para ver e editar as perguntas, os resultados de quem respondeu e o histórico. Tudo fica guardado neste browser; cada browser/endereço tem o seu próprio arquivo — para levar para outro computador use a cópia de segurança.</p>
        <div className="ev-barra"><button className="ci-btn" onClick={exportar} disabled={!lista.length}><Icone n="descarregar" /> Cópia de segurança</button><label className="ci-btn" style={{ cursor: "pointer" }}><Icone n="importar" /> Restaurar cópia<input type="file" hidden accept="application/json,.json" onChange={(e) => { if (e.target.files?.[0]) importar(e.target.files[0]); e.target.value = ""; }} /></label>{msg && <span className="hint" role="status">{msg}</span>}</div>
        {!lista.length && <p className="hint">Ainda não há quizzes. Crie um em «Criar e enviar» e copie ou partilhe a ligação.</p>}
        <div className="qz-grid">{lista.map((x) => {
          const rs = resultadosDoQuiz(x, regs); const media = rs.length ? Math.round(rs.reduce((a, r) => a + pct(r), 0) / rs.length) : null;
          const ult = rs.length ? Math.max(...rs.map((r) => r.recebido)) : null;
          return (
            <button key={x.id} className="qz-card glass" onClick={() => setAberto(x.id)} aria-label={`Abrir quiz ${x.cfg.titulo} de ${data(x.criado)}`}>
              <span className="qz-data">{data(x.criado)}</span>
              <b>{x.cfg.titulo}</b>
              <span className="qz-meta">{x.cfg.ids.length} perguntas · {rs.length} participante{rs.length === 1 ? "" : "s"}{media !== null ? ` · média ${media}%` : ""}</span>
              {ult && <span className="hint">Último resultado: {dataHora(ult)}</span>}
              <i>ABRIR <Icone n="direita" /></i>
            </button>
          );
        })}</div>
      </div>
    </div>
  );
}

const TABS = ["Perguntas", "Resultados", "Histórico"] as const;
function Detalhe({ q, voltar }: { q: QuizGuardado; voltar: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Perguntas"); const [msg, setMsg] = useState("");
  const rs = resultadosDoQuiz(q); const link = ligacao(q.cfg, window.location.href);
  const copiar = async () => { try { await navigator.clipboard.writeText(link); guardarQuiz(q.cfg, "Ligação copiada"); setMsg("Ligação copiada ✓"); } catch { window.prompt("Copie a ligação:", link); } };
  return (
    <div className="qz">
      <div className="card">
        <button className="ci-btn" onClick={voltar}><Icone n="esquerda" /> Todos os quizzes</button>
        <h2 style={{ margin: "8px 0 2px" }}>{q.cfg.titulo}</h2>
        <p className="hint">Criado a {dataHora(q.criado)} · {q.cfg.ids.length} perguntas · {rs.length} participante(s) · conjunto {q.cfg.seed}{q.cfg.mostrar ? " · mostra respostas no fim" : ""}</p>
        <div className="ev-barra">
          <button className="btn" onClick={copiar}><Icone n="ligacao" /> Copiar ligação</button>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(`${q.cfg.titulo} (${q.cfg.ids.length} questões). Abra a ligação, responda e envie o resultado no fim:\n${link}`)}`} target="_blank" rel="noreferrer" onClick={() => guardarQuiz(q.cfg, "Partilhado por WhatsApp")}>Partilhar por WhatsApp</a>
          <button className="btn" onClick={() => window.open(link, "_blank")}>Pré-visualizar</button>
          <button className="btn" onClick={() => { if (window.confirm(`Apagar o quiz «${q.cfg.titulo}» do arquivo? (os resultados registados mantêm-se e voltam a aparecer como cartão)`)) { apagarQuiz(q.id); voltar(); } }}>Apagar quiz</button>
          {msg && <span className="hint" role="status">{msg}</span>}
        </div>
      </div>
      <div className="tabs" role="tablist" style={{ padding: 0, margin: "10px 0" }}>{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>{t}{t === "Resultados" ? ` (${rs.length})` : t === "Histórico" ? ` (${q.historico.length})` : ""}</button>)}</div>
      {tab === "Perguntas" && <Perguntas q={q} />}
      {tab === "Resultados" && <Resultados q={q} rs={rs} />}
      {tab === "Histórico" && <Historico q={q} rs={rs} />}
    </div>
  );
}

function Perguntas({ q }: { q: QuizGuardado }) {
  const ps = perguntasDoQuiz(q); const [ed, setEd] = useState<number | null>(null);
  return (
    <div className="card">
      <p className="hint">Pode corrigir o enunciado, a resposta certa, as opções erradas e a explicação. Depois de editar, <strong>envie a nova ligação</strong> (Copiar ligação): quem já respondeu mantém o resultado; os novos participantes veem a versão editada. As alterações ficam no histórico.</p>
      <ol className="qz-perg">{ps.map((p) => (
        <li key={p.id}>
          {ed === p.id ? <EditarPergunta p={p} fechar={() => setEd(null)} guardar={(n) => { editarPergunta(q.id, p.id, n); setEd(null); }} /> : <>
            <p><b>{p.q}</b> <span className="badge">{CATS[p.cat as Cat] ? p.cat : "OUT"}</span></p>
            <p className="qz-certa"><Icone n="certo" /> {p.ok}</p>
            <p className="hint">Erradas: {p.erradas.join(" · ")}</p>
            {p.e && p.e !== "—" && <p className="hint">Explicação: {p.e}</p>}
            <button className="ci-btn" onClick={() => setEd(p.id)}><Icone n="editar" /> Editar</button>{" "}
            <button className="ci-btn" disabled={ps.length <= 1} onClick={() => { if (window.confirm("Remover esta pergunta do quiz?")) removerPergunta(q.id, p.id); }}><Icone n="errado" /> Remover</button>
          </>}
        </li>
      ))}</ol>
    </div>
  );
}

function EditarPergunta({ p, fechar, guardar }: { p: Questao; fechar: () => void; guardar: (n: { q: string; ok: string; erradas: [string, string, string]; e: string }) => void }) {
  const [f, setF] = useState({ q: p.q, ok: p.ok, a: p.erradas[0], b: p.erradas[1], c: p.erradas[2], e: p.e === "—" ? "" : p.e });
  const ok = f.q.trim().length > 5 && [f.ok, f.a, f.b, f.c].every((x) => x.trim()) && new Set([f.ok, f.a, f.b, f.c].map((x) => x.trim())).size === 4;
  const campo = (k: keyof typeof f, l: string) => <label>{l}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <div className="form qz-edit" style={{ maxWidth: "none" }}>
      <label>Pergunta<textarea rows={2} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></label>
      {campo("ok", "Resposta certa")}
      <div className="grid2">{campo("a", "Opção errada 1")}{campo("b", "Opção errada 2")}{campo("c", "Opção errada 3")}</div>
      {campo("e", "Explicação")}
      <div><button className="btn primary" disabled={!ok} onClick={() => guardar({ q: f.q.trim(), ok: f.ok.trim(), erradas: [f.a.trim(), f.b.trim(), f.c.trim()], e: f.e.trim() || "—" })}>Guardar alterações</button> <button className="btn" onClick={fechar}>Cancelar</button>
        {!ok && <span className="hint"> Preencha a pergunta e 4 opções diferentes.</span>}</div>
    </div>
  );
}

function Resultados({ q, rs }: { q: QuizGuardado; rs: Registo[] }) {
  const b = bancoDoQuiz(q); const texto = (id: number) => b.find((x) => x.id === id)?.q ?? `Questão ${id} (de outro computador)`;
  const est = estatisticas(rs);
  return (
    <div className="card">
      <RegistarCodigos compacto />
      {!rs.length ? <p className="hint">Ainda sem resultados para este quiz.</p> : <>
        <h3>Participantes — média {est.media}%</h3>
        <table className="tab-res"><thead><tr><th>Nome</th><th>Certas</th><th>%</th><th>Registado</th></tr></thead><tbody>
          {[...rs].sort((a, b) => pct(b) - pct(a) || a.n.localeCompare(b.n)).map((r, i) => <tr key={i}><td>{r.n}</td><td>{certas(r)}/{r.k.length}</td><td>{pct(r)}%</td><td className="hint">{dataHora(r.recebido)}</td></tr>)}
        </tbody></table>
        <h3>Questões (mais erradas primeiro)</h3>
        <table className="tab-res"><thead><tr><th>Questão</th><th>Acerto</th></tr></thead><tbody>
          {est.questoes.map((x) => <tr key={x.id}><td>{texto(x.id)}</td><td style={{ whiteSpace: "nowrap" }}><span className="barra"><i style={{ width: `${x.pct}%`, background: x.pct < 50 ? "var(--red)" : x.pct < 75 ? "var(--amber)" : "#3ecf8e" }} /></span> {x.pct}% ({x.ok}/{x.n})</td></tr>)}
        </tbody></table>
        <p><button className="ci-btn" onClick={() => baixar(`resultados-${nomeFicheiro(q.cfg.titulo)}.csv`, "\uFEFFNome;Certas;Total;Percentagem;Registado\n" + rs.map((r) => `${r.n};${certas(r)};${r.k.length};${pct(r)};${dataHora(r.recebido)}`).join("\n"), "text/csv")}><Icone n="descarregar" /> Exportar CSV (Excel)</button>{" "}
          <button className="ci-btn" onClick={() => { if (window.confirm(`Apagar os ${rs.length} resultados de «${q.cfg.titulo}»?`)) { apagarResultados(q.cfg.titulo, q.cfg.seed); registarEvento(q.id, "apagados", `${rs.length} resultado(s) apagado(s)`); } }}><Icone n="errado" /> Apagar resultados</button></p>
      </>}
    </div>
  );
}

const ICO: Record<EventoQuiz["tipo"], Parameters<typeof Icone>[0]["n"]> = { criado: "magia", enviado: "ligacao", editada: "editar", removida: "errado", resultados: "certoCirculo", apagados: "alerta", importado: "importar" };
function Historico({ q, rs }: { q: QuizGuardado; rs: Registo[] }) {
  const evs = q.historico.map((e, i) => ({ e, i })).sort((a, b) => b.e.t - a.e.t || b.i - a.i).map((x) => x.e);
  return (
    <div className="card">
      <p className="hint">Tudo o que aconteceu a este quiz: criação, envios, edições de perguntas e resultados registados. Versão atual da ligação: {codificar(q.cfg).length} caracteres · {rs.length} resultado(s).</p>
      <ol className="qz-hist">{evs.map((e, i) => <li key={i} className={`qz-h-${e.tipo}`}><span className="qz-h-ico"><Icone n={ICO[e.tipo]} /></span><div><b>{e.texto}</b><span className="hint">{dataHora(e.t)}</span></div></li>)}</ol>
    </div>
  );
}
