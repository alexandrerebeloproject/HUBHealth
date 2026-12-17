import { describe, expect, it } from "vitest";
import { detectIdentifiers, redact } from "../deidentify";
import { buildCaseText, emptyForm, formVazio } from "../build";
import { derivados, flagValue } from "../labs";
import { caseToMarkdown } from "../export";
import { BlocoB } from "../../brain/schema";

describe("desidentificação", () => {
  it("deteta nome, utente, data, telefone, email", () => {
    const t = "Doente: Maria Silva Santos, utente 123456789, nasc. 12/03/1950, tel 912345678, maria@mail.pt";
    const tipos = detectIdentifiers(t).map((f) => f.tipo);
    expect(tipos).toEqual(expect.arrayContaining(["Nome indicado", "Email", "Data completa (possível nascimento)"]));
    expect(tipos.some((x) => x.startsWith("Nº de utente"))).toBe(true); expect(tipos).toContain("Telefone");
  });
  it("valores clínicos não são identificadores", () => expect(detectIdentifiers("TA 120/80, FC 70, creatinina 1,4 mg/dL, 72 anos, troponina 1234 ng/L")).toEqual([]));
  it("redact", () => { const r = redact("utente 123456789 email a@b.pt"); expect(r).not.toMatch(/123456789|a@b/); });
});
describe("labs", () => {
  it("flags", () => { expect(flagValue(3, 3.5, 5.1)).toBe("baixo"); expect(flagValue(5.1, 3.5, 5.1)).toBe("normal"); expect(flagValue(6, 3.5, 5.1)).toBe("alto"); });
  it("derivados", () => {
    expect(derivados({ fio2: 40, pao2: 80 })).toEqual(["PaO₂/FiO₂ = 200 mmHg"]);
    expect(derivados({ na: 140, cl: 100, hco3: 20 })[0]).toBe("Anion gap = 20.0 mmol/L");
    expect(derivados({ na: 140, cl: 100, hco3: 20, alb: 2.4 })[0]).toContain("corrigido p/ albumina: 25.0");
  });
});
describe("texto do caso", () => {
  it("serializa só o que foi preenchido e assinala valores fora da referência", () => {
    const f = emptyForm(); f.idade = "72"; f.sexo = "M"; f.motivo = "palpitações"; f.vitais.tas = "118"; f.vitais.tad = "72"; f.vitais.fc = "148";
    f.labs = { k: "6,2", cr: "1,0" }; f.gaso.po2 = "80"; f.gaso.fio2 = "40";
    const t = buildCaseText(f);
    expect(t).toContain("72 anos, M"); expect(t).toContain("TA 118/72 mmHg"); expect(t).toContain("Potássio: 6.2 mmol/L [ALTO; ref. 3.5–5.1]");
    expect(t).toContain("Creatinina: 1 mg/dL"); expect(t).not.toContain("Creatinina: 1 mg/dL ["); expect(t).toContain("PaO₂/FiO₂ = 200 mmHg (calculado)");
  });
  it("leituras de imagem só entram se confirmadas", () => {
    const f = emptyForm(); f.motivo = "x"; f.leituras = [{ nome: "ECG", texto: "FA", confirmada: false }, { nome: "RX", texto: "sem infiltrados", confirmada: true }];
    const t = buildCaseText(f); expect(t).toContain("RX: sem infiltrados"); expect(t).not.toContain("ECG: FA");
  });
  it("formulário vazio", () => expect(formVazio(emptyForm())).toBe(true));
});
describe("exportação", () => {
  it("Markdown contém secções, fontes e verificação", () => {
    const b: any = BlocoB.parse({ hipoteses: [{ texto: "FA", tipo: "HIPÓTESE", fontes: [1] }] });
    const md = caseToMarkdown("caso x", { facts: { factos: [], dados_em_falta: [] }, sources: [{ n: 1, title: "ESC", year: 2024, page: 3, path: "a.pdf", doi: "10.1/x", type: "guideline" } as any], blocoB: b, narrative: "Narrativa… O que ainda pode estar escondido neste caso?",
      verification: { rebaixados: 0, fontesRemovidas: 0, citacoesNarrativaInvalidas: 0, seccoesVazias: [], reexecucoes: [], fraseFinalAdicionada: false } });
    expect(md).toContain("### 9. Hipóteses clínicas"); expect(md).toContain("- **HIPÓTESE** FA [F1]"); expect(md).toContain("[F1] ESC (2024), p.3 — DOI 10.1/x"); expect(md).toContain("O que ainda pode estar escondido neste caso?");
  });
});
