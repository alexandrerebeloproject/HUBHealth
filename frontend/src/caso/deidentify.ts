export interface Finding { tipo: string; trecho: string }

const RULES: [string, RegExp][] = [
  ["Email", /[\w.+-]+@[\w-]+\.[\w.-]+/g],
  ["Telefone", /(?<!\d|\d[.,])(?:\+351\s?)?(?:9[1236]\d|2\d{2})[\s.-]?\d{3}[\s.-]?\d{3}(?!\d|[.,]\d)/g],
  ["Processo (n.º)", /\b(?:n\.?\s?º?\s*(?:de\s+)?)?(?:processo|proc\.?|NSC|SNS|NUS|episódio|epis\.?)\s*(?:n\.?\s?º?|nº|no\.?|#)?\s*[:\-]?\s*\d{4,}/gi],
  ["Nº de utente/NIF/CC (9+ dígitos)", /(?<!\d|\d[.,])\d{9,12}(?!\d|[.,]\d)/g],
  ["Data completa (possível nascimento)", /\b(?:0?[1-9]|[12]\d|3[01])[/.-](?:0?[1-9]|1[0-2])[/.-](?:19|20)\d{2}\b/g],
  ["Nome indicado", /\b(?:[Nn]ome|[Dd]oente|[Uu]tente|[Pp]aciente|[Ss]r\.?|[Ss]ra\.?|D\.|[Dd]r\.?|[Dd]ra\.?)\s*[:\-]?\s*[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+)+/g],
  ["Morada", /\b(?:rua|av\.?|avenida|travessa|largo|praça)\s+[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][\wáàâãéêíóôõúç]+/gi],
];

/** Deteta possíveis identificadores. Heurístico: não garante ausência de dados identificáveis. */
export function detectIdentifiers(text: string): Finding[] {
  const out: Finding[] = [];
  for (const [tipo, re] of RULES) for (const m of text.matchAll(re)) out.push({ tipo, trecho: m[0].trim() });
  return out;
}

/** Substitui os identificadores detetados por marcadores. */
export function redact(text: string): string {
  let t = text;
  for (const [tipo, re] of RULES) t = t.replace(re, `[${tipo.split(" ")[0].toUpperCase()}]`);
  return t;
}
