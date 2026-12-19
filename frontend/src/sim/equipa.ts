// Modo equipa: papéis e checklist de comunicação em circuito fechado (observada pelo formador).
export const PAPEIS = [
  { id: "lider", nome: "Líder" }, { id: "compressoes", nome: "Compressões" }, { id: "via", nome: "Via aérea / ventilação" },
  { id: "farmacos", nome: "Acessos e fármacos" }, { id: "desfib", nome: "Monitor / desfibrilhador" }, { id: "registo", nome: "Registo / tempo" },
] as const;
export const CHECKLIST = [
  { id: "lider_claro", txt: "Líder identificado em voz alta logo no início" },
  { id: "nome", txt: "Pedidos dirigidos a uma pessoa pelo nome/papel" },
  { id: "readback", txt: "Read-back: quem recebe repete o pedido (ex.: «Adrenalina 1 mg EV, a administrar»)" },
  { id: "fecho", txt: "Fecho do circuito: anuncia quando terminou («Adrenalina administrada às 4:10»)" },
  { id: "troca", txt: "Troca de compressor a cada 2 min, na análise do ritmo" },
  { id: "pausas", txt: "Pausas minimizadas e anunciadas (carregar durante as compressões)" },
  { id: "resumo", txt: "Líder faz resumos periódicos (o que fizemos, o que falta, 4H/4T)" },
  { id: "seguranca", txt: "Segurança no choque verbalizada por todos" },
  { id: "ajuda", txt: "Pedem ajuda/escalam quando necessário" },
  { id: "debrief", txt: "Debriefing quente feito pela equipa no fim" },
] as const;
export interface Equipa { papeis: Record<string, string>; check: Record<string, boolean>; notas: string }
export const equipaVazia = (): Equipa => ({ papeis: {}, check: {}, notas: "" });
export const pontuacaoEquipa = (e: Equipa) => CHECKLIST.filter((c) => e.check[c.id]).length;
export const temEquipa = (e: Equipa) => Object.values(e.papeis).some((v) => v.trim()) || Object.values(e.check).some(Boolean) || !!e.notas.trim();
export function equipaMd(e: Equipa): string {
  if (!temEquipa(e)) return "";
  return ["## Trabalho em equipa", "", ...PAPEIS.filter((p) => e.papeis[p.id]?.trim()).map((p) => `- **${p.nome}:** ${e.papeis[p.id].trim()}`), "",
    `**Comunicação em circuito fechado:** ${pontuacaoEquipa(e)}/${CHECKLIST.length}`, "", ...CHECKLIST.map((c) => `- ${e.check[c.id] ? "[x]" : "[ ]"} ${c.txt}`), "",
    ...(e.notas.trim() ? ["**Observações do formador:**", "", e.notas.trim(), ""] : [])].join("\n");
}
