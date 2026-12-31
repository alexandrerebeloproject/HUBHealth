import { useEffect, useRef, useState } from "react";
import { PROFILES, ragBlock } from "../../brain/prompts";
import { pickProvider } from "../../llm/router";
import { LLMError } from "../../llm/types";
import { openCitation } from "../../rag/open";
import { retrieveSources, Block } from "../../brain/retrieve";
import { runCase } from "../../brain/orchestrator";
import { makeLLM } from "../../brain/llm";
import { ECG_EXTRACT_SYSTEM, parseEcgJson } from "../caso/ecgExtract";
import { memoriaBloco, notasRelevantes } from "../../memoria/similar";
import { listNotas, usarMemoria } from "../../memoria/store";
import { usePasteFiles } from "../../lib/paste";
import { ACCEPT, dataUrl, fileToAttachment, totalOk } from "../../lib/files";
import { Attachment } from "../../llm/types";
import Markdown from "../../lib/Markdown";
import CaseView from "./CaseView";
import ActivityLog from "./ActivityLog";
import { ActEvent, createLog } from "../../brain/activity";
import { callLLM } from "../../brain/llm";
import { Conversation, SourceRef, saveSettings, deleteConversation, listConversations, loadSettings, saveConversation } from "../../lib/store";
import { usePedido } from "../../lib/pedido";
import { conversaParaMd, ordenarFiltrar } from "../../lib/conversaMd";
import { baixar, nomeFicheiro } from "../../lib/baixar";
import { imprimir } from "../../memoria/pdf";
import { BotaoDitado, BotaoPartilhar, MenuModelos, Verificacao } from "./Extras";
import { fonteAntiga } from "../../brain/verificar";
import { leituraSuportada, lerEmVozAlta, pararLeitura } from "../../lib/voz";
import { base64ParaBlob, ocrImagem } from "../../lib/ocr";
import { Icone } from "../../lib/Icone";
import Galeria, { ImagensMsg } from "../imagens/Galeria";
import { PROMPT_IMAGENS, pedeImagem, separarMarcador, sugerirTermos } from "../../imagens/termos";

/** Sugestões para começar, por perfil (só preenchem a caixa de texto). */
const SUGESTOES: Record<string, string[]> = {
  geral: ["Abordagem inicial a um doente com dispneia aguda no SU", "Diagnóstico diferencial de hiponatremia em idoso polimedicado", "Prevenção de quedas e úlceras por pressão em internamento", "Interpretação de gasometria: pH 7,28, pCO2 58, HCO3 26"],
  dialise: ["Hipotensão intradialítica: causas e intervenções", "Hipercaliémia pré-diálise: abordagem", "Sinais de peritonite em diálise peritoneal", "Disfunção de cateter venoso central para HD"],
  "cardio-0": ["Fibrilhação auricular de novo: controlo de frequência vs ritmo", "Critérios para distinguir TV de TSV com aberrância", "Bradicardia sintomática: abordagem", "QT longo induzido por fármacos: o que vigiar"],
  "cardio-1": ["Indicações para estudo eletrofisiológico", "Cuidados de enfermagem pós-ablação", "Mapeamento de via acessória: conceitos-chave", "Complicações de EEF e como as reconhecer"],
  "cardio-2": ["Cuidados pós-cateterismo por via radial vs femoral", "Prevenção de nefropatia de contraste", "Interpretação de pressões no cateterismo direito", "Choque cardiogénico: classificação SCAI e suporte"],
  "cardio-3": ["Monitorização do doente pós-EAM na UCIC", "Insuficiência cardíaca aguda: abordagem inicial", "Desmame de suporte inotrópico", "Sinais de tamponamento cardíaco"],
};

const REASONS: Record<string, string> = {
  MAX_TOKENS: "A resposta atingiu o limite de tamanho do modelo e ficou incompleta.",
  length: "A resposta atingiu o limite de tamanho do modelo e ficou incompleta.",
  SAFETY: "O Gemini bloqueou a resposta por filtros de segurança.",
  BLOCKED: "O pedido foi bloqueado pelo Gemini.",
  RECITATION: "O Gemini parou a resposta por filtro de citação.",
};

/** [Fn] usados na resposta que não correspondem a nenhuma fonte recuperada. */
export function badCites(text: string, n: number): number[] {
  return [...new Set([...text.matchAll(/\[F(\d+)\]/g)].map((m) => Number(m[1])).filter((k) => k > n || k < 1))];
}

const newConv = (profile: string): Conversation => ({ id: crypto.randomUUID(), profile, title: "Nova conversa", updated: Date.now(), messages: [] });

const modeloDe = (s: { gemini_model: string; ollama_model: string }, p: string) => (p === "gemini" ? s.gemini_model : s.ollama_model);

export default function Chat({ profileId }: { profileId: string }) {
  const profile = PROFILES[profileId];
  const [list, setList] = useState<Conversation[]>([]);
  const [conv, setConv] = useState<Conversation>(newConv(profileId));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; canFallback: boolean } | null>(null);
  const [useExt, setUseExt] = useState(loadSettings().use_external);
  const [useLib, setUseLib] = useState(loadSettings().use_library);
  const [webImg, setWebImg] = useState(loadSettings().imagens_web); const [gal, setGal] = useState<number | null>(null);
  const [modo, setModo] = useState<"rapida" | "caso">("rapida");
  const [live, setLive] = useState<ActEvent[]>([]);
  const startRef = useRef(0);
  const [anexos, setAnexos] = useState<Attachment[]>([]);
  const [anexMsg, setAnexMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [used, setUsed] = useState("");
  const [filtro, setFiltro] = useState(""); const [ren, setRen] = useState<{ id: string; t: string } | null>(null); const [verif, setVerif] = useState<number | null>(null); const taRef = useRef<HTMLTextAreaElement>(null);
  const [seg, setSeg] = useState<number | null>(null); const [segTxt, setSegTxt] = useState("");
  const [copiado, setCopiado] = useState(-1); const [ocr, setOcr] = useState<{ i: number; p: number; e: string } | null>(null);
  async function extrairTexto(i: number) {
    const a = anexos[i]; if (!a || ocr) return; setOcr({ i, p: 0, e: "A iniciar" }); setAnexMsg("");
    try {
      const t = await ocrImagem(base64ParaBlob(a.data, a.mime), (p, e) => setOcr({ i, p, e }));
      if (!t) setAnexMsg("Não foi encontrado texto legível na imagem.");
      else setInput((x) => `${x ? x + "\n\n" : ""}[Texto extraído por OCR local de «${a.name}» — confirme se está correto]\n${t}`);
    } catch (e: any) { setAnexMsg(`Não foi possível extrair o texto: ${e?.message ?? e}`); }
    setOcr(null);
  }
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { const h = (e: Event) => setInput((x) => (x ? x + "\n" : "") + (e as CustomEvent<string>).detail); window.addEventListener("scc-insert", h); return () => window.removeEventListener("scc-insert", h); }, []);
  const refresh = () => listConversations(profileId).then(setList).catch(() => {});
  useEffect(() => { setConv(newConv(profileId)); setError(null); refresh(); return () => abort.current?.abort(); }, [profileId]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [conv.messages]);
  usePedido("conversa", (id) => { listConversations(profileId).then((l) => { const c = l.find((x) => x.id === id); if (c) { setConv(c); setError(null); } }).catch(() => {}); });
  useEffect(() => { if (!busy) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") abort.current?.abort(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [busy]);
  const guardarMeta = async (c: Conversation) => { await saveConversation(c).catch(() => {}); if (c.id === conv.id) setConv((x) => ({ ...x, title: c.title, pinned: c.pinned })); refresh(); };
  const copiar = (i: number, t: string) => navigator.clipboard?.writeText(t).then(() => { setCopiado(i); setTimeout(() => setCopiado(-1), 1500); }).catch(() => setError({ text: "Não foi possível copiar (o navegador bloqueou o acesso à área de transferência).", canFallback: false }));
  const ultimaResp = conv.messages.length - 1;
  function regenerar() {
    const m = conv.messages; if (busy || !m.length || m[m.length - 1].role !== "assistant") return;
    const c = { ...conv, messages: m.slice(0, -1) }; if (m[m.length - 1].caso) runCaso(c); else run(c);
  }
  function editarUltima() {
    const m = conv.messages; let i = m.length - 1; while (i >= 0 && m[i].role !== "user") i--; if (i < 0 || busy) return;
    setInput(m[i].content); setConv({ ...conv, messages: m.slice(0, i) }); setError(null); setNotice("");
  }
  const exportarMd = () => baixar(`${nomeFicheiro(conv.title)}.md`, conversaParaMd(conv, profile.titulo), "text/markdown");
  const exportarPdf = () => { try { imprimir(conv.title, conversaParaMd(conv, profile.titulo)); } catch (e: any) { setError({ text: e.message, canFallback: false }); } };

  async function run(c: Conversation, forceOllama = false) {
    setBusy(true); setError(null); setNotice("");
    const s0 = loadSettings(); const s = forceOllama ? { ...s0, provider: "ollama" as const } : s0;
    abort.current = new AbortController();
    const log = createLog(setLive); startRef.current = Date.now(); setLive([]);
    const withReply: Conversation = { ...c, messages: [...c.messages, { role: "assistant", content: "" }] };
    setConv(withReply);
    let text = ""; let sources: SourceRef[] = []; let excertos: { n: number; texto: string }[] = []; let system = profile.prompt; let provider = "";
    const q = [...c.messages].reverse().find((m) => m.role === "user" && !m.content.startsWith("Continua"))?.content ?? "";
    if (c.messages.some((m) => (m.attachments?.length ?? 0) > 0)) system += "\n\nO utilizador anexou imagem(ns)/PDF. Descreve primeiro, de forma objetiva, o que vês (com as tuas incertezas e limites), sem repetir dados identificáveis; só depois interpreta, deixando claro que a leitura é assistida e pedindo ao utilizador que a confirme ou corrija antes de a considerar um facto.";
    try {
      if ((s.use_library || s.use_external) && q) {
        const r = await retrieveSources(q, s, log.act); sources = r.sources; excertos = r.blocks.map((b) => ({ n: b.n, texto: b.text.slice(0, 1500) }));
        system += ragBlock(r.blocks);
      } else log.act("info", "Sem pesquisa de fontes (opções desligadas): resposta com conhecimento geral do modelo.");
      if (usarMemoria() && q) { const rel = notasRelevantes(q, listNotas()); if (rel.length) { system += memoriaBloco(rel); log.act("info", `Memória: ${rel.length} nota(s) pessoal(is) usada(s) como contexto (não são fontes).`); } }
      system += PROMPT_IMAGENS;
      const r = await callLLM(s, system, c.messages, {
        signal: abort.current.signal, act: log.act,
        onToken: (t) => { text += t; setConv({ ...withReply, messages: [...c.messages, { role: "assistant", content: separarMarcador(text, true).texto, sources }] }); },
      });
      provider = r.provider; setUsed(provider);
      if (r.stop) { setNotice(REASONS[r.stop] ?? `A resposta parou antes do fim (${r.stop}).`); log.act("warn", REASONS[r.stop] ?? `A resposta parou antes do fim (${r.stop}).`); }
      log.act("ok", `Concluído em ${(log.elapsed() / 1000).toFixed(1).replace(".", ",")} s (${text.length} caracteres).`, r.provider);
    } catch (e) {
      const err = e instanceof LLMError ? e : new LLMError("Erro inesperado.");
      const { fallback } = pickProvider(s);
      setError({ text: err.message, canFallback: !!fallback && err.kind !== "key" && s.provider !== "ollama" });
    }
    // imagens de exemplo: a IA indica os termos; se foi pedida uma imagem e ela não os indicou, usa o dicionário local
    const sep = separarMarcador(text); const ultima = c.messages[c.messages.length - 1]; const pediu = !ultima?.attachments?.length && pedeImagem(ultima?.content ?? "");
    const termos = sep.termos ?? (pediu ? sugerirTermos(c.messages.map((m) => m.content)) : null); if (text) text = sep.texto || "Veja os exemplos abaixo.";
    const imagens: ImagensMsg | null = termos ? { termos, auto: pediu } : null; setGal(text && pediu && !termos ? c.messages.length : null);
    const final: Conversation = { ...c, updated: Date.now(), messages: text ? [...c.messages, { role: "assistant", content: text, sources, ...(imagens ? { imagens } : {}), log: log.events, provider, modelo: modeloDe(s, provider), t: Date.now(), ...(excertos.length ? { excertos } : {}) }] : c.messages };
    setConv(final); setLive([]);
    if (final.messages.length) await saveConversation(final).then(refresh).catch(() => {});
    setBusy(false);
  }

  const convRef = useRef(conv); convRef.current = conv;
  const guardarImagens = (id: string, i: number, v: ImagensMsg) => {
    const x = convRef.current; if (x.id !== id || x.messages[i]?.role !== "assistant") return;
    const n = { ...x, messages: x.messages.map((m, j) => (j === i ? { ...m, imagens: v } : m)) }; convRef.current = n; setConv(n); saveConversation(n).catch(() => {});
  };

  /** Segunda opinião: o outro modelo (Gemini ↔ Ollama) responde à mesma pergunta e compara com a 1.ª resposta. */
  async function segundaOpiniao(i: number) {
    const m = conv.messages[i]; const s0 = loadSettings(); const temGemini = !!(s0.gemini_api_key && s0.gemini_model);
    const prim = m.provider ?? used ?? pickProvider(s0).primary.name;
    const outro: "gemini" | "ollama" = prim === "gemini" ? "ollama" : "gemini";
    if (outro === "gemini" && !temGemini) { setError({ text: "Para a 2.ª opinião é preciso ter os dois modelos: configure o Gemini (chave e modelo) nas Definições.", canFallback: false }); return; }
    const s = { ...s0, provider: outro };
    setSeg(i); setError(null); abort.current = new AbortController();
    const sys = `${profile.prompt}\n\nÉs uma SEGUNDA OPINIÃO independente. Responde à última pergunta do utilizador com o teu próprio raciocínio. No fim acrescenta a secção "### Concordância com a 1.ª resposta" com: pontos de acordo, pontos de desacordo (e porquê) e o que nenhuma das duas respostas considerou.\n\n1.ª resposta (de outro modelo):\n"""${m.content.slice(0, 8000)}"""`;
    let texto = "";
    try {
      const r = await callLLM(s, sys, conv.messages.slice(0, i), { signal: abort.current.signal, onToken: (t) => { texto += t; setSegTxt(texto); } });
      const nova: Conversation = { ...conv, updated: Date.now(), messages: conv.messages.map((x, j) => (j === i ? { ...x, segunda: { provider: r.provider, modelo: modeloDe(s, r.provider), texto: r.text, t: Date.now() } } : x)) };
      setConv(nova); await saveConversation(nova).then(refresh).catch(() => {});
    } catch (e) { setError({ text: e instanceof LLMError ? e.message : "Erro na 2.ª opinião.", canFallback: false }); }
    setSeg(null); setSegTxt("");
  }

  async function runCaso(c: Conversation) {
    setBusy(true); setError(null); setNotice("");
    const s = loadSettings(); abort.current = new AbortController();
    const log = createLog(setLive); startRef.current = Date.now(); setLive([]);
    setConv({ ...c, messages: [...c.messages, { role: "assistant", content: "" }] });
    try {
      const text = c.messages[c.messages.length - 1].content;
      const rel = usarMemoria() ? notasRelevantes(text, listNotas()) : []; if (rel.length) log.act("info", `Memória: ${rel.length} nota(s) pessoal(is) usada(s) como contexto (não são fontes).`);
      const r = await runCase(text, profile.prompt + memoriaBloco(rel), {
        llm: makeLLM(s, abort.current.signal, log.act), retrieve: (q) => retrieveSources(q, s, log.act), onStep: (m) => log.act("info", m),
      });
      log.act("ok", `Caso completo concluído em ${(log.elapsed() / 1000).toFixed(1).replace(".", ",")} s.`);
      const final: Conversation = { ...c, updated: Date.now(), messages: [...c.messages, { role: "assistant", content: r.narrative, sources: r.sources, caso: r, log: log.events }] };
      setConv(final); await saveConversation(final).then(refresh).catch(() => {});
    } catch (e) {
      setConv(c); setError({ text: e instanceof LLMError ? e.message : "Erro ao analisar o caso.", canFallback: false });
    }
    setLive([]); setBusy(false);
  }

  async function addFiles(files: FileList | File[] | null) {
    if (!files) return; setAnexMsg("");
    for (const f of Array.from(files)) {
      try { const a = await fileToAttachment(f); setAnexos((l) => (totalOk([...l, a]) ? [...l, a] : (setAnexMsg("Anexos demasiado grandes no total (máx. ≈18 MB)."), l))); }
      catch (e: any) { setAnexMsg(e.message); }
    }
  }
  usePasteFiles((fs) => { addFiles(fs); }, !busy);
  const [auto, setAuto] = useState(""); const [extrair, setExtrair] = useState(0);
  const anexosRef = useRef<Attachment[]>([]); anexosRef.current = anexos;
  useEffect(() => {
    const a = (e: Event) => { addFiles((e as CustomEvent<File[]>).detail); };
    const b = (e: Event) => setAuto((e as CustomEvent<string>).detail);
    const x = () => setExtrair((n) => n + 1);
    window.addEventListener("scc-extrair", x);
    window.addEventListener("scc-attach", a); window.addEventListener("scc-analisar", b);
    return () => { window.removeEventListener("scc-attach", a); window.removeEventListener("scc-analisar", b); window.removeEventListener("scc-extrair", x); };
  }, []);
  useEffect(() => {
    if (!extrair) return;
    const done = (d: object): void => void window.dispatchEvent(new CustomEvent("scc-extraido", { detail: d }));
    const at = anexosRef.current; const s = loadSettings();
    if (!at.length) { done({ ok: false, erro: "Anexe primeiro o ECG (clipe, Ctrl+V ou arrastar)." }); return; }
    if (s.provider !== "ollama" && !window.confirm("O ECG vai ser enviado à IA (Gemini, na nuvem). Confirma que NÃO contém nome, nº de utente, data de nascimento ou outros dados identificáveis?")) { done({ ok: false, erro: "Cancelado." }); return; }
    callLLM(s, ECG_EXTRACT_SYSTEM, [{ role: "user", content: "Lê o ECG anexado e devolve o JSON pedido.", attachments: at }], { json: true })
      .then((r) => { const ex = parseEcgJson(r.text); done(ex ? { ok: true, ex } : { ok: false, erro: "A resposta da IA não veio no formato esperado. Tente de novo ou preencha à mão." }); })
      .catch((e) => done({ ok: false, erro: e instanceof LLMError ? e.message : "Erro ao ler o ECG." }));
  }, [extrair]);
  useEffect(() => {
    if (!auto) return; const t = auto; setAuto("");
    if (busy) return;
    if (!anexos.length) { setAnexMsg("Anexe primeiro um ficheiro (clipe, Ctrl+V ou arrastar) e volte a carregar em «Analisar»."); return; }
    send(t);
  }, [auto]);

  function send(texto?: string) {
    const t = (texto ?? input).trim(); if (!t || busy) return;
    if (anexos.length && loadSettings().provider !== "ollama" && !window.confirm("Os anexos vão ser enviados à IA (Gemini, na nuvem). Confirma que NÃO contêm nome, nº de utente, data de nascimento ou outros dados identificáveis?")) return;
    const c: Conversation = { ...conv, title: conv.messages.length ? conv.title : t.slice(0, 50), messages: [...conv.messages, { role: "user", content: t, ...(anexos.length ? { attachments: anexos } : {}) }] };
    setAnexos([]); if (!texto) setInput(""); if (modo === "caso" && !texto) runCaso(c); else run(c);
  }

  return (
    <div className="chat">
      <aside className="chat-list card">
        <button className="btn" onClick={() => { setConv(newConv(profileId)); setError(null); }}>+ Nova conversa</button>
        {list.length > 3 && <input className="search chat-filtro" type="search" value={filtro} placeholder="Procurar conversas…" aria-label="Procurar conversas" onChange={(e) => setFiltro(e.target.value)} />}
        {ordenarFiltrar(list, filtro).map((c) => (
          <div key={c.id} className={`chat-item ${c.id === conv.id ? "active" : ""}`}>
            {ren?.id === c.id
              ? <input className="search" autoFocus value={ren.t} aria-label="Novo nome" onChange={(e) => setRen({ id: c.id, t: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter" && ren.t.trim()) { guardarMeta({ ...c, title: ren.t.trim() }); setRen(null); } if (e.key === "Escape") setRen(null); }}
                  onBlur={() => { if (ren.t.trim()) guardarMeta({ ...c, title: ren.t.trim() }); setRen(null); }} />
              : <button onClick={() => { setConv(c); setError(null); }} title={c.title}>{c.pinned ? <><Icone n="fixar" /> </> : ""}{c.title}</button>}
            <button className="ci-acao" aria-label={c.pinned ? "Desafixar" : "Fixar no topo"} title={c.pinned ? "Desafixar" : "Fixar no topo"} onClick={() => guardarMeta({ ...c, pinned: !c.pinned })}><Icone n="fixar" cheio={c.pinned} /></button>
            <button className="ci-acao" aria-label="Mudar o nome" title="Mudar o nome" onClick={() => setRen({ id: c.id, t: c.title })}><Icone n="editar" /></button>
            <button className="ci-acao" aria-label="Apagar" title="Apagar" onClick={async () => { if (!window.confirm(`Apagar a conversa «${c.title}»?`)) return; await deleteConversation(c.id); if (c.id === conv.id) setConv(newConv(profileId)); refresh(); }}>×</button>
          </div>
        ))}
        {filtro && !ordenarFiltrar(list, filtro).length && <span className="hint">Sem resultados.</span>}
      </aside>
      <section className="chat-main card">
        <div className="chat-msgs">
          {conv.messages.length === 0 && (
            <div className="chat-vazio">
              <p className="hint">{profile.titulo}: escreva uma pergunta ou um caso fictício/desidentificado. Experimente:</p>
              <div className="sug">{(SUGESTOES[profileId] ?? SUGESTOES.geral).map((t) => <button key={t} className="sug-chip" onClick={() => setInput(t)}>{t}</button>)}</div>
            </div>
          )}
          {conv.messages.length > 1 && !busy && <div className="chat-topo"><button className="ci-btn" onClick={exportarMd} title="Descarregar a conversa em Markdown"><Icone n="descarregar" /> Markdown</button><button className="ci-btn" onClick={exportarPdf} title="Abrir versão para imprimir / guardar em PDF"><Icone n="imprimir" /> PDF</button><BotaoPartilhar conv={conv} /></div>}
          {conv.messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>{m.caso ? <CaseView r={m.caso} /> : m.role === "assistant" && m.content ? <Markdown text={m.content} onCite={m.sources?.length ? (n) => { const s = m.sources!.find((x) => x.n === n); if (s) (s.url ? Promise.resolve(void window.open(s.url, "_blank", "noopener")) : openCitation(s.path, s.page)).catch((e) => setError({ text: String(e.message ?? e), canFallback: false })); } : undefined} /> : (m.content || (busy ? "…" : ""))}
              {((m as any).anexos?.length > 0 || (m.attachments?.length ?? 0) > 0) && <div className="hint"><Icone n="anexo" /> {((m as any).anexos ?? m.attachments?.map((a: any) => a.name)).join(", ")}</div>}
              {m.content && !busy && (
                <div className="msg-acoes">
                  <button className="ci-btn" onClick={() => copiar(i, m.content)} title="Copiar texto">{copiado === i ? <><Icone n="certo" /> Copiado</> : <><Icone n="copiar" /> Copiar</>}</button>
                  {m.role === "assistant" && i === ultimaResp && <button className="ci-btn" onClick={regenerar} title="Pedir de novo a resposta"><Icone n="regenerar" /> Regenerar</button>}
                  {m.role === "assistant" && !m.caso && (m.excertos?.length ?? 0) > 0 && <button className="ci-btn" aria-pressed={verif === i} onClick={() => setVerif(verif === i ? null : i)} title="Comparar cada frase com o excerto da fonte citada"><Icone n="verificar" /> Verificar</button>}
                  {m.role === "assistant" && !m.caso && leituraSuportada() && <button className="ci-btn" onClick={() => lerEmVozAlta(m.content)} onDoubleClick={pararLeitura} title="Ler em voz alta (voz do sistema, sem rede). Duplo clique para parar."><Icone n="som" /> Ler</button>}
                  {m.role === "assistant" && !(m.imagens?.auto || m.imagens?.t) && <button className="ci-btn" aria-expanded={gal === i} onClick={() => setGal(gal === i ? null : i)} title="Procurar imagens de exemplo sobre este tema na sua pasta e na Wikimedia Commons"><Icone n="olho" /> {m.imagens?.termos ? `Ver imagens: ${m.imagens.termos.pt}` : "Imagens"}</button>}
                  {m.role === "assistant" && !m.caso && !m.segunda && seg === null && <button className="ci-btn" onClick={() => segundaOpiniao(i)} title="O outro modelo (Gemini ↔ Ollama) responde à mesma pergunta e compara"><Icone n="balanca" /> 2.ª opinião</button>}
                  {m.role === "user" && (i === ultimaResp || i === ultimaResp - 1) && <button className="ci-btn" onClick={editarUltima} title="Editar e reenviar esta pergunta"><Icone n="editar" /> Editar</button>}
                </div>
              )}
              {m.role === "assistant" && m.content && (gal === i || m.imagens?.auto || m.imagens?.t) && <Galeria key={`${conv.id}-${i}-${m.t ?? 0}`} valor={m.imagens?.t || m.imagens?.auto ? m.imagens : { termos: m.imagens?.termos ?? sugerirTermos(conv.messages.slice(0, i + 1).map((y) => y.content)), auto: !!m.imagens?.termos }} onMudar={(v) => guardarImagens(conv.id, i, v)} onFechar={() => { setGal(null); if (m.imagens) guardarImagens(conv.id, i, { termos: m.imagens.termos }); }} />}
              {verif === i && m.excertos && <Verificacao texto={m.content} excertos={m.excertos} />}
              {(m.segunda || seg === i) && (
                <details className="segunda" open>
                  <summary><Icone n="balanca" /> 2.ª opinião {m.segunda ? `— ${m.segunda.provider === "gemini" ? "Gemini" : "Ollama"} (${m.segunda.modelo})` : "— a gerar…"}</summary>
                  <Markdown text={m.segunda?.texto ?? segTxt ?? ""} />
                  {seg === i && <button className="ci-btn" onClick={() => abort.current?.abort()}>Parar</button>}
                  <p className="hint">A 2.ª opinião usa a mesma conversa mas não volta a pesquisar fontes. Divergências são sinal para verificar nas fontes, não para escolher a resposta que mais agrada.</p>
                </details>
              )}
              {m.log && m.log.length > 0 && <ActivityLog events={m.log} live={false} />}
              {!m.caso && m.sources && m.sources.length > 0 && m.content && (
                <div className="sources">
                  {m.sources.map((s) => (
                    <button key={s.n} className="src" title={s.path} onClick={() => (s.url ? Promise.resolve(void window.open(s.url, "_blank")) : openCitation(s.path, s.page)).catch((e) => setError({ text: String(e.message ?? e), canFallback: false }))}>
                      [F{s.n}] {s.protocolo ? <><Icone n="estrela" cheio className="ico-prot" /> </> : ""}{s.title.slice(0, 70)}{s.year ? ` (${s.year})` : ""}{s.page ? ` · p.${s.page}` : ""}{fonteAntiga(s.year) ? <span className="selo-antigo" title={`Publicada há ${new Date().getFullYear() - s.year!} anos: confirme se há versão mais recente`}> <Icone n="ampulheta" /></span> : null}
                    </button>
                  ))}
                  {badCites(m.content, m.sources.length).length > 0 && <span className="badge warn">Citação inexistente: {badCites(m.content, m.sources.length).map((n) => `[F${n}]`).join(" ")}</span>}
                </div>
              )}
            </div>
          ))}
          {busy && <ActivityLog events={live} live startedAt={startRef.current} />}
          {error && (
            <div className="msg err" role="alert">{error.text}
              {error.canFallback && <> <button className="btn" onClick={() => run({ ...conv, messages: conv.messages.filter((m, i, a) => !(i === a.length - 1 && m.role === "assistant" && !m.content)) }, true)}>Continuar no Ollama</button></>}
            </div>
          )}
          {notice && !busy && (
            <div className="msg err" role="status">{notice}{" "}
              <button className="btn" onClick={() => run({ ...conv, messages: [...conv.messages, { role: "user", content: "Continua a resposta a partir de onde parou." }] })}>Continuar</button>
            </div>
          )}
          <div ref={endRef} />
        </div>
        {anexos.length > 0 && <div className="sources" aria-label="Anexos">{anexos.map((a, i) => <span key={i} className="src">{a.mime.startsWith("image/") ? <img src={dataUrl(a)} alt="" style={{ height: 28, verticalAlign: "middle", borderRadius: 4 }} /> : "PDF"} {a.name.slice(0, 24)} {a.mime.startsWith("image/") && <button className="ci-btn" style={{ padding: "1px 6px" }} disabled={!!ocr} title="Extrair o texto da imagem aqui no computador (OCR local, nada é enviado)" onClick={() => extrairTexto(i)}>{ocr?.i === i ? `${ocr.e}… ${Math.round(ocr.p * 100)}%` : <><Icone n="texto" /> Texto</>}</button>} <button style={{ all: "unset", cursor: "pointer" }} aria-label="Remover anexo" onClick={() => setAnexos(anexos.filter((_, k) => k !== i))}>×</button></span>)}</div>}
        {anexMsg && <span className="badge err" role="alert">{anexMsg}</span>}
        <div className="chat-input">
          <label className="btn" style={{ cursor: "pointer" }} title="Anexar imagem ou PDF (desidentificado)" aria-label="Anexar"><Icone n="anexo" /><input type="file" hidden multiple accept={ACCEPT} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} /></label>
          <MenuModelos input={input} setInput={setInput} ta={taRef} />
          <BotaoDitado set={(f) => setInput(f)} disabled={busy} />
          <textarea ref={taRef} value={input} rows={3} placeholder={window.innerWidth < 700 ? "Escreva aqui…" : "Escreva aqui… (Enter envia, Shift+Enter nova linha, Esc para) · Ctrl+V cola um print"} disabled={busy}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
          {busy ? <button className="btn" onClick={() => abort.current?.abort()} title="Parar (Esc)">Parar</button> : <button className="btn" onClick={() => send()}>Enviar</button>}
        </div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <label className="hint">Modo: <select value={modo} onChange={(e) => setModo(e.target.value as "rapida" | "caso")}><option value="rapida">Conversa rápida</option><option value="caso">Caso completo (multidisciplinar)</option></select></label>
          {used && <span className="hint">Fornecedor: {used}</span>}
          <label className="hint"><input type="checkbox" checked={useLib} onChange={(e) => { setUseLib(e.target.checked); saveSettings({ ...loadSettings(), use_library: e.target.checked }); }} /> Usar biblioteca local</label>
          <label className="hint"><input type="checkbox" checked={useExt} onChange={(e) => { setUseExt(e.target.checked); saveSettings({ ...loadSettings(), use_external: e.target.checked }); }} /> Pesquisar fontes externas (PubMed…)</label>
          <label className="hint" title="Quando pede uma imagem, os termos do tema (nunca o texto da conversa) são enviados à Wikimedia Commons"><input type="checkbox" checked={webImg} onChange={(e) => { setWebImg(e.target.checked); saveSettings({ ...loadSettings(), imagens_web: e.target.checked }); }} /> Imagens da Web (Wikimedia)</label>
        </div>
      </section>
    </div>
  );
}
