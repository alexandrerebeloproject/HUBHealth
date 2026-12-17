import { useEffect, useMemo, useState } from "react";
import { callLLM } from "../../brain/llm";
import { caseToMarkdown } from "../../caso/export";
import { listAllConversations, loadSettings } from "../../lib/store";
import { searchAll } from "../../sources";
import { casosDe, CasoRec } from "../../memoria/casos";
import { toBibtex, toRis, unicas } from "../../memoria/citacoes";
import { construirGrafo } from "../../memoria/grafo";
import { INVESTIGACAO_SYSTEM, investigacaoUser, InvestigacaoSug, parseInvestigacao, picoTexto } from "../../memoria/investigacao";
import { imprimir } from "../../memoria/pdf";
import { semelhantes } from "../../memoria/similar";
import { addIdeia, addNota, delIdeia, delNota, Ideia, listIdeias, listNotas, parseTags, setIdeia, setUsarMemoria, usarMemoria } from "../../memoria/store";

const TABS = ["Casos e semelhantes", "Notas", "Relações", "Investigação", "Exportar"];
const baixar = (nome: string, texto: string, tipo = "text/plain") => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome; a.click(); };
const useMem = () => { const [, f] = useState(0); useEffect(() => { const h = () => f((x) => x + 1); window.addEventListener("scc-memoria", h); return () => window.removeEventListener("scc-memoria", h); }, []); };
const sel = { color: "var(--text)", background: "rgba(2,11,31,.9)", border: "1px solid var(--border)", borderRadius: 6, padding: "6px" } as const;

function SeletorCaso({ casos, id, set }: { casos: CasoRec[]; id: string; set: (s: string) => void }) {
  return <select style={sel} aria-label="Caso" value={id} onChange={(e) => set(e.target.value)}><option value="">— escolher caso —</option>{casos.map((c) => <option key={c.id} value={c.id}>{c.titulo.slice(0, 70)}</option>)}</select>;
}

function Semelhantes({ casos }: { casos: CasoRec[] }) {
  const [id, setId] = useState(""); const c = casos.find((x) => x.id === id);
  const sim = useMemo(() => (c ? semelhantes(c, casos, 5) : []), [c, casos]);
  return (
    <div className="card" style={{ display: "grid", gap: 10 }}>
      <h3 style={{ marginTop: 0 }}>Recuperação de casos semelhantes</h3>
      {casos.length === 0 && <p className="hint">Ainda não há casos analisados. Use «Consulta Geral → Novo caso» ou o modo «Caso completo» no chat.</p>}
      {casos.length > 0 && <SeletorCaso casos={casos} id={id} set={setId} />}
      {c && <><p><strong>Hipótese principal:</strong> {c.hipotese || "—"}</p>{c.despercebido.length > 0 && <p className="hint">Poderia passar despercebido: {c.despercebido.slice(0, 3).join("; ")}</p>}
        <strong>Casos semelhantes</strong>{sim.length === 0 ? <p className="hint">Sem outros casos para comparar.</p> :
          <table style={{ width: "100%", fontSize: ".9rem" }}><tbody>{sim.map((s) => <tr key={s.caso.id}><td>{s.caso.titulo.slice(0, 60)}<div className="hint">{s.caso.hipotese.slice(0, 80)}</div></td><td align="center"><span className={`badge ${s.rel >= 0.5 ? "ok" : s.rel >= 0.3 ? "warn" : ""}`}>{Math.round(s.rel * 100)}%</span></td><td className="hint">{s.partilhados.join(", ")}</td></tr>)}</tbody></table>}</>}
    </div>
  );
}

function Notas({ casos }: { casos: CasoRec[] }) {
  useMem(); const [texto, setTexto] = useState(""); const [tags, setTags] = useState(""); const [escopo, setEscopo] = useState("global"); const [f, setF] = useState("");
  const notas = listNotas().filter((n) => (!f || n.escopo === f) );
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="card form" style={{ maxWidth: "none" }}>
        <h3 style={{ margin: 0 }}>Nova nota</h3>
        <p className="hint">Memória pessoal (global ou ligada a um caso). Fica só neste navegador. Não coloque dados identificáveis.</p>
        <label>Âmbito<select style={sel} value={escopo} onChange={(e) => setEscopo(e.target.value)}><option value="global">Global</option>{casos.map((c) => <option key={c.id} value={c.id}>Caso: {c.titulo.slice(0, 60)}</option>)}</select></label>
        <label>Nota<textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} style={{ background: "rgba(2,11,31,.7)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: 8 }} /></label>
        <label>Etiquetas (separadas por vírgula)<input type="text" value={tags} onChange={(e) => setTags(e.target.value)} /></label>
        <div><button className="btn" disabled={!texto.trim()} onClick={() => { addNota({ escopo, texto: texto.trim(), tags: parseTags(tags) }); setTexto(""); setTags(""); }}>Guardar nota</button></div>
        <label className="hint" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={usarMemoria()} onChange={(e) => setUsarMemoria(e.target.checked)} /> Usar as notas relevantes como contexto nas respostas (nunca como fonte citável)</label>
      </div>
      <div className="card">
        <select style={sel} aria-label="Filtrar" value={f} onChange={(e) => setF(e.target.value)}><option value="">Todas as notas</option><option value="global">Globais</option>{casos.map((c) => <option key={c.id} value={c.id}>{c.titulo.slice(0, 60)}</option>)}</select>
        {notas.length === 0 && <p className="hint">Sem notas.</p>}
        {notas.map((n) => <div key={n.id} className="hit"><div>{n.texto}</div><span className="hint">{n.escopo === "global" ? "Global" : `Caso: ${casos.find((c) => c.id === n.escopo)?.titulo.slice(0, 40) ?? "(apagado)"}`}{n.tags.length ? ` · #${n.tags.join(" #")}` : ""} · {new Date(n.criado).toLocaleDateString("pt-PT")}</span> <button className="src" onClick={() => delNota(n.id)}>apagar</button></div>)}
      </div>
    </div>
  );
}

function Relacoes({ casos }: { casos: CasoRec[] }) {
  const [todas, setTodas] = useState(false); const [sel1, setSel1] = useState<string | null>(null);
  const g = useMemo(() => construirGrafo(casos, { todasFontes: todas }), [casos, todas]); const by = new Map(g.nos.map((n) => [n.id, n]));
  const cor = { caso: "#4fc3f7", diagnostico: "#ffb74d", fonte: "#9be7a0" } as const; const no = sel1 ? by.get(sel1) : null;
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Vista de relações</h3>
      {casos.length === 0 ? <p className="hint">Sem casos analisados para relacionar.</p> : <>
        <p className="hint"><span style={{ color: cor.caso }}>●</span> caso · <span style={{ color: cor.diagnostico }}>●</span> hipótese principal · <span style={{ color: cor.fonte }}>●</span> fonte partilhada · linha tracejada = casos semelhantes
          {" "}<label><input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} /> mostrar todas as fontes</label></p>
        <svg viewBox="0 0 800 520" style={{ width: "100%", background: "rgba(2,11,31,.6)", borderRadius: 10 }} role="img" aria-label="Grafo de relações">
          {g.arestas.map((e, i) => { const a = by.get(e.a)!, b = by.get(e.b)!; return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.tipo === "semelhante" ? "#ff8a80" : "#567"} strokeWidth={1 + e.w} strokeDasharray={e.tipo === "semelhante" ? "5 4" : undefined} />; })}
          {g.nos.map((n) => <g key={n.id} onClick={() => setSel1(n.id)} style={{ cursor: "pointer" }}><circle cx={n.x} cy={n.y} r={n.tipo === "caso" ? 11 : 8} fill={cor[n.tipo]} stroke={sel1 === n.id ? "#fff" : "none"} strokeWidth={2} /><text x={n.x} y={n.y - 14} textAnchor="middle" fontSize="10" fill="#dfe9ff">{n.label.slice(0, 26)}</text></g>)}
        </svg>
        {no && <p><strong>{no.label}</strong> <span className="hint">({no.tipo})</span> · ligações: {g.arestas.filter((e) => e.a === no.id || e.b === no.id).map((e) => by.get(e.a === no.id ? e.b : e.a)?.label.slice(0, 30)).join("; ")}</p>}</>}
    </div>
  );
}

function Investigacao({ casos }: { casos: CasoRec[] }) {
  useMem(); const [id, setId] = useState(""); const [foco, setFoco] = useState(""); const [sug, setSug] = useState<InvestigacaoSug | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const [lit, setLit] = useState<Record<string, number> | null>(null); const c = casos.find((x) => x.id === id);
  const manual = { titulo: "", pergunta: "", P: "", I: "", C: "", O: "", desenho: "", notas: "" }; const [m, setM] = useState(manual);
  const gerar = async () => {
    if (!c) return; setBusy(true); setMsg(""); setSug(null); setLit(null);
    try { const r = await callLLM(loadSettings(), INVESTIGACAO_SYSTEM, [{ role: "user", content: investigacaoUser(c, foco) }], { json: true }); const p = parseInvestigacao(r.text); if (p) setSug(p); else setMsg("A resposta da IA não veio no formato esperado. Tente de novo."); }
    catch (e: any) { setMsg(e.message ?? "Erro ao gerar sugestões."); }
    setBusy(false);
  };
  const verificar = async () => {
    if (!sug?.palavrasChave) return; setMsg(""); const s = loadSettings();
    try { const r = await searchAll(sug.palavrasChave, s.sources as any, { ncbi: s.ncbi_key, s2: s.s2_key, youtube: s.youtube_key }, { limit: 15 }); const k: Record<string, number> = {}; r.items.forEach((i) => (k[i.evidence] = (k[i.evidence] ?? 0) + 1)); setLit({ total: r.items.length, ...k }); }
    catch (e: any) { setMsg(e.message ?? "Falha na pesquisa."); }
  };
  const ideias = listIdeias();
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="card" style={{ display: "grid", gap: 10 }}>
        <h3 style={{ margin: 0 }}>Oportunidades de investigação</h3>
        <p className="hint">A partir de um caso analisado, a IA propõe perguntas PICO, lacunas prováveis e desenhos de estudo. São sugestões a validar: as lacunas só se confirmam com pesquisa de literatura.</p>
        <SeletorCaso casos={casos} id={id} set={(x) => { setId(x); setSug(null); }} />
        {c?.oportunidades.length ? <p className="hint">Já sugerido na análise: {c.oportunidades.join("; ")}</p> : null}
        <input className="search" placeholder="Foco opcional (ex.: enfermagem, indicadores de qualidade, desfechos a 30 dias)" value={foco} onChange={(e) => setFoco(e.target.value)} />
        <div><button className="btn" disabled={!c || busy} onClick={gerar}>{busy ? "A gerar…" : "Gerar sugestões (IA)"}</button></div>
        {msg && <span className="badge err" role="alert">{msg}</span>}
        {sug && <>
          {sug.picos.map((p, i) => <div key={i} className="card" style={{ padding: 12 }}><strong>{p.titulo || `Pergunta ${i + 1}`}</strong><p>{p.pergunta || picoTexto(p)}</p><p className="hint">P: {p.P} · I: {p.I} · C: {p.C} · O: {p.O}<br />Desenho: {p.desenho}<br />{p.justificacao}</p>
            <button className="btn" onClick={() => addIdeia({ titulo: p.titulo || p.pergunta.slice(0, 60), pergunta: p.pergunta || picoTexto(p), P: p.P, I: p.I, C: p.C, O: p.O, desenho: p.desenho, notas: p.justificacao, origem: c?.titulo })}>Guardar como ideia</button></div>)}
          {sug.lacunas.length > 0 && <><strong>Lacunas prováveis (a verificar)</strong><ul>{sug.lacunas.map((l, i) => <li key={i}>{l}</li>)}</ul></>}
          {sug.desenhos.length > 0 && <><strong>Desenhos de estudo</strong><ul>{sug.desenhos.map((d, i) => <li key={i}><strong>{d.desenho}</strong> — {d.porque} <span className="hint">Limitações: {d.limitacoes}</span></li>)}</ul></>}
          {sug.palavrasChave && <p className="hint">Pesquisa sugerida: <code>{sug.palavrasChave}</code> <button className="btn" onClick={verificar}>Verificar na literatura</button></p>}
          {lit && <p className="hint">Resultados nas fontes ativas: {Object.entries(lit).map(([k, v]) => `${k === "total" ? "total" : k}: ${v}`).join(" · ")}. Poucos ECR/revisões sistemáticas sugerem espaço para investigar; confirme com uma pesquisa completa.</p>}</>}
      </div>
      <div className="card form" style={{ maxWidth: "none" }}>
        <h3 style={{ margin: 0 }}>Nova ideia (manual)</h3>
        {(["titulo", "P", "I", "C", "O", "desenho"] as const).map((k) => <label key={k}>{{ titulo: "Título", P: "População", I: "Intervenção / exposição", C: "Comparação", O: "Outcomes", desenho: "Desenho" }[k]}<input type="text" value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value })} /></label>)}
        <p className="hint">{picoTexto(m)}</p>
        <div><button className="btn" disabled={!m.titulo.trim() && !m.P.trim()} onClick={() => { addIdeia({ ...m, titulo: m.titulo || m.P.slice(0, 50), pergunta: picoTexto(m) }); setM(manual); }}>Guardar ideia</button></div>
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Lista de ideias ({ideias.length})</h3>
        {ideias.length === 0 && <p className="hint">Ainda sem ideias guardadas.</p>}
        {ideias.map((i: Ideia) => <div key={i.id} className="hit"><strong>{i.titulo}</strong> <select style={sel} aria-label="Estado" value={i.estado} onChange={(e) => setIdeia(i.id, { estado: e.target.value as Ideia["estado"] })}><option>ideia</option><option>a estudar</option><option>descartada</option></select>
          <div>{i.pergunta}</div><div className="hint">Desenho: {i.desenho || "—"}{i.origem ? ` · origem: ${i.origem.slice(0, 40)}` : ""}</div><button className="src" onClick={() => delIdeia(i.id)}>apagar</button></div>)}
        {ideias.length > 0 && <button className="btn" onClick={() => baixar("ideias-de-investigacao.md", `# Ideias de investigação\n\n${ideias.map((i) => `## ${i.titulo} (${i.estado})\n${i.pergunta}\n\n- P: ${i.P}\n- I: ${i.I}\n- C: ${i.C}\n- O: ${i.O}\n- Desenho: ${i.desenho}\n- Notas: ${i.notas}\n`).join("\n")}`, "text/markdown")}>Exportar ideias (Markdown)</button>}
      </div>
    </div>
  );
}

function Exportar({ casos }: { casos: CasoRec[] }) {
  const [id, setId] = useState(""); const [msg, setMsg] = useState(""); const c = casos.find((x) => x.id === id);
  let md = ""; let mdErro = ""; if (c) { try { md = caseToMarkdown(c.texto, c.caso, new Date(c.updated)); } catch { mdErro = "Este caso está incompleto e não pôde ser convertido para Markdown/PDF."; } } const refs = c ? c.fontes : casos.flatMap((x) => x.fontes);
  const backup = () => baixar(`memoria-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ versao: 1, notas: listNotas(), ideias: listIdeias() }, null, 2), "application/json");
  const restaurar = async (f: File | undefined) => { if (!f) return; try { const o = JSON.parse(await f.text()); if (!Array.isArray(o.notas) || !Array.isArray(o.ideias)) throw new Error("Ficheiro inválido."); localStorage.setItem("scc.memoria.notas.v1", JSON.stringify(o.notas)); localStorage.setItem("scc.memoria.ideias.v1", JSON.stringify(o.ideias)); window.dispatchEvent(new Event("scc-memoria")); setMsg(`Restaurado: ${o.notas.length} notas e ${o.ideias.length} ideias.`); } catch (e: any) { setMsg(e.message ?? "Erro ao restaurar."); } };
  return (
    <div className="card" style={{ display: "grid", gap: 10 }}>
      <h3 style={{ margin: 0 }}>Exportar e citar</h3>
      <SeletorCaso casos={casos} id={id} set={setId} />
      <p className="hint">{c ? "Caso selecionado." : "Sem caso selecionado: as citações são de todos os casos."} {unicas(refs).length} referências únicas. Os campos exportados são os guardados (título, ano, DOI, ligação, tipo): autores e revista não são guardados.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" disabled={!md} onClick={() => baixar(`caso-${new Date(c!.updated).toISOString().slice(0, 10)}.md`, md, "text/markdown")}>Markdown</button>
        <button className="btn" disabled={!md} onClick={() => { try { imprimir(c!.titulo, md); } catch (e: any) { setMsg(e.message); } }}>PDF (imprimir / guardar como PDF)</button>
        <button className="btn" disabled={!refs.length} onClick={() => baixar("referencias.bib", toBibtex(refs), "application/x-bibtex")}>BibTeX</button>
        <button className="btn" disabled={!refs.length} onClick={() => baixar("referencias.ris", toRis(refs), "application/x-research-info-systems")}>RIS</button>
      </div>
      {mdErro && <span className="badge warn" role="alert">{mdErro}</span>}
      <h4 style={{ marginBottom: 0 }}>Cópia de segurança da memória</h4>
      <p className="hint">Notas e ideias ficam neste navegador. Guarde uma cópia de vez em quando (JSON).</p>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><button className="btn" onClick={backup}>Guardar cópia</button><label className="btn" style={{ cursor: "pointer" }}>Restaurar cópia<input type="file" hidden accept="application/json" onChange={(e) => { restaurar(e.target.files?.[0]); e.target.value = ""; }} /></label></div>
      {msg && <p className="hint" role="status">{msg}</p>}
    </div>
  );
}

export default function Memoria() {
  const [tab, setTab] = useState(0); const [casos, setCasos] = useState<CasoRec[]>([]);
  useEffect(() => { listAllConversations().then((l) => setCasos(casosDe(l))).catch(() => {}); }, [tab]);
  return (
    <div>
      <div className="tabs" role="tablist" style={{ padding: 0, marginBottom: 12 }}>{TABS.map((t, i) => <button key={t} role="tab" aria-selected={tab === i} className={`tab ${tab === i ? "active" : ""}`} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 0 && <Semelhantes casos={casos} />}{tab === 1 && <Notas casos={casos} />}{tab === 2 && <Relacoes casos={casos} />}{tab === 3 && <Investigacao casos={casos} />}{tab === 4 && <Exportar casos={casos} />}
    </div>
  );
}
