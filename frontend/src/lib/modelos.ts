// Modelos de pergunta: estruturas prontas com campos [entre parênteses retos] para preencher.
export interface Modelo { id: string; nome: string; texto: string; proprio?: boolean }
export const MODELOS_BASE: Modelo[] = [
  { id: "caso", nome: "Apresentação de caso", texto: "Doente de [idade] anos, [sexo], com antecedentes de [antecedentes]. Medicação habitual: [medicação]. Motivo: [queixa] há [tempo]. Sinais vitais: PA [ ], FC [ ], FR [ ], SpO₂ [ ], T [ ]. Exame: [achados]. Análises: [valores]. Pergunta: [o que quero saber]." },
  { id: "dd", nome: "Diagnóstico diferencial", texto: "Quais os diagnósticos diferenciais mais prováveis e os que não posso falhar para: [sintomas/sinais] num doente com [contexto]? Que exames pedir primeiro e porquê?" },
  { id: "farmaco", nome: "Fármaco: dose e cuidados", texto: "[fármaco] em [indicação]: dose habitual, ajuste à função renal (TFG [ ]) e hepática, principais interações e cuidados de enfermagem na administração e vigilância." },
  { id: "evidencia", nome: "Pergunta PICO", texto: "Em [população], [intervenção] comparado com [comparador] reduz/melhora [resultado]? Qual a melhor evidência disponível (guidelines, revisões sistemáticas, RCT) e o nível de certeza?" },
  { id: "guideline", nome: "O que diz a guideline", texto: "O que recomendam as guidelines mais recentes ([ERC/ESC/KDIGO/DGS]) sobre [tema]? Resume as recomendações principais com a classe/nível e o que mudou face à versão anterior." },
  { id: "enf", nome: "Plano de cuidados de enfermagem", texto: "Plano de cuidados de enfermagem para doente com [situação]: focos/diagnósticos prioritários, intervenções, vigilância, educação ao doente/família e critérios de alerta para escalar." },
  { id: "ensino", nome: "Ensino ao doente", texto: "Explica a um doente/família, em linguagem simples (nível de literacia básico), [tema]: o que é, o que fazer em casa, sinais de alarme e quando procurar ajuda." },
];
const K = "scc.chat.modelos.v1";
export const modelosProprios = (): Modelo[] => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch { return []; } };
export function guardarModelo(nome: string, texto: string) { const l = modelosProprios(); l.unshift({ id: Math.random().toString(36).slice(2), nome: nome.trim(), texto: texto.trim(), proprio: true }); localStorage.setItem(K, JSON.stringify(l.slice(0, 50))); }
export const apagarModelo = (id: string) => localStorage.setItem(K, JSON.stringify(modelosProprios().filter((m) => m.id !== id)));
/** Posição do primeiro campo [..] por preencher (para selecionar no texto). */
export function primeiroCampo(t: string): [number, number] | null { const m = /\[[^\]\n]{0,40}\]/.exec(t); return m ? [m.index, m.index + m[0].length] : null; }
