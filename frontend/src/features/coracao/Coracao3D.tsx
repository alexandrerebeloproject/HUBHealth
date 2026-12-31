import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icone } from "../../lib/Icone";
import { usePedido } from "../../lib/pedido";
import { ATRIBUICAO, CAMADAS, Camada, ESTRUTURAS, LIGACOES_ATRIBUICAO, porId } from "../../coracao/estruturas";
import { CORTES, Corte, VISTAS } from "../../coracao/geometria";
import { PROCEDIMENTOS, Vista } from "../../coracao/procedimentos";
import { TEMAS_FISIO } from "../../coracao/ciclo";
import type { CenaCoracao, Opcoes, Rotulo } from "../../coracao/cena";
import CicloGrafico, { CicloRef } from "./CicloGrafico";

type Modo = "anatomia" | "fisiologia" | "procedimentos";
const sem = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const CAM_BASE: Camada[] = ["camaras", "valvulas", "papilares", "arterias", "veias", "vasos"];
const BASE: Partial<Opcoes> = { camadas: CAM_BASE, ocultas: [], expandir: 0, expCamadas: null, afastadas: [], corte: "nenhum", desvio: 0, transparencia: 0, selecionada: null, isolar: false, bater: false, fluxo: false, eletrica: false, perfusao: false, pausa: false, vel: 1, bpm: 70, proc: null };
const TEMA: Record<string, { o: Partial<Opcoes>; vista: Vista; zoom?: number; alvo?: [number, number, number] }> = {
  ciclo: { o: { bater: true, corte: "quatro", fluxo: true, vel: 0.25, camadas: CAM_BASE }, vista: "quatro", zoom: 1.25 },
  fluxo: { o: { bater: true, fluxo: true, vel: 0.5, camadas: ["camaras", "valvulas", "vasos"] }, vista: "anterior", zoom: 1.05 },
  eletrica: { o: { eletrica: true, bater: false, vel: 0.12, camadas: ["camaras", "conducao"] }, vista: "oae", zoom: 1.3, alvo: [-0.3, 0.2, 0] },
  coronaria: { o: { bater: true, perfusao: true, vel: 0.5, camadas: ["camaras", "arterias", "vasos"] }, vista: "oad", zoom: 1.2, alvo: [0.2, 0.2, 0] },
};
const GRUPOS = [...new Set(PROCEDIMENTOS.map((p) => p.grupo))];

export default function Coracao3D() {
  const caixa = useRef<HTMLDivElement>(null), palco = useRef<HTMLDivElement>(null), cena = useRef<CenaCoracao | null>(null), graf = useRef<CicloRef>(null);
  const [o, setO] = useState<Partial<Opcoes>>({ ...BASE, legendas: "principais" }); const [modo, setModo] = useState<Modo>("anatomia"); const [estado, setEstado] = useState<"a carregar" | "pronto" | "erro">("a carregar"); const [erro, setErro] = useState("");
  const [q, setQ] = useState(""); const [tema, setTema] = useState("ciclo"); const [proc, setProc] = useState<string | null>(null); const [passo, setPasso] = useState(0); const [vez, setVez] = useState(0); const [nums, setNums] = useState<Rotulo[]>([]); const [creditos, setCreditos] = useState(false);
  const mudar = useCallback((n: Partial<Opcoes>) => setO((a) => ({ ...a, ...n })), []); const sel = o.selecionada ? porId.get(o.selecionada) ?? null : null; const P = PROCEDIMENTOS.find((p) => p.id === proc) ?? null;

  useEffect(() => { // motor 3D (só se descarrega quando se abre esta aba)
    let vivo = true; (async () => {
      try {
        const { CenaCoracao } = await import("../../coracao/cena"); if (!vivo || !palco.current) return;
        const c = new CenaCoracao(palco.current, { selecionar: (id) => mudar({ selecionada: id, ...(id ? {} : { isolar: false }) }), quadro: (t, e) => graf.current?.por(t, e), rotulos: setNums }); cena.current = c;
        if (import.meta.env.DEV) (window as any).__cena = c; // só no servidor de desenvolvimento
        await c.carregar(); if (vivo) { setEstado("pronto"); if (!c.enquadrada) c.vista("anterior", 1.08); }
      } catch (e: any) { if (vivo) { setEstado("erro"); setErro(String(e?.message ?? e)); } }
    })();
    return () => { vivo = false; cena.current?.destruir(); cena.current = null; };
  }, [mudar]);
  useEffect(() => { cena.current?.definir({ ...o, proc: modo === "procedimentos" && P ? { p: P, passo, vez } : null }); }, [o, modo, P, passo, vez, estado]);
  useEffect(() => { // cabe sempre no ecrã
    const el = caixa.current; if (!el) return; const sc = el.closest(".content"); const medir = () => { const r = el.getBoundingClientRect(); const fundo = sc ? sc.getBoundingClientRect().bottom : window.innerHeight; el.style.setProperty("--c3d-h", `${Math.max(440, Math.floor(fundo - r.top - (sc?.scrollTop ?? 0) - 12))}px`); };
    medir(); window.addEventListener("resize", medir); return () => window.removeEventListener("resize", medir);
  }, []);

  const irModo = (m: Modo) => { setModo(m); if (m === "fisiologia") irTema(tema); else { setO((a) => ({ ...BASE, legendas: a.legendas })); if (m === "anatomia") cena.current?.vista("anterior", 1.08); else if (proc) setVez((v) => v + 1); else cena.current?.vista("anterior", 1); } };
  const irTema = (id: string) => { setTema(id); const t = TEMA[id]; setO((a) => ({ ...BASE, legendas: a.legendas, ...t.o })); cena.current?.vista(t.vista, t.zoom, t.alvo); };
  const abrirProc = (id: string | null) => { setModo("procedimentos"); setProc(id); setPasso(0); setVez((v) => v + 1); setO((a) => ({ ...BASE, legendas: a.legendas === "nenhuma" ? "principais" : a.legendas })); if (!id) cena.current?.vista("anterior", 1); };
  const irPasso = (n: number) => { if (!P) return; setPasso(Math.max(0, Math.min(P.passos.length - 1, n))); setVez((v) => v + 1); };
  const escolher = (id: string) => { const e = porId.get(id)!; if (modo !== "anatomia") { setModo("anatomia"); } setO((a) => ({ ...(modo !== "anatomia" ? { ...BASE, legendas: a.legendas } : a), selecionada: id, ocultas: (a.ocultas ?? []).filter((x) => x !== id), camadas: (a.camadas ?? CAM_BASE).includes(e.camada) ? a.camadas ?? CAM_BASE : [...(a.camadas ?? CAM_BASE), e.camada] })); setTimeout(() => cena.current?.focar(id), 30); };
  usePedido("coracao", (id) => { const [t, v] = id.split(":"); if (t === "proc") abrirProc(v); else if (t === "fisio") { setModo("fisiologia"); irTema(v); } else if (porId.has(v)) escolher(v); });

  const navegaveis = useMemo(() => ESTRUTURAS.filter((e) => (o.camadas ?? CAM_BASE).includes(e.camada)), [o.camadas]);
  const viz = (d: number) => { const i = navegaveis.findIndex((e) => e.id === o.selecionada); const n = navegaveis[(i + d + navegaveis.length) % navegaveis.length] ?? navegaveis[0]; if (n) escolher(i < 0 && d < 0 ? navegaveis[navegaveis.length - 1].id : n.id); };
  const lista = useMemo(() => { const k = sem(q.trim()); return ESTRUTURAS.filter((e) => !k || sem(`${e.nome} ${CAMADAS.find((c) => c.id === e.camada)!.nome} ${e.clinica}`).includes(k)); }, [q]);
  const alterna = (l: string[] | undefined, x: string) => ((l ?? []).includes(x) ? (l ?? []).filter((y) => y !== x) : [...(l ?? []), x]);
  const foto = () => { const u = cena.current?.imagem(); if (!u) return; const a = document.createElement("a"); a.href = u; a.download = `coracao-3d-${sel?.id ?? P?.id ?? modo}.png`; a.click(); };
  const repor = () => { if (modo === "procedimentos" && P) { irPasso(0); return; } if (modo === "fisiologia") { irTema(tema); return; } setO((a) => ({ ...BASE, legendas: a.legendas })); setQ(""); cena.current?.vista("anterior", 1.08); };
  const Seg = <T extends string>({ v, ops, on, rot }: { v: T; ops: [T, string][]; on: (x: T) => void; rot: string }) => <div className="c3d-seg" role="group" aria-label={rot}>{ops.map(([k, n]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => on(k)}>{n}</button>)}</div>;
  const cb = (id: Camada) => { const on = (o.camadas ?? []).includes(id); const c = CAMADAS.find((x) => x.id === id)!; return <button key={id} type="button" className="c3d-cam" aria-pressed={on} onClick={() => mudar({ camadas: alterna(o.camadas, id) as Camada[] })}><i style={{ background: c.cor }} />{c.nome}</button>; };

  return (
    <div className="c3d" ref={caixa}>
      <div className="c3d-palco">
        <div className="c3d-cena" ref={palco} data-estado={estado} />
        {estado === "a carregar" && <div className="c3d-espera" role="status"><Icone n="coracao" /> A preparar o coração 3D…</div>}
        {estado === "erro" && <div className="c3d-espera" role="alert"><Icone n="alerta" /> Não foi possível mostrar o 3D neste browser. Confirme que a aceleração gráfica (WebGL) está ligada. <small>{erro}</small></div>}
        <div className="c3d-topo">
          <select aria-label="Vista" value="" onChange={(e) => cena.current?.vista(e.target.value as Vista, 1.1)}><option value="" disabled>Vista…</option>{Object.entries(VISTAS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}</select>
          <Seg rot="Legendas" v={o.legendas ?? "principais"} on={(x) => mudar({ legendas: x })} ops={[["nenhuma", "Sem legendas"], ["principais", "Principais"], ["todas", "Todas"]]} />
          <span className="c3d-esp" />
          <button type="button" className="c3d-ib" title="Aproximar" aria-label="Aproximar" onClick={() => cena.current?.zoom(1.25)}>+</button>
          <button type="button" className="c3d-ib" title="Afastar" aria-label="Afastar" onClick={() => cena.current?.zoom(0.8)}>−</button>
          <button type="button" className="c3d-ib" title="Guardar imagem" aria-label="Guardar imagem" onClick={foto}><Icone n="descarregar" /></button>
          <button type="button" className="c3d-ib" title="Repor tudo" aria-label="Repor tudo" onClick={repor}><Icone n="regenerar" /></button>
        </div>
        {modo !== "procedimentos" && <div className="c3d-nav"><button type="button" aria-label="Estrutura anterior" onClick={() => viz(-1)}><Icone n="esquerda" /></button><span aria-live="polite">{sel?.nome ?? "Escolha uma estrutura"}</span><button type="button" aria-label="Estrutura seguinte" onClick={() => viz(1)}><Icone n="direita" /></button></div>}
        {modo === "procedimentos" && P && <div className="c3d-nav"><button type="button" aria-label="Passo anterior" disabled={passo === 0} onClick={() => irPasso(passo - 1)}><Icone n="esquerda" /></button><span aria-live="polite">{passo + 1}/{P.passos.length} · {P.passos[passo].titulo}</span><button type="button" aria-label="Passo seguinte" disabled={passo === P.passos.length - 1} onClick={() => irPasso(passo + 1)}><Icone n="direita" /></button></div>}
        <button type="button" className="c3d-cred" aria-expanded={creditos} onClick={() => setCreditos((x) => !x)}>Créditos</button>
        {creditos && <div className="c3d-credtxt"><p>{ATRIBUICAO}</p><p>{LIGACOES_ATRIBUICAO.map(([n, u]) => <a key={u} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p></div>}
      </div>

      <div className="c3d-lado">
        <div className="c3d-modos" role="tablist" aria-label="Modo">{([["anatomia", "Anatomia"], ["fisiologia", "Fisiologia"], ["procedimentos", "Procedimentos"]] as [Modo, string][]).map(([k, n]) => <button key={k} role="tab" aria-selected={modo === k} onClick={() => irModo(k)}>{n}</button>)}</div>
        <div className="c3d-corpo">
          {nums.length > 0 && <ol className="c3d-nums">{nums.map((r) => <li key={r.id}><b style={{ background: r.cor }}>{r.n}</b>{porId.has(r.id) ? <button type="button" onClick={() => mudar({ selecionada: r.id })}>{r.nome}</button> : r.nome}</li>)}</ol>}
          {sel && modo !== "procedimentos" && <section className="c3d-ficha" aria-label="Ficha da estrutura">
            <header><h4>{sel.nome}</h4><button type="button" className="c3d-ib" aria-label="Fechar ficha" onClick={() => mudar({ selecionada: null, isolar: false })}><Icone n="errado" /></button></header>
            <p>{sel.desc}</p><p><b>Função.</b> {sel.funcao}</p><p><b>Na prática clínica.</b> {sel.clinica}</p>
            <div className="c3d-acoes"><button type="button" aria-pressed={!!o.isolar} onClick={() => mudar({ isolar: !o.isolar })}>Isolar</button><button type="button" aria-pressed={(o.afastadas ?? []).includes(sel.id)} onClick={() => mudar({ afastadas: alterna(o.afastadas, sel.id) })}>Afastar peça</button><button type="button" onClick={() => mudar({ ocultas: [...(o.ocultas ?? []), sel.id], selecionada: null, isolar: false })}>Ocultar</button></div>
          </section>}

          {modo === "anatomia" && <>
            {(o.ocultas ?? []).length > 0 && <p className="c3d-aviso">{(o.ocultas ?? []).length} estrutura(s) oculta(s). <button type="button" onClick={() => mudar({ ocultas: [] })}>Mostrar tudo</button></p>}
            <label className="c3d-desl"><span>Expandir <em>{Math.round((o.expandir ?? 0) * 100)}%</em></span><input type="range" min={0} max={1} step={0.01} value={o.expandir ?? 0} onChange={(e) => mudar({ expandir: +e.target.value })} /></label>
            <div className="c3d-chips" role="group" aria-label="O que expandir"><button type="button" aria-pressed={!o.expCamadas} onClick={() => mudar({ expCamadas: null, expandir: o.expandir || 0.7 })}>Tudo</button>{CAMADAS.slice(0, 6).map((c) => <button key={c.id} type="button" aria-pressed={!!o.expCamadas?.includes(c.id)} onClick={() => { const n = alterna(o.expCamadas ?? [], c.id) as Camada[]; mudar({ expCamadas: n.length ? n : null, expandir: n.length ? o.expandir || 0.7 : 0 }); }}>{c.nome}</button>)}</div>
            <h5>Corte</h5>
            <Seg rot="Corte" v={o.corte ?? "nenhum"} on={(x) => { mudar({ corte: x, desvio: 0 }); if (x !== "nenhum") cena.current?.vista(x === "quatro" ? "quatro" : x === "frontal" ? "anterior" : x === "longo" ? "esquerda" : "oae", x === "frontal" ? 1.15 : 1.25, [0.4, -0.2, 0]); }} ops={[["nenhum", "Inteiro"], ...(Object.keys(CORTES) as Exclude<Corte, "nenhum">[]).map((k) => [k, CORTES[k].nome] as [Corte, string])]} />
            {o.corte !== "nenhum" && <label className="c3d-desl"><span>Profundidade do corte</span><input type="range" min={-3.5} max={3.5} step={0.05} value={o.desvio ?? 0} onChange={(e) => mudar({ desvio: +e.target.value })} /></label>}
            <label className="c3d-desl"><span>Transparência <em>{Math.round((o.transparencia ?? 0) * 100)}%</em></span><input type="range" min={0} max={1} step={0.05} value={o.transparencia ?? 0} onChange={(e) => mudar({ transparencia: +e.target.value })} /></label>
            <h5>Mostrar</h5><div className="c3d-cams">{CAMADAS.map((c) => cb(c.id))}</div>
            <button type="button" className="c3d-bater" aria-pressed={!!o.bater} onClick={() => mudar({ bater: !o.bater })}><Icone n="coracao" cheio={!!o.bater} /> {o.bater ? "Parar batimento" : "Pôr a bater"}</button>
            <h5>Estruturas</h5><input className="c3d-q" type="search" placeholder="Procurar (ex.: papilar, trombo)…" aria-label="Procurar estrutura" value={q} onChange={(e) => setQ(e.target.value)} />
            {CAMADAS.map((c) => { const l = lista.filter((e) => e.camada === c.id); return l.length > 0 && <details key={c.id} className="c3d-grupo" open={!!q || sel?.camada === c.id}><summary><i style={{ background: c.cor }} />{c.nome} <small>{l.length}</small></summary><ul>{l.map((e) => <li key={e.id}><button type="button" aria-pressed={o.selecionada === e.id} onClick={() => escolher(e.id)}>{e.nome}</button></li>)}</ul></details>; })}
            {!lista.length && <p className="hint">Nada encontrado.</p>}
          </>}

          {modo === "fisiologia" && <>
            <div className="c3d-chips" role="group" aria-label="Tema">{TEMAS_FISIO.map((t) => <button key={t.id} type="button" aria-pressed={tema === t.id} onClick={() => irTema(t.id)}>{t.nome}</button>)}</div>
            <CicloGrafico ref={graf} bpm={o.bpm ?? 70} pausa={!!o.pausa} onIr={(t) => { mudar({ pausa: true }); cena.current?.irPara(t); }} />
            <div className="c3d-ctl"><button type="button" className="c3d-play" onClick={() => mudar({ pausa: !o.pausa })}><Icone n={o.pausa ? "reproduzir" : "parar"} /> {o.pausa ? "Continuar" : "Pausar"}</button>
              <label className="c3d-desl"><span>Frequência <em>{o.bpm}/min</em></span><input type="range" min={40} max={180} step={5} value={o.bpm ?? 70} onChange={(e) => mudar({ bpm: +e.target.value })} /></label>
              <label className="c3d-desl"><span>Velocidade <em>{Math.round((o.vel ?? 1) * 100)}%</em></span><input type="range" min={0.05} max={1} step={0.01} value={o.vel ?? 1} onChange={(e) => mudar({ vel: +e.target.value })} /></label></div>
            <ul className="c3d-txt">{TEMAS_FISIO.find((t) => t.id === tema)!.texto.map((x) => <li key={x}>{x}</li>)}</ul>
            {tema !== "eletrica" && <Seg rot="Corte" v={o.corte ?? "nenhum"} on={(x) => mudar({ corte: x })} ops={[["nenhum", "Inteiro"], ["quatro", "Quatro câmaras"], ["longo", "Eixo longo"]]} />}
          </>}

          {modo === "procedimentos" && !P && <>{GRUPOS.map((g) => <div key={g}><h5>{g}</h5><ul className="c3d-procs">{PROCEDIMENTOS.filter((p) => p.grupo === g).map((p) => <li key={p.id}><button type="button" onClick={() => abrirProc(p.id)}><b>{p.nome}</b><small>{p.resumo}</small></button></li>)}</ul></div>)}</>}
          {modo === "procedimentos" && P && <>
            <button type="button" className="c3d-volta" onClick={() => abrirProc(null)}><Icone n="esquerda" /> Todos os procedimentos</button>
            <h4>{P.nome}</h4><p className="c3d-res">{P.resumo}</p>
            <ol className="c3d-passos">{P.passos.map((s, i) => <li key={s.titulo} aria-current={i === passo ? "step" : undefined}><button type="button" onClick={() => irPasso(i)}><b>{i + 1}</b>{s.titulo}</button>{i === passo && <div><p>{s.texto}</p>{s.valores && <p className="c3d-val"><Icone n="grafico" /> {s.valores}</p>}{s.atencao && <p className="c3d-at"><Icone n="alerta" /> {s.atencao}</p>}</div>}</li>)}</ol>
            <div className="c3d-acoes"><button type="button" onClick={() => setVez((v) => v + 1)}><Icone n="regenerar" /> Repetir passo</button>{passo < P.passos.length - 1 && <button type="button" className="forte" onClick={() => irPasso(passo + 1)}>Passo seguinte</button>}</div>
            {([["Acesso", P.acesso], ["Indicações", P.indicacoes], ["Complicações", P.complicacoes], ["Vigilância de enfermagem", P.vigilancia]] as const).map(([t, x]) => <details key={t} className="c3d-grupo"><summary>{t}</summary><p>{x}</p></details>)}
            <p className="c3d-nota">Referência para as indicações: {P.ref}. Confirme sempre na versão em vigor.</p>
          </>}
          <p className="c3d-nota">Modelo e texto para ensino. Não substituem os protocolos do serviço nem a formação prática.</p>
        </div>
      </div>
    </div>
  );
}
