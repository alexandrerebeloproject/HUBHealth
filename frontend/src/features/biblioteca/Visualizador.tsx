import { useEffect, useRef, useState } from "react";
import { ItemMedia, nomeVisivel, urlEmbed, urlOriginal, fmtTempo, parseTempo } from "../../media/itens";
import { atualizar, lerBlob, normEtiquetas, remover } from "../../media/store";
import { Icone } from "../../lib/Icone";

function useBlobUrl(chave: string | null) {
  const [url, setUrl] = useState<string | null>(null); const [erro, setErro] = useState("");
  useEffect(() => {
    let u: string | null = null; let vivo = true;
    if (!chave) return;
    lerBlob(chave).then((b) => { if (!vivo) return; if (!b) { setErro("Ficheiro não encontrado neste browser."); return; } u = URL.createObjectURL(b); setUrl(u); }).catch((e) => setErro(String(e.message ?? e)));
    return () => { vivo = false; if (u) URL.revokeObjectURL(u); };
  }, [chave]);
  return { url, erro };
}

function Modelo3D({ src }: { src: string }) {
  const [pronto, setPronto] = useState(false); const [erro, setErro] = useState("");
  useEffect(() => { import("@google/model-viewer").then(() => setPronto(true)).catch((e) => setErro(String(e.message ?? e))); }, []);
  if (erro) return <p className="badge err">Não foi possível carregar o visualizador 3D: {erro}</p>;
  if (!pronto) return <p className="hint">A carregar o visualizador 3D…</p>;
  return <model-viewer src={src} camera-controls="" auto-rotate="" shadow-intensity="1" exposure="1" style={{ width: "100%", height: "clamp(300px, calc(100vh - 300px), 640px)", background: "rgba(2,10,30,.5)", borderRadius: 12 }} alt="Modelo 3D" />;
}

export default function Visualizador({ it, onFechar }: { it: ItemMedia; onFechar: () => void }) {
  const [inicio, setInicio] = useState(0); const [key, setKey] = useState(0);
  const local = it.origem === "ficheiro" || it.origem === "glb";
  const { url: blob, erro } = useBlobUrl(local ? it.ref : null);
  const vref = useRef<HTMLVideoElement>(null);
  const [tm, setTm] = useState(""); const [tt, setTt] = useState("");
  const embed = urlEmbed(it, inicio); const orig = urlOriginal(it);

  const irPara = (t: number) => { if (it.origem === "ficheiro" && vref.current) { vref.current.currentTime = t; vref.current.play().catch(() => {}); } else { setInicio(t); setKey((k) => k + 1); } };
  const addMarca = () => {
    const t = tm.trim() === "" && vref.current ? Math.floor(vref.current.currentTime) : parseTempo(tm);
    if (t === null || !tt.trim()) return;
    atualizar(it.id, { marcas: [...it.marcas, { t, texto: tt.trim() }].sort((a, b) => a.t - b.t) }); setTm(""); setTt("");
  };

  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h3 style={{ margin: 0, flex: 1, overflowWrap: "anywhere" }}>{nomeVisivel(it.titulo)}</h3>
        <label className="hint"><input type="checkbox" checked={it.visto} onChange={(e) => atualizar(it.id, { visto: e.target.checked })} /> {it.tipo === "video" ? "Já visto" : "Já estudado"}</label>
        <button className="btn" onClick={onFechar}>Fechar</button>
      </div>
      <div style={{ margin: "12px 0" }}>
        {embed && (it.origem === "sketchfab"
          ? <iframe key={key} title={it.titulo} src={embed} allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen style={{ width: "100%", height: "clamp(300px, calc(100vh - 300px), 640px)", border: 0, borderRadius: 12 }} referrerPolicy="strict-origin-when-cross-origin" />
          : <iframe key={key} title={it.titulo} src={embed} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen style={{ display: "block", width: "min(100%, calc((100vh - 300px) * 16 / 9))", minWidth: 280, aspectRatio: "16 / 9", margin: "0 auto", border: 0, borderRadius: 12 }} referrerPolicy="strict-origin-when-cross-origin" />)}
        {it.origem === "ficheiro" && (blob ? <video ref={vref} src={blob} controls style={{ display: "block", margin: "0 auto", maxWidth: "100%", maxHeight: "calc(100vh - 300px)", borderRadius: 12, background: "#000" }} /> : <p className="hint">{erro || "A carregar…"}</p>)}
        {it.origem === "glb" && (blob ? <Modelo3D src={blob} /> : <p className="hint">{erro || "A carregar…"}</p>)}
        {it.origem === "link" && /\.(glb|gltf)(\?|$)/i.test(it.ref) && <Modelo3D src={it.ref} />}
        {it.origem === "link" && !/\.(glb|gltf)(\?|$)/i.test(it.ref) && (
          <div style={{ padding: 24, textAlign: "center", borderRadius: 12, background: "rgba(2,10,30,.5)" }}>
            <p>Este site não permite ser mostrado dentro da app (ou é um link curto/página). Abra-o numa nova janela.</p>
            {orig && <a className="btn" href={orig} target="_blank" rel="noreferrer" style={{ display: "inline-block", textDecoration: "none" }}>Abrir no site <Icone n="externo" /></a>}
            <p className="hint">Dica: para ver modelos do Sketchfab aqui dentro, use o endereço completo da página do modelo (contém «3d-models/…»), não um link curto nem uma coleção.</p>
          </div>)}
        {orig && it.origem !== "link" && <p className="hint"><a href={orig} target="_blank" rel="noreferrer">Abrir no site de origem <Icone n="externo" /></a></p>}
      </div>
      <div className="form" style={{ maxWidth: "none" }}>
        <label>Título<input value={nomeVisivel(it.titulo)} onChange={(e) => atualizar(it.id, { titulo: e.target.value })} /></label>
        <label>Etiquetas (separadas por vírgulas)<input defaultValue={it.etiquetas.join(", ")} onBlur={(e) => atualizar(it.id, { etiquetas: normEtiquetas(e.target.value) })} /></label>
        <label>Autor / licença (ex.: «Autor X, CC BY 4.0») — guarde a atribuição<input value={it.licenca ?? ""} onChange={(e) => atualizar(it.id, { licenca: e.target.value })} /></label>
        <label>Notas<textarea rows={3} value={it.notas} onChange={(e) => atualizar(it.id, { notas: e.target.value })} /></label>
      </div>
      {it.tipo === "video" && (
        <div style={{ marginTop: 10 }}>
          <strong>Marcadores de tempo</strong>
          <ul style={{ margin: "6px 0" }}>{it.marcas.map((m, i) => (
            <li key={i}><button className="btn" style={{ padding: "2px 10px" }} onClick={() => irPara(m.t)}><Icone n="reproduzir" /> {fmtTempo(m.t)}</button> {m.texto}{" "}
              <button className="btn" style={{ padding: "2px 8px" }} aria-label="Apagar marcador" onClick={() => atualizar(it.id, { marcas: it.marcas.filter((_, j) => j !== i) })}><Icone n="errado" /></button></li>))}</ul>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input aria-label="Tempo" placeholder={it.origem === "ficheiro" ? "tempo (vazio = atual)" : "tempo, ex.: 2:15"} value={tm} onChange={(e) => setTm(e.target.value)} style={{ width: 150 }} />
            <input aria-label="Descrição do marcador" placeholder="descrição, ex.: colocação das pás" value={tt} onChange={(e) => setTt(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
            <button className="btn" onClick={addMarca}>Adicionar marcador</button>
          </div>
        </div>
      )}
      <p><button className="btn" onClick={() => { if (window.confirm("Remover este item da biblioteca?")) { remover(it.id); onFechar(); } }}>Remover da biblioteca</button></p>
    </div>
  );
}
