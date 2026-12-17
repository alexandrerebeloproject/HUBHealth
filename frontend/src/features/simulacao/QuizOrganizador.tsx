import { useMemo, useState } from "react";
import { BANCO, CATS, Cat } from "../../quiz/banco";
import { escolher, ligacao, vista, htmlAutonomo, Config } from "../../quiz/gerar";

const baixar = (nome: string, texto: string, tipo = "text/html") => {
  const a = document.createElement("a"); const u = URL.createObjectURL(new Blob([texto], { type: tipo + ";charset=utf-8" }));
  a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
};

export default function QuizOrganizador() {
  const [cats, setCats] = useState<Cat[]>(["SBV", "DAE", "SAV"]);
  const [n, setN] = useState(20);
  const [titulo, setTitulo] = useState("Quiz SBV / DAE / SAV");
  const [mostrar, setMostrar] = useState(true);
  const [email, setEmail] = useState(""); const [wa, setWa] = useState("");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e6));
  const [copiado, setCopiado] = useState("");
  const [ver, setVer] = useState(false);

  const cfg: Config = useMemo(() => ({ titulo, ids: escolher(n, cats, seed), seed, mostrar, email: email.trim() || undefined, whatsapp: wa.replace(/\D/g, "") || undefined }), [titulo, n, cats, seed, mostrar, email, wa]);
  const link = useMemo(() => ligacao(cfg, window.location.href), [cfg]);
  const texto = `${titulo} (${cfg.ids.length} questões). Abra a ligação, responda e envie o resultado no fim:\n${link}`;
  const copiar = async (t: string, k: string) => { try { await navigator.clipboard.writeText(t); setCopiado(k); setTimeout(() => setCopiado(""), 2000); } catch { setCopiado("Não foi possível copiar"); } };
  const tog = (c: Cat) => setCats((a) => (a.includes(c) ? a.filter((x) => x !== c) : [...a, c]));

  return (
    <div className="card">
      <h2>Criar quiz para enviar</h2>
      <p className="hint">Banco com {BANCO.length} questões (SBV {BANCO.filter((q) => q.cat === "SBV").length}, DAE {BANCO.filter((q) => q.cat === "DAE").length}, SAV {BANCO.filter((q) => q.cat === "SAV").length}). Cada geração sorteia questões e a ordem das opções. Os participantes só precisam de abrir a ligação (sem conta nem instalação) e enviam o resultado por WhatsApp ou email.</p>
      <div className="form">
        <label>Título<input value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
        <div>{(Object.keys(CATS) as Cat[]).map((c) => <label key={c} style={{ display: "inline-flex", gap: 6, marginRight: 14 }}><input type="checkbox" checked={cats.includes(c)} onChange={() => tog(c)} />{CATS[c]}</label>)}</div>
        <label>Número de questões
          <select value={n} onChange={(e) => setN(Number(e.target.value))}>{[10, 20, 30, 40, 50, 100].map((x) => <option key={x} value={x}>{x}</option>)}</select>
        </label>
        <label style={{ display: "inline-flex", gap: 6 }}><input type="checkbox" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />Mostrar respostas certas e explicações no fim</label>
        <label>Email para receber resultados (opcional)<input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@exemplo.pt" /></label>
        <label>WhatsApp para receber resultados (opcional, com indicativo, ex.: 351912345678)<input value={wa} onChange={(e) => setWa(e.target.value)} inputMode="numeric" /></label>
      </div>
      {cats.length === 0 && <p className="hint">Escolha pelo menos uma categoria.</p>}
      <p><button className="btn" onClick={() => setSeed(Math.floor(Math.random() * 1e6))}>🎲 Gerar outro conjunto aleatório</button> <span className="hint">{cfg.ids.length} questões neste conjunto</span></p>
      <h3>Enviar</h3>
      <p>
        <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer">Partilhar por WhatsApp</a>{" "}
        <a className="btn" href={`mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(texto)}`}>Partilhar por email</a>{" "}
        <button className="btn" onClick={() => copiar(link, "l")}>{copiado === "l" ? "Copiado ✔" : "Copiar ligação"}</button>{" "}
        <button className="btn" onClick={() => copiar(texto, "t")}>{copiado === "t" ? "Copiado ✔" : "Copiar mensagem"}</button>{" "}
        <button className="btn" onClick={() => baixar("quiz.html", htmlAutonomo(cfg))}>Descarregar ficheiro HTML (anexo, funciona offline)</button>{" "}
        <button className="btn" onClick={() => window.open(link, "_blank")}>Pré-visualizar como participante</button>
      </p>
      <p className="hint">A ligação contém as questões escolhidas; as respostas certas fazem parte do código da aplicação pública, por isso trata-se de um quiz de formação, não de uma avaliação com controlo de fraude. Ligações antigas continuam a funcionar (o banco só cresce no fim).</p>
      <p><button className="btn" onClick={() => setVer(!ver)}>{ver ? "Esconder" : "Ver"} questões e chave de correção</button></p>
      {ver && <ol>{vista(cfg).map((q) => <li key={q.id}><b>{q.q}</b> <span className="badge">{q.cat}</span><br /><span className="hint">Certa: {q.opcoes[q.certa]} — {q.e}</span></li>)}</ol>}
    </div>
  );
}
