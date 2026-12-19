// Modo turno: camas (sem nomes), tarefas com hora, bundles e passagem de turno SBAR. Fica só neste computador.
import { gravar, ler, uid } from "../evidencia/armazem";

export interface Tarefa { id: string; texto: string; hora: string; feita: boolean; avisada?: boolean }
export interface Cama { id: string; cama: string; problema: string; S: string; B: string; A: string; R: string; tarefas: Tarefa[]; bundles: Record<string, Record<string, boolean>> }
export const BUNDLES: Record<string, { nome: string; itens: string[] }> = {
  cvc: { nome: "Cateter venoso central", itens: ["Necessidade revista hoje", "Penso íntegro, seco e datado", "Higiene das mãos e desinfeção das conexões antes de manipular", "Sistemas trocados no prazo"] },
  algalia: { nome: "Cateter vesical", itens: ["Necessidade revista hoje", "Sistema fechado e saco abaixo da bexiga", "Higiene do meato", "Fixação adequada"] },
  pav: { nome: "Ventilação invasiva (prevenção de PAV)", itens: ["Cabeceira a 30–45°", "Pausa da sedação / avaliação de desmame", "Higiene oral com clorexidina conforme protocolo", "Pressão do cuff 20–30 cmH₂O", "Profilaxia de TVP e úlcera de stress"] },
  quedas: { nome: "Prevenção de quedas", itens: ["Risco avaliado (Morse)", "Cama baixa e travada, campainha ao alcance", "Calçado adequado e ambiente desimpedido", "Ensino ao doente/família"] },
  upp: { nome: "Prevenção de úlceras por pressão", itens: ["Braden avaliado", "Reposicionamento conforme o plano", "Superfície de apoio adequada", "Pele inspecionada e hidratada"] },
  sepsis: { nome: "Sépsis (1.ª hora)", itens: ["Lactato medido", "Hemoculturas antes do antibiótico", "Antibiótico de largo espetro administrado", "Fluidos 30 ml/kg se hipotensão/lactato ≥ 4", "Vasopressor se PAM < 65 após fluidos"] },
};
const K = "scc.turno.v1";
export const listarCamas = (): Cama[] => ler<Cama[]>(K, []);
const gravarL = (l: Cama[]) => gravar(K, l);
export const novaCama = (cama: string) => { const c: Cama = { id: uid(), cama: cama.trim(), problema: "", S: "", B: "", A: "", R: "", tarefas: [], bundles: {} }; gravarL([...listarCamas(), c]); return c; };
export const atualizarCama = (id: string, p: Partial<Cama>) => gravarL(listarCamas().map((c) => (c.id === id ? { ...c, ...p } : c)));
export const apagarCama = (id: string) => gravarL(listarCamas().filter((c) => c.id !== id));
export const limparTurno = () => gravarL([]);
export function addTarefa(id: string, texto: string, hora: string) { const c = listarCamas().find((x) => x.id === id); if (c) atualizarCama(id, { tarefas: [...c.tarefas, { id: uid(), texto: texto.trim(), hora, feita: false }].sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99")) }); }
export function setTarefa(id: string, tid: string, p: Partial<Tarefa>) { const c = listarCamas().find((x) => x.id === id); if (c) atualizarCama(id, { tarefas: c.tarefas.map((t) => (t.id === tid ? { ...t, ...p } : t)) }); }
export function delTarefa(id: string, tid: string) { const c = listarCamas().find((x) => x.id === id); if (c) atualizarCama(id, { tarefas: c.tarefas.filter((t) => t.id !== tid) }); }

/** Minutos desde a meia-noite de "HH:MM". */
const min = (h: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(h); return m ? +m[1] * 60 + +m[2] : null; };
/** Tarefas em atraso (até 6 h) ou a vencer nos próximos `janela` minutos (lida com turnos que passam a meia-noite). */
export function devidas(l: Cama[], agora: Date, janela = 15): { cama: Cama; t: Tarefa; atraso: number }[] {
  const n = agora.getHours() * 60 + agora.getMinutes(); const out: { cama: Cama; t: Tarefa; atraso: number }[] = [];
  for (const c of l) for (const t of c.tarefas) {
    const m = min(t.hora); if (t.feita || m === null) continue;
    let d = n - m; if (d > 720) d -= 1440; if (d < -720) d += 1440;
    if (d >= -janela && d <= 360) out.push({ cama: c, t, atraso: d }); // atrasos > 6 h tratam-se como próxima ocorrência
  }
  return out.sort((a, b) => b.atraso - a.atraso);
}
export function bundleEstado(c: Cama, id: string) { const b = c.bundles[id] ?? {}; const total = BUNDLES[id].itens.length; const feitos = BUNDLES[id].itens.filter((i) => b[i]).length; return { feitos, total, completo: feitos === total }; }
export function passagemSbar(l: Cama[]): string {
  return l.map((c) => {
    const pend = c.tarefas.filter((t) => !t.feita); const bs = Object.keys(c.bundles).filter((b) => BUNDLES[b]);
    return [`### ${c.cama}${c.problema ? ` — ${c.problema}` : ""}`, `- **S:** ${c.S || "—"}`, `- **B:** ${c.B || "—"}`, `- **A:** ${c.A || "—"}`, `- **R:** ${c.R || "—"}`,
      ...(pend.length ? [`- **Pendentes:** ${pend.map((t) => `${t.hora ? t.hora + " " : ""}${t.texto}`).join("; ")}`] : []),
      ...bs.map((b) => { const e = bundleEstado(c, b); return `- **Bundle ${BUNDLES[b].nome}:** ${e.feitos}/${e.total}${e.completo ? " ✓" : ` — falta: ${BUNDLES[b].itens.filter((i) => !c.bundles[b][i]).join("; ")}`}`; })].join("\n");
  }).join("\n\n");
}
