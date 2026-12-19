import { useEffect, useMemo, useState } from "react";
import { BANCO, CATS, Cat, Questao } from "../../quiz/banco";
import { escolher, ligacao, vista, htmlAutonomo, Config, lerCodigos } from "../../quiz/gerar";
import { apagarPropria, apagarResultados, estatisticas, grupos, guardarPropria, proprias, registarCodigos, resultados } from "../../quiz/registo";
import { baixar } from "../../lib/baixar";
import { Icone } from "../../lib/Icone";

const useQuizLS = () => { const [, f] = useState(0); useEffect(() => { const h = () => f((x) => x + 1); window.addEventListener("scc-quiz", h); return () => window.removeEventListener("scc-quiz", h); }, []); };
const SUB = ["Criar e enviar", "Perguntas próprias", "Resultados recebidos"];

export default function QuizOrganizador() {
  const [sub, setSub] = useState(0);
  return (
    <>
      <div className="tabs" role="tablist" style={{ padding: 0, marginBottom: 10 }}>{SUB.map((t, i) => <button key={t} role="tab" aria-selected={sub === i} className={`tab ${sub === i ? "active" : ""}`} onClick={() => setSub(i)}>{t}</button>)}</div>
      {sub === 0 && <Criar />}
      {sub === 1 && <Proprias />}
      {sub === 2 && <Resultados />}
    </>
  );
}

function Proprias() {
  useQuizLS(); const l = proprias();
  const vazio = { q: "", ok: "", a: "", b: "", c: "", e: "" }; const [f, setF] = useState(vazio); const [ed, setEd] = useState<number | undefined>();
  const ok = f.q.trim().length > 5 && f.ok.trim() && f.a.trim() && f.b.trim() && f.c.trim() && new Set([f.ok, f.a, f.b, f.c].map((x) => x.trim())).size === 4;
  const campo = (k: keyof typeof f, label: string) => <label>{label}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Perguntas próprias</h2>
      <p className="hint">Crie perguntas para a sua equipa (escolha múltipla, 4 opções). Ficam só neste computador; quando as inclui num quiz, seguem dentro da ligação para os participantes. Para as usar, marque «Perguntas próprias» em «Criar e enviar».</p>
      <div className="form" style={{ maxWidth: 760 }}>
        <label>Pergunta<textarea rows={2} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></label>
        {campo("ok", "Resposta certa")}
        <div className="grid2">{campo("a", "Opção errada 1")}{campo("b", "Opção errada 2")}{campo("c", "Opção errada 3")}</div>
        {campo("e", "Explicação (aparece no fim, se escolher mostrar respostas)")}
        <div>
          <button className="btn" disabled={!ok} onClick={() => { guardarPropria({ id: ed, q: f.q.trim(), ok: f.ok.trim(), erradas: [f.a.trim(), f.b.trim(), f.c.trim()], e: f.e.trim() || "—" }); setF(vazio); setEd(undefined); }}>{ed ? "Guardar alterações" : "Adicionar pergunta"}</button>
          {ed && <button className="btn" style={{ marginLeft: 8 }} onClick={() => { setF(vazio); setEd(undefined); }}>Cancelar</button>}
          {!ok && (f.q || f.ok) && <span className="hint" style={{ marginLeft: 8 }}>Preencha a pergunta e 4 opções diferentes.</span>}
        </div>
      </div>
      <h3>{l.length} pergunta(s)</h3>
      <ol>{l.map((q: Questao) => <li key={q.id} style={{ marginBottom: 8 }}><b>{q.q}</b><br /><span className="hint">Certa: {q.ok} · Erradas: {q.erradas.join(" | ")}</span><br />
        <button className="ci-btn" onClick={() => { setEd(q.id); setF({ q: q.q, ok: q.ok, a: q.erradas[0], b: q.erradas[1], c: q.erradas[2], e: q.e === "—" ? "" : q.e }); }}><Icone n="editar" /> Editar</button>{" "}
        <button className="ci-btn" onClick={() => { if (window.confirm("Apagar esta pergunta?")) apagarPropria(q.id); }}>× Apagar</button></li>)}</ol>
    </div>
  );
}

function Resultados() {
  useQuizLS(); const [txt, setTxt] = useState(""); const [msg, setMsg] = useState(""); const [g, setG] = useState(0);
  const gs = grupos(resultados()); const cur = gs[Math.min(g, gs.length - 1)];
  const todas = [...BANCO, ...proprias()]; const texto = (id: number) => todas.find((q) => q.id === id)?.q ?? `Questão ${id} (pergunta própria de outro computador)`;
  const est = cur ? estatisticas(cur.regs) : null;
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Resultados recebidos</h2>
      <p className="hint">As mensagens dos participantes trazem um «Código» no fim. Cole aqui uma ou várias mensagens (do WhatsApp ou email) para registar os resultados e ver que questões a equipa errou mais. Fica tudo só neste computador.</p>
      <textarea className="search" rows={4} style={{ width: "100%", boxSizing: "border-box" }} value={txt} placeholder="Cole aqui as mensagens recebidas…" onChange={(e) => setTxt(e.target.value)} />
      <p><button className="btn" onClick={() => { const l = lerCodigos(txt); const n = registarCodigos(l); setMsg(l.length ? `${n} resultado(s) novo(s) registado(s)${l.length > n ? ` (${l.length - n} repetido(s) ignorado(s))` : ""}.` : "Não encontrei nenhum código HHQ1 no texto colado."); if (n) setTxt(""); }}>Registar resultados</button> {msg && <span className="hint">{msg}</span>}</p>
      {!gs.length && <p className="hint">Ainda não há resultados registados.</p>}
      {cur && est && <>
        <label className="hint">Quiz: <select value={Math.min(g, gs.length - 1)} onChange={(e) => setG(Number(e.target.value))}>{gs.map((x, i) => <option key={i} value={i}>{x.t} · conjunto {x.s} · {x.regs.length} participante(s)</option>)}</select></label>
        <h3>Participantes — média {est.media}%</h3>
        <table className="tab-res"><thead><tr><th>Nome</th><th>Certas</th><th>%</th></tr></thead><tbody>
          {[...cur.regs].sort((a, b) => b.k.split("1").length - a.k.split("1").length).map((r, i) => { const c = r.k.split("").filter((x) => x === "1").length; return <tr key={i}><td>{r.n}</td><td>{c}/{r.k.length}</td><td>{Math.round((c / r.k.length) * 100)}%</td></tr>; })}
        </tbody></table>
        <h3>Questões (mais erradas primeiro)</h3>
        <table className="tab-res"><thead><tr><th>Questão</th><th>Acerto</th></tr></thead><tbody>
          {est.questoes.map((q) => <tr key={q.id}><td>{texto(q.id)}</td><td style={{ whiteSpace: "nowrap" }}><span className="barra"><i style={{ width: `${q.pct}%`, background: q.pct < 50 ? "var(--red)" : q.pct < 75 ? "var(--amber)" : "#3ecf8e" }} /></span> {q.pct}% ({q.ok}/{q.n})</td></tr>)}
        </tbody></table>
        <p><button className="ci-btn" onClick={() => baixar(`resultados-${cur.t.replace(/[^\w]+/g, "-")}.csv`, "\uFEFFNome;Certas;Total;Percentagem\n" + cur.regs.map((r) => { const c = r.k.split("").filter((x) => x === "1").length; return `${r.n};${c};${r.k.length};${Math.round((c / r.k.length) * 100)}`; }).join("\n"), "text/csv")}><Icone n="descarregar" /> Exportar CSV (Excel)</button>{" "}
          <button className="ci-btn" onClick={() => { if (window.confirm(`Apagar os resultados de «${cur.t}»?`)) { apagarResultados(cur.t, cur.s); setG(0); } }}>× Apagar resultados deste quiz</button></p>
      </>}
    </div>
  );
}

function Criar() {
  useQuizLS(); const minhas = proprias();
  const [cats, setCats] = useState<Cat[]>(["SBV", "DAE", "SAV"]);
  const [n, setN] = useState(20);
  const [titulo, setTitulo] = useState("Quiz SBV / DAE / SAV");
  const [mostrar, setMostrar] = useState(true);
  const [email, setEmail] = useState(""); const [wa, setWa] = useState("");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e6));
  const [copiado, setCopiado] = useState("");
  const [ver, setVer] = useState(false);

  const pool = useMemo(() => [...BANCO, ...minhas], [minhas.length, JSON.stringify(minhas)]); // eslint-disable-line react-hooks/exhaustive-deps
  const cfg: Config = useMemo(() => { const ids = escolher(n, cats, seed, pool); const extra = minhas.filter((q) => ids.includes(q.id)); return { titulo, ids, seed, mostrar, email: email.trim() || undefined, whatsapp: wa.replace(/\D/g, "") || undefined, ...(extra.length ? { extra } : {}) }; }, [titulo, n, cats, seed, mostrar, email, wa, pool]); // eslint-disable-line react-hooks/exhaustive-deps
  const link = useMemo(() => ligacao(cfg, window.location.href), [cfg]);
  const texto = `${titulo} (${cfg.ids.length} questões). Abra a ligação, responda e envie o resultado no fim:\n${link}`;
  const copiar = async (t: string, k: string) => { try { await navigator.clipboard.writeText(t); setCopiado(k); setTimeout(() => setCopiado(""), 2000); } catch { setCopiado("Não foi possível copiar"); } };
  const tog = (c: Cat) => setCats((a) => (a.includes(c) ? a.filter((x) => x !== c) : [...a, c]));

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Criar quiz para enviar</h2>
      <p className="hint">Banco com {BANCO.length} questões (SBV {BANCO.filter((q) => q.cat === "SBV").length}, DAE {BANCO.filter((q) => q.cat === "DAE").length}, SAV {BANCO.filter((q) => q.cat === "SAV").length}). Cada geração sorteia questões e a ordem das opções. Os participantes só precisam de abrir a ligação (sem conta nem instalação) e enviam o resultado por WhatsApp ou email.</p>
      <div className="form">
        <label>Título<input value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
        <div>{(Object.keys(CATS) as Cat[]).filter((c) => c !== "OUT" || minhas.length).map((c) => <label key={c} style={{ display: "inline-flex", gap: 6, marginRight: 14 }}><input type="checkbox" checked={cats.includes(c)} onChange={() => tog(c)} />{CATS[c]}{c === "OUT" ? ` (${minhas.length})` : ""}</label>)}</div>
        <label>Número de questões
          <select value={n} onChange={(e) => setN(Number(e.target.value))}>{[10, 20, 30, 40, 50, 100].map((x) => <option key={x} value={x}>{x}</option>)}</select>
        </label>
        <label style={{ display: "inline-flex", gap: 6 }}><input type="checkbox" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />Mostrar respostas certas e explicações no fim</label>
        <label>Email para receber resultados (opcional)<input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@exemplo.pt" /></label>
        <label>WhatsApp para receber resultados (opcional, com indicativo, ex.: 351912345678)<input value={wa} onChange={(e) => setWa(e.target.value)} inputMode="numeric" /></label>
      </div>
      {cats.length === 0 && <p className="hint">Escolha pelo menos uma categoria.</p>}
      <p><button className="btn" onClick={() => setSeed(Math.floor(Math.random() * 1e6))}><Icone n="dado" /> Gerar outro conjunto aleatório</button> <span className="hint">{cfg.ids.length} questões neste conjunto</span></p>
      <h3>Enviar</h3>
      <p>
        <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer">Partilhar por WhatsApp</a>{" "}
        <a className="btn" href={`mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(texto)}`}>Partilhar por email</a>{" "}
        <button className="btn" onClick={() => copiar(link, "l")}>{copiado === "l" ? "Copiado ✓" : "Copiar ligação"}</button>{" "}
        <button className="btn" onClick={() => copiar(texto, "t")}>{copiado === "t" ? "Copiado ✓" : "Copiar mensagem"}</button>{" "}
        <button className="btn" onClick={() => baixar("quiz.html", htmlAutonomo(cfg), "text/html")}>Descarregar ficheiro HTML (anexo, funciona offline)</button>{" "}
        <button className="btn" onClick={() => window.open(link, "_blank")}>Pré-visualizar como participante</button>
      </p>
      <p className="hint">A ligação contém as questões escolhidas; as respostas certas fazem parte do código da aplicação pública, por isso trata-se de um quiz de formação, não de uma avaliação com controlo de fraude. Ligações antigas continuam a funcionar (o banco só cresce no fim).</p>
      <p><button className="btn" onClick={() => setVer(!ver)}>{ver ? "Esconder" : "Ver"} questões e chave de correção</button></p>
      {ver && <ol>{vista(cfg).map((q) => <li key={q.id}><b>{q.q}</b> <span className="badge">{q.cat}</span><br /><span className="hint">Certa: {q.opcoes[q.certa]} — {q.e}</span></li>)}</ol>}
    </div>
  );
}
