import { useEffect, useRef, useState } from "react";
import { Resultado, exportar, fmtTam, importar } from "../../media/banco";
import { ItemMedia } from "../../media/itens";
import { lerBlob, listar } from "../../media/store";
import { gerarMiniatura } from "../../media/visor";
import { Icone } from "../../lib/Icone";

export function descarregar(b: Blob, nome: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export function Miniatura({ chave }: { chave?: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let u = "", vivo = true; setUrl(""); if (!chave) return;
    lerBlob(chave).then((b) => { if (b && vivo) { u = URL.createObjectURL(b); setUrl(u); } }).catch(() => {});
    return () => { vivo = false; if (u) URL.revokeObjectURL(u); };
  }, [chave]);
  return <span className="mb-mini">{url ? <img src={url} alt="" /> : <Icone n="hex" />}</span>;
}

/** Importar, medir e copiar o banco. `visiveis`: modelos que passam nos filtros atuais (é o que a cópia inclui). */
export default function BancoModelos({ visiveis, onAbrir }: { visiveis: ItemMedia[]; onAbrir: (id: string) => void }) {
  const [prog, setProg] = useState(""); const [res, setRes] = useState<Resultado | null>(null); const [msg, setMsg] = useState("");
  const [arrasta, setArrasta] = useState(false); const [livre, setLivre] = useState<number | null>(null);
  const fRef = useRef<HTMLInputElement>(null), pRef = useRef<HTMLInputElement>(null);
  const locais = listar().filter((x) => x.origem === "glb"); const total = locais.reduce((a, x) => a + (x.tamanho ?? 0), 0);
  const copiar = visiveis.filter((x) => x.origem === "glb");
  useEffect(() => { navigator.storage?.estimate?.().then((e) => setLivre(Math.max(0, (e.quota ?? 0) - (e.usage ?? 0)))).catch(() => {}); }, [res]);

  const receber = async (fl: FileList | null) => {
    const l = [...(fl ?? [])].map((f) => ({ caminho: f.webkitRelativePath || f.name, blob: f as Blob })); if (!l.length || prog) return;
    setRes(null); setMsg(""); setProg("A preparar…");
    try {
      navigator.storage?.persist?.().catch(() => {}); // pede ao browser para não apagar o banco quando falta espaço
      const r = await importar(l, gerarMiniatura, (i, n, nome) => setProg(n ? `A importar ${i + 1} de ${n}: ${nome}` : `A abrir ${nome}…`));
      setRes(r); if (!r.novos.length && !r.repetidos.length && !r.erros.length) setMsg("Não encontrei modelos. Formatos aceites: .glb, .gltf, .obj, .ply, .stl e .zip.");
      if (r.novos.length === 1 && l.length === 1) onAbrir(r.novos[0].id);
    } catch (e: any) { setMsg(`Não foi possível importar: ${e.message ?? e}`); } finally { setProg(""); }
  };
  const copia = async () => {
    setMsg(""); setRes(null); setProg("A preparar a cópia…");
    try { const r = await exportar(copiar); descarregar(r.zip, `banco-3d-${new Date().toISOString().slice(0, 10)}.zip`); setMsg(`Cópia criada com ${r.total} modelo(s), ${fmtTam(r.zip.size)}.${r.falhas.length ? ` Sem ficheiro neste browser: ${r.falhas.join(", ")}.` : ""}`); }
    catch (e: any) { setMsg(`Não foi possível criar a cópia: ${e.message ?? e}`); } finally { setProg(""); }
  };

  return (
    <section className={`card mb-banco ${arrasta ? "arrasta" : ""}`} aria-label="Banco local de modelos 3D"
      onDragOver={(e) => { e.preventDefault(); setArrasta(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setArrasta(false); }}
      onDrop={(e) => { e.preventDefault(); setArrasta(false); receber(e.dataTransfer.files); }}>
      <div className="mb-topo">
        <div><h3>Banco local de modelos 3D</h3>
          <p className="hint">{locais.length ? `${locais.length} modelo(s), ${fmtTam(total)}` : "Ainda vazio"}{livre !== null && ` · cerca de ${fmtTam(livre)} disponíveis neste browser`}</p></div>
        <div className="mb-botoes">
          <button className="btn" disabled={!!prog} onClick={() => fRef.current?.click()}><Icone n="importar" /> Escolher ficheiros</button>
          <button className="btn" disabled={!!prog} onClick={() => pRef.current?.click()}><Icone n="importar" /> Importar pasta</button>
          {copiar.length > 0 && <button className="btn" disabled={!!prog} onClick={copia}><Icone n="descarregar" /> Cópia de segurança ({copiar.length})</button>}
        </div>
      </div>
      <input ref={fRef} hidden type="file" multiple aria-label="Ficheiros de modelos 3D" accept=".glb,.gltf,.bin,.obj,.mtl,.ply,.stl,.zip,.png,.jpg,.jpeg,.webp" onChange={(e) => { receber(e.target.files).finally(() => { if (fRef.current) fRef.current.value = ""; }); }} />
      <input ref={pRef} hidden type="file" aria-label="Pasta de modelos 3D" {...({ webkitdirectory: "" } as object)} onChange={(e) => { receber(e.target.files).finally(() => { if (pRef.current) pRef.current.value = ""; }); }} />
      <p className="hint">Arraste para aqui ou escolha .glb, .gltf, .obj, .ply, .stl ou o .zip tal como o descarregou. Os modelos ficam guardados só neste browser e abrem sem internet. Para repor uma cópia de segurança, escolha o .zip dela.</p>
      <div role="status">
        {prog && <p className="mb-prog"><span className="spinner" /> {prog}</p>}
        {msg && <p className="hint">{msg}</p>}
        {res && <>
          {res.novos.length > 0 && <p>{res.novos.length === 1 ? "1 modelo guardado" : `${res.novos.length} modelos guardados`} no banco.{res.novos.some((x) => !x.licenca) && " Falta a licença em alguns: abra o modelo para a preencher."}</p>}
          {res.repetidos.length > 0 && <p className="hint">Já existiam: {res.repetidos.join(", ")}.</p>}
          {res.erros.length > 0 && <ul className="mb-erros">{res.erros.map((e, i) => <li key={i}><b>{e.nome}</b>: {e.erro}</li>)}</ul>}
        </>}
      </div>
    </section>
  );
}
