// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { nomeVisivel, tituloDeUrl, youtubeId, vimeoId, sketchfabUid, classificarLink, urlEmbed, parseTempo, fmtTempo } from "../itens";
import { adicionar, listar, atualizar, filtrar, normEtiquetas } from "../store";
import { TEMAS, linkNih3d, linkSketchfab } from "../sugestoes";

describe("links", () => {
  it("YouTube", () => {
    for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?t=5", "https://www.youtube.com/embed/dQw4w9WgXcQ", "https://www.youtube.com/watch?feature=x&v=dQw4w9WgXcQ"]) expect(youtubeId(u)).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://exemplo.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeId("javascript:alert(1)")).toBeNull();
  });
  it("Vimeo e Sketchfab", () => {
    expect(vimeoId("https://vimeo.com/123456789")).toBe("123456789");
    const uid = "0123456789abcdef0123456789abcdef";
    expect(sketchfabUid(`https://sketchfab.com/3d-models/heart-${uid}`)).toBe(uid);
    expect(sketchfabUid(`https://sketchfab.com/models/${uid}/embed`)).toBe(uid);
    expect(sketchfabUid(`https://outro.com/${uid}`)).toBeNull();
  });
  it("classifica e só incorpora domínios permitidos", () => {
    expect(classificarLink("https://youtu.be/dQw4w9WgXcQ")).toEqual({ tipo: "video", origem: "youtube", ref: "dQw4w9WgXcQ" });
    expect(classificarLink("https://x.org/m.glb")?.tipo).toBe("modelo");
    expect(classificarLink("não é link")).toBeNull();
    expect(urlEmbed({ origem: "link", ref: "https://evil.example/x" })).toBeNull();
    expect(urlEmbed({ origem: "youtube", ref: "dQw4w9WgXcQ" }, 75)).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=75");
  });
  it("coleções do Sketchfab não são modelos; títulos legíveis", () => {
    expect(sketchfabUid("https://sketchfab.com/benjvs/collections/medical-ea1c3ef4274b469785c20f96781c2966")).toBeNull();
    expect(classificarLink("https://skfb.ly/6TKtD")).toEqual({ tipo: "video", origem: "link", ref: "https://skfb.ly/6TKtD" });
    expect(tituloDeUrl("https://sketchfab.com/3d-models/corazon-heart-f856dc65ada744e784b7d12ffe911fea")).toBe("corazon heart");
    expect(tituloDeUrl("https://www.msdmanuals.com/pt/casa/multimedia/3dmodel/sistema-cardiovascular")).toBe("sistema cardiovascular");
  });
  it("nomeVisivel limpa títulos que são endereços", () => {
    expect(nomeVisivel("sketchfab.com/3d-models/corazon-heart-f856dc65ada744e784b7d12ffe911fea")).toBe("corazon heart");
    expect(nomeVisivel("Coração em 3D")).toBe("Coração em 3D");
    expect(nomeVisivel("ECG 12 derivações / básico")).toBe("ECG 12 derivações / básico");
  });
  it("tempos", () => { expect(parseTempo("1:15")).toBe(75); expect(parseTempo("1:02:03")).toBe(3723); expect(parseTempo("x")).toBeNull(); expect(fmtTempo(75)).toBe("1:15"); expect(fmtTempo(3723)).toBe("1:02:03"); });
});
describe("biblioteca", () => {
  beforeEach(() => localStorage.clear());
  it("adiciona sem duplicar, atualiza e filtra", () => {
    const a = adicionar({ tipo: "video", origem: "youtube", ref: "dQw4w9WgXcQ", titulo: "ECG básico", etiquetas: normEtiquetas("ECG, Fisiologia; ecg") });
    expect(a.etiquetas).toEqual(["ecg", "fisiologia"]);
    expect(adicionar({ tipo: "video", origem: "youtube", ref: "dQw4w9WgXcQ", titulo: "outra" }).id).toBe(a.id);
    expect(listar()).toHaveLength(1);
    atualizar(a.id, { visto: true, marcas: [{ t: 30, texto: "QRS" }] });
    expect(listar()[0].visto).toBe(true);
    adicionar({ tipo: "modelo", origem: "sketchfab", ref: "0123456789abcdef0123456789abcdef", titulo: "Coração" });
    expect(filtrar(listar(), "video", "", "")).toHaveLength(1);
    expect(filtrar(listar(), "video", "ecg", "fisiologia")).toHaveLength(1);
    expect(filtrar(listar(), "modelo", "rim", "")).toHaveLength(0);
  });
});
describe("sugestões", () => {
  it("cobrem anatomia, fisiologia e intervenções", () => {
    for (const g of ["Anatomia", "Fisiologia", "Intervenções"]) expect(TEMAS.filter((t) => t.grupo === g).length).toBeGreaterThanOrEqual(5);
    expect(new Set(TEMAS.map((t) => t.id)).size).toBe(TEMAS.length);
    expect(linkSketchfab("heart valves")).toBe("https://sketchfab.com/search?q=heart%20valves&type=models");
    expect(linkNih3d("heart valve")).toBe("https://3d.nih.gov/discover?q=heart%20valve&sort=relevant"); // /search dá 404
  });
});
