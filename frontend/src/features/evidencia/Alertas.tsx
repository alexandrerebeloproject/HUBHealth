import { useEffect, useState } from "react";
import { apagarAlerta, criarAlerta, listarAlertas, marcarLidos, precisaVerificar, registarVerificacao } from "../../evidencia/alertas";
import { pesquisarExterno } from "../../evidencia/pesquisa";
import { deItem, guardarRefs } from "../../evidencia/refs";
import { useArmazem } from "./usar";

export default function Alertas() {
  const l = useArmazem(listarAlertas); const [q, setQ] = useState(""); const [busy, setBusy] = useState<string | null>(null); const [msg, setMsg] = useState("");
  const verificar = async (id: string) => {
    const a = listarAlertas().find((x) => x.id === id); if (!a) return;
    setBusy(id);
    try { const r = await pesquisarExterno(a.consulta, 20, true); const n = registarVerificacao(id, r.items); setMsg(a.ultima === null ? `«${a.consulta}»: linha de base criada (${r.items.length} artigos). Os próximos novos aparecem aqui.` : `«${a.consulta}»: ${n?.novos.length ?? 0} por ler.${r.erros.length ? " " + r.erros.join("; ") : ""}`); }
    catch (e: any) { setMsg(e?.message ?? "Erro"); } finally { setBusy(null); }
  };
  // Ao abrir: verifica (uma vez por dia) as pesquisas guardadas. Só acontece com a secção aberta.
  useEffect(() => { (async () => { for (const a of listarAlertas().filter((x) => precisaVerificar(x))) await verificar(a.id); })(); }, []);
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Alertas de literatura</h3>
      <p className="hint">Guarde uma pesquisa (em inglês dá mais resultados). Sempre que abrir esta página (no máximo 1×/dia por pesquisa) ou carregar em «Verificar», aparecem os artigos novos. Não há pedidos em segundo plano.</p>
      <form className="ev-barra" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { const a = criarAlerta(q); setQ(""); verificar(a.id); } }}>
        <input className="search" style={{ flex: 1 }} aria-label="Nova pesquisa a seguir" placeholder="ex.: hyperkalaemia haemodialysis" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" disabled={!q.trim()}>Seguir pesquisa</button>
      </form>
      {msg && <p className="hint" role="status">{msg}</p>}
      {!l.length && <p className="hint">Ainda sem pesquisas seguidas.</p>}
      {l.map((a) => (
        <div key={a.id} className="ev-alerta">
          <div className="ev-barra">
            <strong style={{ flex: 1 }}>{a.consulta}</strong>
            {a.novos.length > 0 && <span className="badge warn">{a.novos.length} novos</span>}
            <span className="hint">{a.ultima ? `verificado ${new Date(a.ultima).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : "nunca verificado"}</span>
            <button className="btn" disabled={busy === a.id} onClick={() => verificar(a.id)}>{busy === a.id ? "A verificar…" : "Verificar"}</button>
            {a.novos.length > 0 && <button className="btn" onClick={() => marcarLidos(a.id)}>Marcar como vistos</button>}
            <button className="ci-btn" onClick={() => window.confirm("Deixar de seguir?") && apagarAlerta(a.id)}>apagar</button>
          </div>
          {a.novos.map((it, i) => (
            <div key={i} className="hit">
              <a className="src" href={it.url} target="_blank" rel="noreferrer">{it.title.slice(0, 140)}{it.year ? ` (${it.year})` : ""}</a>
              <span className="badge">{it.evidence}</span>
              <button className="ci-btn" onClick={() => { const r = guardarRefs([deItem(it)]); setMsg(r.adicionadas ? "Guardado nas Referências ✓" : "Já estava nas Referências."); }}>＋ Referências</button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
