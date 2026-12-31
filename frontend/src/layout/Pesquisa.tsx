import { useEffect, useMemo, useRef, useState } from "react";
import { CALCS } from "../calc/calculators";
import { CARDIO_CALCS } from "../calc/cardio";
import { DIALISE_CALCS } from "../calc/dialise";
import { GASO_CALCS } from "../calc/gasometria";
import { ESTAT_CALCS } from "../calc/estatistica";
import { listAllConversations } from "../lib/store";
import { pedirAbrir } from "../lib/pedido";
import { casosDe } from "../memoria/casos";
import { listNotas } from "../memoria/store";
import { listar as listarMedia } from "../media/store";
import { nomeVisivel } from "../media/itens";
import { PROFILES } from "../brain/prompts";
import { CROSS_TABS, MAIN_TABS, SUBTABS } from "./nav";
import { listarRefs } from "../evidencia/refs";
import { Entrada, excerto, procurar } from "./indice";
import { irPara, rotaDoPerfil } from "./rota";

function seccoes(): Entrada[] {
  const l: Entrada[] = [];
  for (const t of [...MAIN_TABS, ...CROSS_TABS]) l.push({ tipo: "Secção", titulo: t.label, texto: "desc" in t ? String(t.desc) : "", rota: { section: t.id, sub: 0 } });
  for (const [sec, subs] of Object.entries(SUBTABS)) {
    const nome = [...MAIN_TABS, ...CROSS_TABS].find((t) => t.id === sec)?.label ?? sec;
    subs!.forEach((s, i) => (i || sec === "cardio") && l.push({ tipo: "Secção", titulo: `${nome} › ${s}`, texto: s, rota: { section: sec as any, sub: i } }));
  }
  return l;
}

async function construir(): Promise<Entrada[]> {
  const l = seccoes();
  for (const c of [...CALCS, ...CARDIO_CALCS, ...DIALISE_CALCS, ...GASO_CALCS, ...ESTAT_CALCS]) l.push({ tipo: "Calculadora", titulo: c.nome, texto: c.descricao, detalhe: c.descricao, rota: { section: "geral", sub: 2 }, pedido: ["calc", c.id] });
  const [{ ESTRUTURAS }, { PROCEDIMENTOS }, { TEMAS_FISIO }] = await Promise.all([import("../coracao/estruturas"), import("../coracao/procedimentos"), import("../coracao/ciclo")]);
  const c3d = { section: "biblioteca" as const, sub: 0 };
  for (const p of PROCEDIMENTOS) l.push({ tipo: "Coração 3D", titulo: p.nome, texto: `${p.nome} ${p.resumo} ${p.grupo} cateterismo procedimento`, detalhe: p.resumo, rota: c3d, pedido: ["coracao", `proc:${p.id}`] });
  for (const t of TEMAS_FISIO) l.push({ tipo: "Coração 3D", titulo: t.nome, texto: `${t.nome} fisiologia ${t.texto.join(" ")}`, detalhe: "Fisiologia", rota: c3d, pedido: ["coracao", `fisio:${t.id}`] });
  for (const e of ESTRUTURAS) l.push({ tipo: "Coração 3D", titulo: e.nome, texto: `${e.nome} anatomia ${e.desc}`, detalhe: e.funcao, rota: c3d, pedido: ["coracao", `est:${e.id}`] });
  const convs = await listAllConversations().catch(() => []);
  const casos = new Set(casosDe(convs).map((c) => c.id));
  for (const c of convs) {
    const txt = c.messages.map((m) => m.content).join("\n");
    l.push({ tipo: casos.has(c.id) ? "Caso" : "Conversa", titulo: c.title, detalhe: `${PROFILES[c.profile]?.titulo ?? c.profile} · ${new Date(c.updated).toLocaleDateString("pt-PT")}`, texto: txt, rota: rotaDoPerfil(c.profile), pedido: ["conversa", c.id] });
  }
  for (const n of listNotas()) l.push({ tipo: "Nota", titulo: n.texto.slice(0, 70), texto: `${n.texto} ${n.tags.join(" ")}`, detalhe: n.tags.map((t) => `#${t}`).join(" "), rota: { section: "memoria", sub: 0 }, pedido: ["memoria-tab", "1"] });
  for (const m of listarMedia()) l.push({ tipo: "Biblioteca", titulo: nomeVisivel(m.titulo), texto: `${m.titulo} ${m.etiquetas.join(" ")} ${m.notas} ${m.marcas.map((x) => x.texto).join(" ")}`, detalhe: m.tipo === "video" ? "Vídeo" : "Modelo 3D", rota: { section: "biblioteca", sub: 0 }, pedido: ["media", m.id] });
  for (const r of listarRefs()) l.push({ tipo: "Referência", titulo: r.titulo, texto: `${r.titulo} ${r.autores.join(" ")} ${r.revista ?? ""} ${r.notas} ${r.colecoes.join(" ")}`, detalhe: `${r.autores[0] ?? ""}${r.ano ? ` · ${r.ano}` : ""} · ${r.estado}`, rota: { section: "evidencia", sub: 1 }, pedido: ["ficha", r.id] });
  return l;
}

/** Paleta de pesquisa global (Ctrl+K). */
export default function Pesquisa({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  const [q, setQ] = useState(""); const [todas, setTodas] = useState<Entrada[]>(seccoes()); const [sel, setSel] = useState(0);
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { if (aberta) { setQ(""); setSel(0); construir().then(setTodas); setTimeout(() => inp.current?.focus(), 0); } }, [aberta]);
  const res = useMemo(() => procurar(q, todas), [q, todas]);
  if (!aberta) return null;
  const abrir = (e: Entrada) => { fechar(); irPara(e.rota); if (e.pedido) setTimeout(() => pedirAbrir(e.pedido![0], e.pedido![1]), 0); };
  return (
    <div className="pk-fundo" onMouseDown={fechar}>
      <div className="pk" role="dialog" aria-modal="true" aria-label="Pesquisa global" onMouseDown={(e) => e.stopPropagation()}>
        <input ref={inp} value={q} placeholder="Procurar conversas, casos, notas, biblioteca, calculadoras, secções…" aria-label="Pesquisar"
          onChange={(e) => { setQ(e.target.value); setSel(0); }}
          onKeyDown={(e) => {
            if (e.key === "Escape") fechar();
            else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(res.length - 1, s + 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
            else if (e.key === "Enter" && res[sel]) abrir(res[sel]);
          }} />
        <ul className="pk-res" role="listbox">
          {res.map((e, i) => (
            <li key={i} role="option" aria-selected={i === sel} className={i === sel ? "sel" : ""} onMouseEnter={() => setSel(i)} onClick={() => abrir(e)}>
              <span className="pk-tipo">{e.tipo}</span>
              <span className="pk-tit">{e.titulo}</span>
              <span className="pk-det">{q && e.tipo !== "Secção" && e.tipo !== "Calculadora" ? excerto(e.texto, q) : e.detalhe ?? ""}</span>
            </li>
          ))}
          {!res.length && <li className="hint" style={{ padding: 12 }}>Sem resultados.</li>}
        </ul>
        <div className="pk-rodape hint">↑ ↓ escolher · Enter abrir · Esc fechar · <b>Ctrl+K</b> abre em qualquer lado</div>
      </div>
    </div>
  );
}
