import { useMemo, useState } from "react";
import { Config, vista, corrigir, mensagemResultado, linkWhatsApp, linkEmail, codigoResultado } from "../../quiz/gerar";
import { Icone } from "../../lib/Icone";

export default function QuizParticipante({ cfg }: { cfg: Config }) {
  const v = useMemo(() => vista(cfg), [cfg]);
  const [resp, setResp] = useState<(number | undefined)[]>([]);
  const [nome, setNome] = useState("");
  const [fim, setFim] = useState(false);
  const r = corrigir(v, resp);
  const msg = mensagemResultado(cfg.titulo, nome, r, codigoResultado(cfg, nome, v, resp));
  const resp_n = resp.filter((x) => x !== undefined).length;
  const nomeOk = nome.trim().length >= 2; const [aviso, setAviso] = useState(false);
  const terminar = () => { if (!nomeOk) { setAviso(true); document.getElementById("quiz-nome")?.focus(); window.scrollTo({ top: 0, behavior: "smooth" }); return; } setNome(nome.trim()); setFim(true); };
  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: 16 }}>
      <h1 style={{ fontSize: "1.4rem" }}>{cfg.titulo}</h1>
      <p className="hint">Exercício de formação baseado nas ERC Guidelines 2025; não substitui a formação certificada. Não escreva dados de doentes. As respostas ficam apenas neste dispositivo; só envia o resultado se carregar num dos botões de envio.</p>
      <div className="form"><label>O seu nome (obrigatório)<input id="quiz-nome" value={nome} required aria-required="true" aria-invalid={aviso && !nomeOk} disabled={fim} onChange={(e) => setNome(e.target.value)} autoComplete="off" placeholder="Nome e apelido" /></label>
        {aviso && !nomeOk && <p className="badge err" role="alert">Escreva o seu nome antes de terminar: o organizador precisa dele para registar o resultado.</p>}</div>
      {v.map((q, i) => (
        <div className="card" key={q.id} style={{ marginTop: 12 }}>
          <p><b>{i + 1}.</b> {q.q} <span className="badge">{q.cat}</span></p>
          {q.opcoes.map((o, j) => {
            const marca = fim && cfg.mostrar ? (j === q.certa ? "#1b5e20" : resp[i] === j ? "#7f1d1d" : "") : "";
            return (
              <label key={j} style={{ display: "block", padding: "6px 8px", borderRadius: 6, background: marca || undefined, cursor: fim ? "default" : "pointer" }}>
                <input type="radio" name={`q${i}`} disabled={fim} checked={resp[i] === j} onChange={() => setResp((a) => { const n = [...a]; n[i] = j; return n; })} /> {o}
              </label>
            );
          })}
          {fim && cfg.mostrar && <p className="hint"><Icone n={resp[i] === q.certa ? "certo" : "errado"} /> {q.e}</p>}
        </div>
      ))}
      {!fim ? (
        <p><button className="btn" onClick={terminar}>Terminar ({resp_n}/{v.length} respondidas)</button>{!nomeOk && <span className="hint"> · falta o nome</span>}</p>
      ) : (
        <div className="card" style={{ marginTop: 12 }}>
          <h2>Resultado: {r.certas}/{r.total} ({r.pct}%)</h2>
          <p>{Object.entries(r.porCat).map(([c, [a, b]]) => <span className="badge" key={c} style={{ marginRight: 6 }}>{c} {a}/{b}</span>)}</p>
          <p className="hint">Envie o resultado a quem organizou o quiz (abre a sua app de mensagens/email com o texto já escrito):</p>
          <button className="btn" onClick={() => window.open(linkWhatsApp(cfg.whatsapp, msg), "_blank", "noopener")}>Enviar por WhatsApp</button>{" "}
          <button className="btn" onClick={() => { window.location.href = linkEmail(cfg.email, `Resultado: ${cfg.titulo}`, msg); }}>Enviar por email</button>{" "}
          <button className="btn" onClick={() => navigator.clipboard?.writeText(msg)}>Copiar resultado</button>
        </div>
      )}
    </div>
  );
}
