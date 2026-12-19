// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { auditoriaCsv, finalidade, listarAuditoria, registarAuditoria } from "../auditoria";
describe("auditoria", () => {
  beforeEach(() => localStorage.clear());
  it("regista só metadados e exporta CSV", () => {
    registarAuditoria({ t: 0, provider: "gemini", modelo: "g", fim: "chat / análise", chars: 120, anexos: 0, ok: true, ms: 900 });
    expect(listarAuditoria()).toHaveLength(1);
    expect(auditoriaCsv(listarAuditoria())).toContain('"gemini";"g";"chat / análise";"120"');
  });
  it("deduz a finalidade", () => { expect(finalidade("És uma SEGUNDA OPINIÃO")).toBe("2.ª opinião"); expect(finalidade("Organiza as notas clínicas")).toBe("nota estruturada"); });
});
