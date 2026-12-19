import { useEffect, useMemo, useState } from "react";
import { allDocs, DocRec, updateDocs } from "../../rag/db";
import { invalidateIndex } from "../../rag/search";
import { Icone } from "../../lib/Icone";

/** Filtra documentos por texto, tipo e especialidade. */
export function filterDocs(docs: DocRec[], q: string, type: string, spec: string): DocRec[] {
  const n = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const nq = n(q.trim());
  return docs.filter((d) => (!nq || n(`${d.title} ${d.path}`).includes(nq)) && (!type || d.type === type) && (!spec || d.specialties.includes(spec)));
}

export default function Documentos() {
  const [docs, setDocs] = useState<DocRec[]>([]);
  const [q, setQ] = useState(""); const [type, setType] = useState(""); const [spec, setSpec] = useState("");
  const [edit, setEdit] = useState<number | null>(null); const [title, setTitle] = useState("");

  const load = () => allDocs().then((d) => setDocs(d.filter((x) => x.status === "ok").sort((a, b) => a.path.localeCompare(b.path))));
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => filterDocs(docs, q, type, spec), [docs, q, type, spec]);
  const types = [...new Set(docs.map((d) => d.type))]; const specs = [...new Set(docs.flatMap((d) => d.specialties))];
  const on = docs.filter((d) => d.enabled !== false).length;

  const apply = async (ids: number[], patch: Partial<DocRec>) => { await updateDocs(ids, patch); invalidateIndex(); await load(); };
  const setMany = (enabled: boolean) => apply(shown.map((d) => d.id!), { enabled });

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Documentos usados nas respostas</h3>
      <p className="hint">{on} de {docs.length} documentos ativos. Só os marcados são pesquisados e citados no chat e na pesquisa. Marque «protocolo do serviço» (estrela) nos protocolos da sua instituição: passam à frente nas respostas. As escolhas ficam guardadas e mantêm-se ao reindexar.</p>
      {docs.length === 0 && <p className="hint">Ainda não há documentos indexados. Vá a «Indexação e pesquisa».</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0" }}>
        <input className="search" style={{ flex: 1, minWidth: 200 }} placeholder="Filtrar por título ou pasta…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="search" value={type} onChange={(e) => setType(e.target.value)}><option value="">Todos os tipos</option>{types.map((t) => <option key={t}>{t}</option>)}</select>
        <select className="search" value={spec} onChange={(e) => setSpec(e.target.value)}><option value="">Todas as especialidades</option>{specs.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        <button className="btn" onClick={() => setMany(true)}>Ativar os {shown.length} listados</button>
        <button className="btn" onClick={() => setMany(false)}>Desativar os {shown.length} listados</button>
      </div>
      {shown.map((d) => (
        <div key={d.id} className="hit" style={{ opacity: d.enabled === false ? 0.5 : 1 }}>
          <input type="checkbox" aria-label={`Usar ${d.title}`} checked={d.enabled !== false} onChange={(e) => apply([d.id!], { enabled: e.target.checked })} />
          {edit === d.id ? (
            <>
              <input className="search" style={{ flex: 1 }} value={title} onChange={(e) => setTitle(e.target.value)} />
              <button className="btn" onClick={async () => { await apply([d.id!], { title: title.trim() || d.title, customTitle: true }); setEdit(null); }}>Guardar</button>
              <button className="btn" onClick={() => setEdit(null)}>Cancelar</button>
            </>
          ) : (
            <>
              <strong>{d.title.slice(0, 110)}</strong>{d.year ? <span className="hint">({d.year})</span> : null}
              <button className="src" onClick={() => { setEdit(d.id!); setTitle(d.title); }}>editar título</button>
            </>
          )}
          <label className="hint" title="Protocolo do seu serviço: aparece primeiro nas respostas e a IA dá-lhe prioridade"><input type="checkbox" aria-label={`Protocolo do serviço: ${d.title}`} checked={!!d.prioritario || d.type === "protocolo"} disabled={d.type === "protocolo"} onChange={(e) => apply([d.id!], { prioritario: e.target.checked })} /> <Icone n="estrela" cheio className="ico-prot" /> protocolo do serviço</label>
          <span className="badge">{d.type}</span>{d.specialties.map((s) => <span key={s} className="badge">{s}</span>)}
          <span className="hint" style={{ flexBasis: "100%" }}>{d.path} · {d.chunks} excertos</span>
        </div>
      ))}
    </div>
  );
}
