import { useEffect, useMemo, useRef, useState } from "react";
import { makeLLM } from "../../brain/llm";
import { callLLM } from "../../brain/llm";
import { createLog, ActEvent } from "../../brain/activity";
import { CaseResult, runCase } from "../../brain/orchestrator";
import { retrieveSources } from "../../brain/retrieve";
import { PROFILES } from "../../brain/prompts";
import { buildCaseText, CasoForm, emptyForm, formVazio } from "../../caso/build";
import { detectIdentifiers, redact } from "../../caso/deidentify";
import { caseToMarkdown } from "../../caso/export";
import { LABS, flagValue } from "../../caso/labs";
import { Attachment, LLMError } from "../../llm/types";
import { usePasteFiles } from "../../lib/paste";
import { ACCEPT, dataUrl, fileToAttachment, totalOk } from "../../lib/files";
import { base64ParaBlob, ocrImagem } from "../../lib/ocr";
import { Conversation, loadSettings, saveConversation } from "../../lib/store";
import ActivityLog from "../chat/ActivityLog";
import CaseView from "../chat/CaseView";
import { loadRascunho, saveRascunho } from "./rascunho";
import { Icone } from "../../lib/Icone";

const KINDS = ["ECG", "Radiografia", "TC", "Ecocardiograma", "Relatório / outro"];
const VISION_PROMPT = (k: string) => `Descreve de forma objetiva e sistemática o que vês neste exame (${k}), em português europeu. Não faças diagnóstico definitivo nem inventes valores: indica apenas achados visíveis, as tuas incertezas e o que não consegues avaliar. Se vires dados identificáveis do doente (nome, nº de utente, data de nascimento), diz que existem mas NÃO os repitas. Esta leitura será revista e corrigida por um profissional antes de ser usada.`;

const download = (name: string, text: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

export default function NovoCaso() {
  const [f, setF] = useState<CasoForm>(loadRascunho());
  const [anexos, setAnexos] = useState<Attachment[]>([]); const [kinds, setKinds] = useState<string[]>([]);
  const anexosRef = useRef<Attachment[]>([]); anexosRef.current = anexos;
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [live, setLive] = useState<ActEvent[]>([]); const startRef = useRef(0);
  const [res, setRes] = useState<{ r: CaseResult; texto: string } | null>(null); const [factos, setFactos] = useState<string[]>([]); const [ignorar, setIgnorar] = useState(false);

  useEffect(() => { saveRascunho(f); }, [f]);
  useEffect(() => { const h = () => setF(loadRascunho()); window.addEventListener("scc-rascunho", h); return () => window.removeEventListener("scc-rascunho", h); }, []);
  const up = (p: Partial<CasoForm>) => setF((x) => ({ ...x, ...p }));
  const texto = useMemo(() => buildCaseText(f), [f]);
  const achados = useMemo(() => detectIdentifiers(texto), [texto]);
  const vazio = formVazio(f);

  const addFiles = async (files: FileList | File[] | null) => {
    if (!files) return; setMsg("");
    for (const file of Array.from(files)) {
      try {
        const a = await fileToAttachment(file);
        if (!totalOk([...anexosRef.current, a])) { setMsg("Anexos demasiado grandes no total (máx. ≈18 MB)."); break; }
        setAnexos((l) => [...l, a]); setKinds((l) => [...l, /pdf/.test(a.mime) ? "Relatório / outro" : "ECG"]);
        setF((x) => ({ ...x, leituras: [...x.leituras, { nome: a.name, texto: "", confirmada: false }] }));
      } catch (e: any) { setMsg(e.message); }
    }
  };
  usePasteFiles((fs) => { addFiles(fs); }, !busy);
  const remover = (i: number) => { setAnexos(anexos.filter((_, k) => k !== i)); setKinds(kinds.filter((_, k) => k !== i)); up({ leituras: f.leituras.filter((_, k) => k !== i) }); };
  const setLeitura = (i: number, p: Partial<CasoForm["leituras"][0]>) => up({ leituras: f.leituras.map((l, k) => (k === i ? { ...l, ...p } : l)) });

  async function lerComIA(i: number) {
    const s = loadSettings();
    if (s.provider !== "ollama" && !window.confirm("A imagem/PDF vai ser enviada à IA (Gemini, na nuvem). Confirma que NÃO contém nome, nº de utente, data de nascimento ou outros dados identificáveis (verifique também o cabeçalho de ECG/ecografia)?")) return;
    setBusy(true); setMsg("A ler o exame com a IA…");
    try {
      const r = await callLLM(s, "És um assistente de leitura de exames clínicos. Sê rigoroso e prudente.", [{ role: "user", content: VISION_PROMPT(kinds[i]), attachments: [anexos[i]] }], { retries: 1 });
      setLeitura(i, { nome: `${kinds[i]} (${anexos[i].name})`, texto: r.text.trim(), confirmada: false }); setMsg("Leitura gerada. Reveja, corrija e confirme antes de analisar o caso.");
    } catch (e) { setMsg(e instanceof LLMError ? e.message : "Erro ao ler o exame."); }
    setBusy(false);
  }

  async function lerOcr(i: number) {
    setBusy(true); setMsg("A extrair o texto localmente (OCR)…");
    try {
      const t = await ocrImagem(base64ParaBlob(anexos[i].data, anexos[i].mime), (p, e) => setMsg(`${e}… ${Math.round(p * 100)}%`));
      if (t) { setLeitura(i, { nome: `${kinds[i]} (${anexos[i].name})`, texto: t, confirmada: false }); setMsg("Texto extraído (OCR local). Reveja e corrija antes de confirmar: o OCR pode trocar números."); }
      else setMsg("Não foi encontrado texto legível (o OCR não lê traçados de ECG nem imagens: use «Ler com IA»).");
    } catch (e: any) { setMsg(`Não foi possível extrair o texto: ${e?.message ?? e}`); }
    setBusy(false);
  }

  const redigir = () => {
    const R = (s: string) => redact(s);
    setF((x) => ({ ...x, motivo: R(x.motivo), historia: R(x.historia), antecedentes: R(x.antecedentes), medicacao: R(x.medicacao), alergias: R(x.alergias), labsExtra: R(x.labsExtra), leituras: x.leituras.map((l) => ({ ...l, texto: R(l.texto) })) }));
  };

  async function analisar(factsOverride?: string[]) {
    const s = loadSettings(); setBusy(true); setMsg(""); setLive([]); const log = createLog(setLive); startRef.current = Date.now();
    const ac = new AbortController();
    try {
      const r = await runCase(texto, PROFILES.geral.prompt, { llm: makeLLM(s, ac.signal, log.act), retrieve: (q) => retrieveSources(q, s, log.act), onStep: (m) => log.act("info", m) },
        factsOverride ? { factos: factsOverride.filter((x) => x.trim()), dados_em_falta: res?.r.facts.dados_em_falta ?? [] } : undefined);
      log.act("ok", `Concluído em ${(log.elapsed() / 1000).toFixed(1).replace(".", ",")} s.`);
      setRes({ r, texto }); setFactos(r.facts.factos);
      const conv: Conversation = { id: crypto.randomUUID(), profile: "geral", title: (f.motivo || "Caso").slice(0, 50), updated: Date.now(), messages: [{ role: "user", content: texto }, { role: "assistant", content: r.narrative, sources: r.sources, caso: r, log: log.events }] };
      await saveConversation(conv).catch(() => {});
    } catch (e) { setMsg(e instanceof LLMError ? e.message : "Erro ao analisar o caso."); }
    setLive([]); setBusy(false);
  }

  const naoConfirmadas = f.leituras.filter((l) => l.texto.trim() && !l.confirmada).length;
  const bloqueio = achados.length > 0 && !ignorar ? "Foram detetados possíveis identificadores." : naoConfirmadas ? `${naoConfirmadas} leitura(s) de exame por confirmar (não entram na análise).` : "";
  const T = (k: keyof CasoForm, label: string, rows = 2) => <label>{label}<textarea className="search" rows={rows} value={f[k] as string} onChange={(e) => up({ [k]: e.target.value } as any)} /></label>;
  const V = (k: keyof CasoForm["vitais"], label: string) => <label>{label}<input className="search" inputMode="decimal" value={f.vitais[k]} onChange={(e) => up({ vitais: { ...f.vitais, [k]: e.target.value } })} /></label>;
  const G = (k: keyof CasoForm["gaso"], label: string) => <label>{label}<input className="search" inputMode="decimal" value={f.gaso[k]} onChange={(e) => up({ gaso: { ...f.gaso, [k]: e.target.value } })} /></label>;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Novo caso</h3>
        <p className="hint">Use apenas dados <strong>desidentificados</strong>. O rascunho fica guardado neste browser.</p>
        <div className="grid2">
          <label>Idade (anos)<input className="search" inputMode="numeric" value={f.idade} onChange={(e) => up({ idade: e.target.value })} /></label>
          <label>Sexo<select className="search" value={f.sexo} onChange={(e) => up({ sexo: e.target.value })}><option value="">—</option><option>Masculino</option><option>Feminino</option></select></label>
        </div>
        {T("motivo", "Motivo / queixa principal")}{T("historia", "História da doença atual", 4)}{T("antecedentes", "Antecedentes pessoais")}{T("medicacao", "Medicação habitual")}{T("alergias", "Alergias", 1)}
        <h4>Sinais vitais</h4>
        <div className="grid2">{V("tas", "TA sistólica (mmHg)")}{V("tad", "TA diastólica (mmHg)")}{V("fc", "FC (bpm)")}{V("fr", "FR (cpm)")}{V("spo2", "SpO₂ (%)")}{V("temp", "Temperatura (°C)")}{V("gcs", "Glasgow")}{V("glicemia", "Glicemia (mg/dL)")}</div>
        <h4>Analíticas <span className="hint">(referências indicativas de adulto; os valores fora da referência são assinalados)</span></h4>
        <div className="grid2">{LABS.map((l) => {
          const raw = f.labs[l.id] ?? ""; const val = Number(raw.replace(",", ".")); const fl = raw.trim() && !Number.isNaN(val) ? flagValue(val, l.min, l.max) : "normal";
          return <label key={l.id}>{l.nome} ({l.unidade || "—"}) <span className="hint">ref. {l.min}–{l.max}</span>
            <input className="search" inputMode="decimal" style={fl !== "normal" ? { borderColor: "var(--red)" } : undefined} value={raw} onChange={(e) => up({ labs: { ...f.labs, [l.id]: e.target.value } })} />{fl !== "normal" && <span className="badge err">{fl}</span>}</label>;
        })}</div>
        {T("labsExtra", "Outras analíticas (texto livre)")}
        <h4>Gasometria</h4>
        <div className="grid2">{G("ph", "pH")}{G("pco2", "pCO₂ (mmHg)")}{G("po2", "pO₂ (mmHg)")}{G("hco3", "HCO₃⁻ (mmol/L)")}{G("be", "BE")}{G("lactato", "Lactato (mmol/L)")}{G("fio2", "FiO₂ (% ou fração)")}</div>
        <p className="hint">Preenchendo pO₂ e FiO₂ calcula-se a PaO₂/FiO₂; com Na⁺, Cl⁻ e HCO₃⁻ calcula-se o anion gap (cálculo em código).</p>
        {f.calculos.length > 0 && <><h4>Scores adicionados</h4>{f.calculos.map((c, i) => <div key={i} className="hint">• {c} <button className="src" onClick={() => up({ calculos: f.calculos.filter((_, k) => k !== i) })}>remover</button></div>)}</>}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Exames (ECG, RX, TC, eco, relatórios)</h3>
        <input type="file" accept={ACCEPT} multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <p className="hint"><strong>Ctrl+V</strong> cola um print copiado (não precisa de o gravar no PC); também pode arrastar ficheiros para aqui. PNG, JPG, WEBP ou PDF. A leitura por IA é <strong>assistida</strong>: só entra na análise depois de a rever e confirmar. O Ollama só lê imagens (não PDF).</p>
        {anexos.map((a, i) => (
          <div key={i} className="hit" style={{ alignItems: "flex-start", borderTop: "1px solid var(--border)", paddingTop: 8 }}>
            {a.mime.startsWith("image/") ? <img src={dataUrl(a)} alt={a.name} style={{ width: 120, borderRadius: 8 }} /> : <span className="badge">PDF</span>}
            <div style={{ flex: 1, minWidth: 260, display: "grid", gap: 6 }}>
              <strong>{a.name}</strong>
              <select className="search" value={kinds[i]} onChange={(e) => setKinds(kinds.map((k, j) => (j === i ? e.target.value : k)))}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="btn" disabled={busy} onClick={() => lerComIA(i)}>Ler com IA</button>{a.mime.startsWith("image/") && <button className="btn" disabled={busy} title="Extrai só o texto impresso (relatórios, análises), aqui no computador; nada é enviado" onClick={() => lerOcr(i)}><Icone n="texto" /> Extrair texto (local)</button>}<button className="src" onClick={() => remover(i)}>remover</button></div>
              <textarea className="search" rows={4} placeholder="Leitura (gerada pela IA ou escrita por si). Corrija o que for necessário." value={f.leituras[i]?.texto ?? ""} onChange={(e) => setLeitura(i, { texto: e.target.value, confirmada: false })} />
              <label className="hint"><input type="checkbox" disabled={!f.leituras[i]?.texto.trim()} checked={!!f.leituras[i]?.confirmada} onChange={(e) => setLeitura(i, { confirmada: e.target.checked })} /> Revi e corrigi esta leitura — integrar na análise</label>
            </div>
          </div>
        ))}
        {msg && <p className="hint" role="status">{msg}</p>}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Analisar</h3>
        <details><summary className="hint">Pré-visualizar o texto que será enviado à IA</summary><pre className="hint" style={{ whiteSpace: "pre-wrap" }}>{texto || "(vazio)"}</pre></details>
        {achados.length > 0 && (
          <div className="msg err" role="alert"><strong>Possíveis dados identificáveis:</strong> {[...new Set(achados.map((a) => `${a.tipo}: “${a.trecho}”`))].join(" · ")}
            <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}><button className="btn" onClick={redigir}>Substituir automaticamente</button>
              <label className="hint"><input type="checkbox" checked={ignorar} onChange={(e) => setIgnorar(e.target.checked)} /> Revi: não há dados identificáveis</label></div></div>
        )}
        {bloqueio && !achados.length && <p className="badge warn">{bloqueio}</p>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <button className="btn" disabled={busy || vazio || (achados.length > 0 && !ignorar)} onClick={() => analisar()}>{busy ? "A analisar…" : "Analisar caso completo"}</button>
          <button className="btn" disabled={busy} onClick={() => { if (window.confirm("Limpar o rascunho do caso?")) { setF(emptyForm()); setAnexos([]); setKinds([]); setRes(null); setIgnorar(false); } }}>Limpar rascunho</button>
        </div>
        {busy && <ActivityLog events={live} live startedAt={startRef.current} />}
      </div>

      {res && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Resultado</h3>
          <details open><summary><strong>Factos extraídos (editáveis)</strong></summary>
            {factos.map((x, i) => <div key={i} style={{ display: "flex", gap: 6, margin: "4px 0" }}><input className="search" style={{ flex: 1 }} value={x} onChange={(e) => setFactos(factos.map((y, k) => (k === i ? e.target.value : y)))} /><button className="src" onClick={() => setFactos(factos.filter((_, k) => k !== i))}>apagar</button></div>)}
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}><button className="src" onClick={() => setFactos([...factos, ""])}>+ facto</button><button className="btn" disabled={busy} onClick={() => analisar(factos)}>Reanalisar com estes factos</button></div>
          </details>
          <CaseView r={res.r} />
          <button className="btn" onClick={() => download(`caso-${new Date().toISOString().slice(0, 10)}.md`, caseToMarkdown(res.texto, res.r))}>Exportar para Markdown</button>
        </div>
      )}
    </div>
  );
}
