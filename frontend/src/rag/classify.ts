export type DocType = "guideline" | "meta-análise" | "revisão sistemática" | "RCT" | "caso clínico" | "livro" | "protocolo" | "outro";

export interface Meta { type: DocType; specialties: string[]; year: number | null; doi: string | null }

const TYPES: [DocType, RegExp][] = [
  ["guideline", /guideline|diretriz|recomenda[çc][õo]es|position paper|consensus|norma de orienta/i],
  ["meta-análise", /meta-?analy|meta-?an[áa]lise/i],
  ["revisão sistemática", /systematic review|revis[ãa]o sistem[áa]tica|cochrane/i],
  ["RCT", /randomi[sz]ed|randomizad|ensaio cl[íi]nico/i],
  ["caso clínico", /case report|caso cl[íi]nico|case series/i],
  ["protocolo", /protocolo|protocol\b|procedimento operativo/i],
  ["livro", /\b(livro|book|chapter|cap[íi]tulo|manual|textbook)\b/i],
];
const SPECS: [string, RegExp][] = [
  ["Arritmologia", /arritm|arrhythm|fibrila[çc][ãa]o|atrial fibrillation|tachycardia|ablation|ablação/i],
  ["Cardiologia", /cardi|coron|miocárd|myocard|heart/i],
  ["Hemodinâmica", /hemodin|hemodynamic|angioplast|cateteri|catheteri/i],
  ["Diálise", /d[ií][aá]lise|dialysis|nefrolog|nephrolog|hemodiafiltra|CRRT/i],
  ["Cuidados intensivos", /\bUCI\b|intensiv|critical care|sepsis|choque|shock/i],
  ["Emergência/SAV", /\bSAV\b|\bSBV\b|ressuscita|resuscitation|\bERC\b|desfibril|cardiac arrest/i],
  ["Enfermagem", /enfermagem|nursing/i],
];

export function classify(path: string, title: string, head: string): Meta {
  const probe = `${path} ${title} ${head.slice(0, 4000)}`;
  const t = TYPES.find(([, re]) => re.test(`${path} ${title}`)) ?? TYPES.find(([, re]) => re.test(probe));
  const specialties = SPECS.filter(([, re]) => re.test(`${path} ${title}`) || re.test(head.slice(0, 2000))).map(([n]) => n);
  const y = (`${title} ${head.slice(0, 3000)} ${path}`).match(/\b(19[89]\d|20[0-3]\d)\b/g);
  const years = (y ?? []).map(Number).filter((n) => n <= new Date().getFullYear() + 1);
  const doi = head.match(/\b10\.\d{4,9}\/[^\s"<>]+[^\s"<>.,;)]/)?.[0] ?? null;
  return { type: t ? t[0] : "outro", specialties, year: years.length ? Math.max(...years.slice(0, 3)) : null, doi };
}
