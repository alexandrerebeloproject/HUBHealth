import { RefObject, useEffect, useRef, useState } from "react";
import { aceitarAviso, ditadoSuportado, ditar } from "../../lib/voz";
import { apagarModelo, guardarModelo, Modelo, MODELOS_BASE, modelosProprios, primeiroCampo } from "../../lib/modelos";
import { verificar } from "../../brain/verificar";
import { codificarPartilha } from "../../lib/partilha";
import { Icone } from "../../lib/Icone";

/** Botão de ditado (microfone): acrescenta o texto ditado à caixa. Avisa que o áudio vai para a Google. */
export function BotaoDitado({ set, disabled }: { set: (f: (x: string) => string) => void; disabled?: boolean }) {
  const [on, setOn] = useState(false); const [err, setErr] = useState(""); const parar = useRef<(() => void) | null>(null); const base = useRef("");
  useEffect(() => () => parar.current?.(), []);
  if (!ditadoSuportado()) return null;
  const alternar = () => {
    if (on) { parar.current?.(); return; }
    if (!aceitarAviso()) return;
    setErr(""); setOn(true); set((x) => { base.current = x ? x.replace(/\s*$/, " ") : ""; return x; });
    let finais = "";
    parar.current = ditar((t, final) => { if (final) { finais += t.trim() + " "; set(() => base.current + finais); } else set(() => base.current + finais + t); }, (e) => { setOn(false); parar.current = null; if (e) setErr(e); });
  };
  return <><button type="button" className={`btn ${on ? "a-gravar" : ""}`} disabled={disabled} onClick={alternar} aria-pressed={on} title={on ? "Parar ditado" : "Ditar (reconhecimento de voz do Chrome — envia o áudio à Google)"}><Icone n={on ? "parar" : "microfone"} /></button>{err && <span className="badge err" role="alert">{err}</span>}</>;
}

/** Menu de modelos de pergunta. */
export function MenuModelos({ input, setInput, ta }: { input: string; setInput: (t: string) => void; ta: RefObject<HTMLTextAreaElement | null> }) {
  const [aberto, setAberto] = useState(false); const [proprios, setProprios] = useState(modelosProprios);
  const usar = (m: Modelo) => { setInput(m.texto); setAberto(false); setTimeout(() => { const el = ta.current; const p = primeiroCampo(m.texto); if (el) { el.focus(); if (p) el.setSelectionRange(p[0], p[1]); } }, 60); };
  return (
    <div className="modelos">
      <button type="button" className="btn" aria-expanded={aberto} onClick={() => setAberto(!aberto)} aria-label="Modelos de pergunta" title="Modelos de pergunta"><Icone n="modelos" /></button>
      {aberto && <div className="modelos-menu" role="menu">
        <p className="hint">Escolha um modelo; os campos [entre parênteses retos] ficam para preencher (Tab/clique).</p>
        {[...proprios, ...MODELOS_BASE].map((m) => <div key={m.id} className="modelos-item"><button type="button" role="menuitem" className="calc-nome" onClick={() => usar(m)}>{m.proprio ? <><Icone n="estrela" cheio /> </> : ""}{m.nome}</button>{m.proprio && <button type="button" className="ci-acao" aria-label={`Apagar modelo ${m.nome}`} onClick={() => { apagarModelo(m.id); setProprios(modelosProprios()); }}>×</button>}</div>)}
        <button type="button" className="ci-btn" disabled={!input.trim()} onClick={() => { const n = window.prompt("Nome do novo modelo (guarda o texto atual da caixa)"); if (n?.trim()) { guardarModelo(n, input); setProprios(modelosProprios()); } }}>＋ Guardar o texto atual como modelo</button>
      </div>}
    </div>
  );
}

/** Painel de verificação: cada frase com citação comparada com o excerto citado. */
export function Verificacao({ texto, excertos }: { texto: string; excertos: { n: number; texto: string }[] }) {
  const l = verificar(texto, excertos); const cont = (e: string) => l.filter((x) => x.estado === e).length;
  const ROT = { suportada: <><Icone n="certo" /> suportada</>, parcial: <><Icone n="alerta" /> parcial</>, fraca: <><Icone n="errado" /> pouco suporte</>, "sem citação": <>sem citação</> };
  return (
    <div className="verif">
      <p className="hint"><strong>Verificação automática</strong> (sobreposição de termos entre a frase e o excerto citado; não é prova de correção): {cont("suportada")} suportadas · {cont("parcial")} parciais · {cont("fraca")} com pouco suporte · {cont("sem citação")} sem citação.</p>
      {l.map((a, i) => (
        <details key={i} className={`verif-f v-${a.estado.replace(" ", "-")}`}>
          <summary><span className="verif-est">{ROT[a.estado]}</span> {a.frase}</summary>
          {a.cites.map((n) => { const e = excertos.find((x) => x.n === n); return <blockquote key={n}><strong>[F{n}]</strong> {e ? e.texto.slice(0, 700) : "excerto não guardado"}{e && e.texto.length > 700 ? "…" : ""}</blockquote>; })}
          {a.comuns.length > 0 && <p className="hint">Termos em comum: {a.comuns.join(", ")}</p>}
        </details>
      ))}
    </div>
  );
}

/** Botão de partilha por ligação (conteúdo desidentificado dentro do endereço). */
export function BotaoPartilhar({ conv }: { conv: Parameters<typeof codificarPartilha>[0] }) {
  const [msg, setMsg] = useState("");
  const partilhar = async () => {
    if (!window.confirm("A ligação contém o texto desta conversa (com os identificadores detetados substituídos). Não é guardada em nenhum servidor, mas quem a receber consegue ler o conteúdo. Confirma que é um caso fictício ou desidentificado?")) return;
    const r = codificarPartilha(conv);
    if (r.excede) { setMsg("Conversa demasiado longa para uma ligação: exporte em Markdown/PDF."); return; }
    try { await navigator.clipboard.writeText(r.url); setMsg("Ligação copiada ✓"); } catch { window.prompt("Copie a ligação:", r.url); }
  };
  return <><button className="ci-btn" onClick={partilhar} title="Criar uma ligação só de leitura com esta conversa"><Icone n="ligacao" /> Partilhar</button>{msg && <span className="hint" role="status">{msg}</span>}</>;
}
