import { useMemo, useState } from "react";
import { baixar } from "../../lib/baixar";
import { apa, apagarRef, atualizarRef, bibtex, colecoes, ESTADOS, Estado, guardarRefs, importar, listarRefs, Ref, ris, vancouver } from "../../evidencia/refs";
import { useArmazem } from "./usar";
import { fonteAntiga } from "../../brain/verificar";
import { Icone } from "../../lib/Icone";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function Referencias({ abrirFicha }: { abrirFicha: (id: string) => void }) {
  const refs = useArmazem(listarRefs);
  const [q, setQ] = useState(""); const [col, setCol] = useState(""); const [est, setEst] = useState<"" | Estado>(""); const [estilo, setEstilo] = useState<"vancouver" | "apa">("vancouver");
  const [msg, setMsg] = useState(""); const [sel, setSel] = useState<Set<string>>(new Set()); const [manual, setManual] = useState(false);
  const cols = colecoes(refs);
  const vis = useMemo(() => refs.filter((r) => (!col || r.colecoes.includes(col)) && (!est || r.estado === est) && (!q || norm(`${r.titulo} ${r.autores.join(" ")} ${r.revista ?? ""} ${r.notas}`).includes(norm(q)))), [refs, q, col, est]);
  const alvo = sel.size ? vis.filter((r) => sel.has(r.id)) : vis;
  const fmt = (r: Ref) => (estilo === "apa" ? apa(r) : vancouver(r));
  const lista = () => alvo.map((r, i) => (estilo === "apa" ? fmt(r) : `${i + 1}. ${fmt(r)}`)).join("\n");
  const ler = async (f: File) => { const r = guardarRefs(importar(await f.text())); setMsg(`${r.adicionadas} importadas${r.duplicadas ? `, ${r.duplicadas} duplicadas ignoradas` : ""}.`); };
  const alterna = (id: string) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); };
  return (
    <div className="card ev-refs">
      <h3 style={{ marginTop: 0 }}>Gestor de referências</h3>
      <p className="hint">Guarde artigos a partir das pesquisas (botão «＋ Referências»), importe BibTeX/RIS (Zotero, Mendeley, EndNote) ou acrescente à mão. Fica só neste computador.</p>
      <div className="ev-barra">
        <input className="search" type="search" placeholder="Procurar título, autor, revista, notas…" aria-label="Procurar referências" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="search" aria-label="Coleção" value={col} onChange={(e) => setCol(e.target.value)}><option value="">Todas as coleções</option>{cols.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="search" aria-label="Estado" value={est} onChange={(e) => setEst(e.target.value as any)}><option value="">Todos os estados</option>{ESTADOS.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="search" aria-label="Estilo" value={estilo} onChange={(e) => setEstilo(e.target.value as any)}><option value="vancouver">Vancouver</option><option value="apa">APA 7</option></select>
      </div>
      <div className="ev-barra">
        <label className="btn">Importar BibTeX/RIS<input type="file" accept=".bib,.ris,.txt" hidden onChange={(e) => e.target.files?.[0] && ler(e.target.files[0])} /></label>
        <button className="btn" onClick={() => setManual(!manual)}>＋ Manual</button>
        <button className="btn" disabled={!alvo.length} onClick={() => { navigator.clipboard?.writeText(lista()); setMsg(`Lista copiada (${alvo.length}).`); }}>Copiar lista ({estilo === "apa" ? "APA" : "Vancouver"})</button>
        <button className="btn" disabled={!alvo.length} onClick={() => baixar("referencias.bib", bibtex(alvo), "application/x-bibtex")}><Icone n="descarregar" /> BibTeX</button>
        <button className="btn" disabled={!alvo.length} onClick={() => baixar("referencias.ris", ris(alvo), "application/x-research-info-systems")}><Icone n="descarregar" /> RIS</button>
        {sel.size > 0 && <span className="hint">{sel.size} selecionadas <button className="ci-btn" onClick={() => setSel(new Set())}>limpar</button></span>}
        {msg && <span className="hint" role="status">{msg}</span>}
      </div>
      {manual && <Manual fechar={() => setManual(false)} />}
      {!refs.length && <p className="hint">Ainda sem referências.</p>}
      <ul className="ev-lista">
        {vis.map((r) => (
          <li key={r.id} className="ev-ref">
            <input type="checkbox" aria-label={`Selecionar ${r.titulo}`} checked={sel.has(r.id)} onChange={() => alterna(r.id)} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="ev-cit">{fmt(r)}</p>
              <div className="ev-meta">
                <select aria-label="Estado da leitura" className={`ev-estado e-${r.estado.replace(" ", "-")}`} value={r.estado} onChange={(e) => atualizarRef(r.id, { estado: e.target.value as Estado })}>{ESTADOS.map((x) => <option key={x}>{x}</option>)}</select>
                <span className="badge">{r.tipo}</span>
                {fonteAntiga(r.ano) && <span className="badge warn" title="Mais de 5 anos: confirme se há versão ou evidência mais recente"><Icone n="ampulheta" /> {new Date().getFullYear() - r.ano!} anos</span>}
                {r.colecoes.map((c) => <span key={c} className="badge">#{c}</span>)}
                <button className="ci-btn" onClick={() => { const c = window.prompt("Coleções (separadas por vírgulas)", r.colecoes.join(", ")); if (c !== null) atualizarRef(r.id, { colecoes: [...new Set(c.split(",").map((x) => x.trim()).filter(Boolean))] }); }}>coleções</button>
                <button className="ci-btn" onClick={() => { const n = window.prompt("Notas", r.notas); if (n !== null) atualizarRef(r.id, { notas: n }); }}>notas</button>
                <button className="ci-btn" onClick={() => abrirFicha(r.id)}>{r.ficha ? "ficha ✓" : "leitura crítica"}</button>
                {(r.doi || r.url) && <a className="ci-btn" href={r.doi ? `https://doi.org/${r.doi}` : r.url!} target="_blank" rel="noreferrer">abrir <Icone n="externo" /></a>}
                <button className="ci-btn" onClick={() => window.confirm("Apagar esta referência?") && apagarRef(r.id)}>apagar</button>
              </div>
              {r.notas && <p className="hint"><Icone n="nota" /> {r.notas}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Manual({ fechar }: { fechar: () => void }) {
  const [f, setF] = useState({ titulo: "", autores: "", ano: "", revista: "", volume: "", numero: "", paginas: "", doi: "", url: "" });
  const c = (k: keyof typeof f, l: string) => <label>{l}<input className="search" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <form className="ev-manual" onSubmit={(e) => { e.preventDefault(); guardarRefs([{ ...f, autores: f.autores.split(/;|\n/).map((x) => x.trim()).filter(Boolean), ano: parseInt(f.ano) || null, revista: f.revista || null, doi: f.doi || null, url: f.url || null }]); fechar(); }}>
      {c("titulo", "Título")}{c("autores", "Autores (Apelido, Nome; …)")}{c("revista", "Revista")}{c("ano", "Ano")}{c("volume", "Volume")}{c("numero", "Número")}{c("paginas", "Páginas")}{c("doi", "DOI")}{c("url", "URL")}
      <div><button className="btn primary" disabled={!f.titulo.trim()}>Guardar</button> <button type="button" className="btn" onClick={fechar}>Cancelar</button></div>
    </form>
  );
}
