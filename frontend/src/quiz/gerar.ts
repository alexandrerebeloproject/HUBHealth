import { BANCO, CATS, type Cat, type Questao } from "./banco";

/** PRNG determinístico (mulberry32). */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function baralhar<T>(arr: T[], seed: number): T[] { const r = rng(seed), a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export interface Config { titulo: string; ids: number[]; seed: number; mostrar: boolean; email?: string; whatsapp?: string; extra?: Questao[] }
/** Perguntas próprias usam ids a partir daqui (não colidem com o banco, que só cresce no fim). */
export const ID_PROPRIAS = 10001;
export interface QuestaoVista { id: number; cat: Cat; q: string; opcoes: string[]; certa: number; e: string }

/** Escolhe n questões das categorias indicadas, distribuídas de forma equilibrada e baralhadas. */
export function escolher(n: number, cats: Cat[], seed: number, banco: Questao[] = BANCO): number[] {
  const por = cats.map((c) => baralhar(banco.filter((q) => q.cat === c).map((q) => q.id), seed + c.charCodeAt(0)));
  const out: number[] = []; let i = 0;
  while (out.length < n && por.some((l) => l.length)) { const l = por[i % por.length]; if (l.length) out.push(l.shift()!); i++; }
  return baralhar(out, seed);
}

export function vista(c: Config, banco0: Questao[] = BANCO): QuestaoVista[] {
  const banco = c.extra?.length ? [...banco0, ...c.extra] : banco0;
  return c.ids.map((id) => banco.find((q) => q.id === id)).filter(Boolean).map((q) => {
    const ops = baralhar([q!.ok, ...q!.erradas], c.seed * 31 + q!.id);
    return { id: q!.id, cat: q!.cat, q: q!.q, opcoes: ops, certa: ops.indexOf(q!.ok), e: q!.e };
  });
}

const b64 = (s: string) => { const b = new TextEncoder().encode(s); let t = ""; b.forEach((x) => (t += String.fromCharCode(x))); return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64 = (s: string) => { const t = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return new TextDecoder().decode(Uint8Array.from(t, (c) => c.charCodeAt(0))); };

export function codificar(c: Config): string {
  const x = c.extra?.filter((q) => c.ids.includes(q.id)).map((q) => [q.id, q.q, q.ok, ...q.erradas, q.e]);
  return b64(JSON.stringify({ t: c.titulo, i: c.ids, s: c.seed, m: c.mostrar ? 1 : 0, e: c.email || undefined, w: c.whatsapp || undefined, x: x?.length ? x : undefined }));
}
const txt = (v: unknown, n: number) => String(v ?? "").slice(0, n);
function lerExtra(x: unknown): Questao[] | undefined {
  if (!Array.isArray(x)) return undefined;
  const l = x.slice(0, 50).filter((q) => Array.isArray(q) && q.length === 7 && Number.isInteger(q[0]) && q[0] >= ID_PROPRIAS)
    .map((q) => ({ id: q[0] as number, cat: "OUT" as Cat, q: txt(q[1], 500), ok: txt(q[2], 300), erradas: [txt(q[3], 300), txt(q[4], 300), txt(q[5], 300)] as [string, string, string], e: txt(q[6], 800) }));
  return l.length ? l : undefined;
}
export function descodificar(s: string): Config | null {
  try {
    const o = JSON.parse(unb64(s));
    if (!Array.isArray(o.i) || !o.i.length || o.i.length > 100 || !o.i.every((x: unknown) => Number.isInteger(x))) return null;
    const extra = lerExtra(o.x);
    return { titulo: String(o.t ?? "Quiz").slice(0, 120), ids: o.i, seed: Number(o.s) || 1, mostrar: o.m !== 0, email: o.e ? String(o.e).slice(0, 120) : undefined, whatsapp: o.w ? String(o.w).replace(/\D/g, "").slice(0, 16) : undefined, ...(extra ? { extra } : {}) };
  } catch { return null; }
}
export const ligacao = (c: Config, base: string) => `${base.split("#")[0]}#/quiz/${codificar(c)}`;
export const idDeHash = (h: string) => (h.startsWith("#/quiz/") ? h.slice(7) : null);

export interface Resultado { certas: number; total: number; pct: number; porCat: Record<string, [number, number]> }
export function corrigir(v: QuestaoVista[], resp: (number | undefined)[]): Resultado {
  const porCat: Record<string, [number, number]> = {}; let certas = 0;
  v.forEach((q, i) => { const ok = resp[i] === q.certa; if (ok) certas++; const p = (porCat[q.cat] ??= [0, 0]); p[1]++; if (ok) p[0]++; });
  return { certas, total: v.length, pct: v.length ? Math.round((certas / v.length) * 100) : 0, porCat };
}
export function mensagemResultado(titulo: string, nome: string, r: Resultado, codigo = ""): string {
  const cats = Object.entries(r.porCat).map(([c, [a, b]]) => `${c} ${a}/${b}`).join(" · ");
  return `Quiz «${titulo}»\nParticipante: ${nome.trim() || "(sem nome)"}\nResultado: ${r.certas}/${r.total} (${r.pct}%)\n${cats}${codigo ? `\n\nCódigo (para o organizador registar): ${codigo}` : ""}`;
}

/** Código compacto do resultado (o organizador cola-o na app para ter estatísticas por questão). */
export interface CodigoRes { t: string; s: number; n: string; q: number[]; k: string }
export function codigoResultado(c: Config, nome: string, v: QuestaoVista[], resp: (number | undefined)[]): string {
  return "HHQ1." + b64(JSON.stringify({ t: c.titulo, s: c.seed, n: nome.slice(0, 60), q: v.map((x) => x.id), k: v.map((x, i) => (resp[i] === x.certa ? "1" : "0")).join("") }));
}
/** Encontra e lê todos os códigos HHQ1 num texto colado (várias mensagens de uma vez). */
export function lerCodigos(texto: string): CodigoRes[] {
  const out: CodigoRes[] = [];
  for (const m of texto.matchAll(/HHQ1\.([A-Za-z0-9_-]{10,})/g)) {
    try {
      const o = JSON.parse(unb64(m[1]));
      if (Array.isArray(o.q) && typeof o.k === "string" && o.q.length === o.k.length && o.q.length <= 100 && /^[01]*$/.test(o.k))
        out.push({ t: String(o.t ?? "Quiz").slice(0, 120), s: Number(o.s) || 0, n: String(o.n ?? "").slice(0, 60) || "(sem nome)", q: o.q.map(Number), k: o.k });
    } catch { /* código truncado: ignora */ }
  }
  return out;
}
export const linkWhatsApp = (tel: string | undefined, texto: string) => `https://wa.me/${tel ? tel.replace(/\D/g, "") : ""}?text=${encodeURIComponent(texto)}`;
export const linkEmail = (para: string | undefined, assunto: string, corpo: string) => `mailto:${para ?? ""}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
export const catsNome = (c: string) => CATS[c as Cat] ?? c;

/** Ficheiro HTML autónomo (funciona offline; pode ser anexado a um email). */
export function htmlAutonomo(c: Config, banco: Questao[] = BANCO): string {
  const v = vista(c, banco);
  const dados = JSON.stringify({ t: c.titulo, s: c.seed, m: c.mostrar, e: c.email || "", w: c.whatsapp || "", q: v }).replace(/</g, "\\u003c");
  const esc = (s: string) => s.replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[x]!));
  return `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.titulo)}</title>
<style>body{font:16px system-ui,sans-serif;max-width:720px;margin:0 auto;padding:16px;line-height:1.45;color:#111}h1{font-size:1.3rem}.q{border:1px solid #ccc;border-radius:10px;padding:12px;margin:12px 0}label{display:block;padding:6px;border-radius:6px;cursor:pointer}label:hover{background:#eef}button{font:inherit;padding:10px 16px;border-radius:8px;border:0;background:#0a58ca;color:#fff;margin:4px 4px 4px 0;cursor:pointer}.ok{background:#e6f6e6}.ko{background:#fde8e8}small{color:#555}</style></head><body>
<h1>${esc(c.titulo)}</h1><p><small>Exercício de formação; não substitui a formação certificada. Não escreva dados de doentes.</small></p>
<p><label style="cursor:auto">Nome (obrigatório): <input id="n" required placeholder="Nome e apelido" style="font:inherit;padding:6px;width:60%"></label></p><div id="qs"></div><button id="b">Terminar e ver resultado</button><div id="r"></div>
<script>const D=${dados},A=[];const qs=document.getElementById("qs");
D.q.forEach((q,i)=>{const d=document.createElement("div");d.className="q";d.id="q"+i;const h=document.createElement("div");h.innerHTML="<b>"+(i+1)+".</b> ";h.append(q.q);d.append(h);
q.opcoes.forEach((o,j)=>{const l=document.createElement("label");const r=document.createElement("input");r.type="radio";r.name="q"+i;r.onchange=()=>A[i]=j;l.append(r," "+o);d.append(l)});qs.append(d)});
document.getElementById("b").onclick=()=>{const ni=document.getElementById("n");if(ni.value.trim().length<2){alert("Escreva o seu nome antes de terminar.");ni.focus();return}ni.disabled=true;let c=0;const P={};D.q.forEach((q,i)=>{const ok=A[i]===q.certa;if(ok)c++;P[q.cat]=P[q.cat]||[0,0];P[q.cat][1]++;if(ok)P[q.cat][0]++;
if(D.m){const d=document.getElementById("q"+i);d.querySelectorAll("label").forEach((l,j)=>{if(j===q.certa)l.className="ok";else if(j===A[i])l.className="ko"});const e=document.createElement("small");e.textContent=(ok?"✓ Certo. ":"✗ Errado. ")+q.e;d.append(e)}});
const pct=Math.round(c/D.q.length*100),n=document.getElementById("n").value.trim();const bin=new TextEncoder().encode(JSON.stringify({t:D.t,s:D.s,n:n.slice(0,60),q:D.q.map(q=>q.id),k:D.q.map((q,i)=>A[i]===q.certa?"1":"0").join("")}));let bs="";bin.forEach(x=>bs+=String.fromCharCode(x));const cod="HHQ1."+btoa(bs).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");const t="Quiz «"+D.t+"»\\nParticipante: "+n+"\\nResultado: "+c+"/"+D.q.length+" ("+pct+"%)\\n"+Object.entries(P).map(([k,v])=>k+" "+v[0]+"/"+v[1]).join(" · ")+"\\n\\nCódigo (para o organizador registar): "+cod;
const r=document.getElementById("r");r.innerHTML="<h2>"+c+"/"+D.q.length+" ("+pct+"%)</h2>";
const w=document.createElement("button");w.textContent="Enviar por WhatsApp";w.onclick=()=>open("https://wa.me/"+D.w+"?text="+encodeURIComponent(t));
const m=document.createElement("button");m.textContent="Enviar por email";m.onclick=()=>location.href="mailto:"+D.e+"?subject="+encodeURIComponent("Resultado: "+D.t)+"&body="+encodeURIComponent(t);
r.append(w,m);scrollTo(0,document.body.scrollHeight)};</script></body></html>`;
}
