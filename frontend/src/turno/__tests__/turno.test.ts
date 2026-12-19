// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { addTarefa, atualizarCama, devidas, listarCamas, novaCama, passagemSbar, setTarefa } from "../turno";
describe("modo turno", () => {
  beforeEach(() => localStorage.clear());
  it("tarefas devidas, incluindo turno da noite", () => {
    const c = novaCama("Cama 3"); addTarefa(c.id, "Glicemia", "08:00"); addTarefa(c.id, "Antibiótico", "23:50"); addTarefa(c.id, "Penso", "14:00");
    const d = devidas(listarCamas(), new Date(2026, 0, 1, 8, 5)); expect(d.map((x) => x.t.texto)).toEqual(["Glicemia"]);
    const n = devidas(listarCamas(), new Date(2026, 0, 1, 0, 10)); expect(n.map((x) => x.t.texto)).toEqual(["Antibiótico"]);
    setTarefa(c.id, listarCamas()[0].tarefas[0].id, { feita: true });
    expect(devidas(listarCamas(), new Date(2026, 0, 1, 8, 5))).toHaveLength(0);
  });
  it("passagem SBAR com pendentes e bundles", () => {
    const c = novaCama("Cama 7"); atualizarCama(c.id, { problema: "Sépsis urinária", S: "Febre", bundles: { cvc: { "Necessidade revista hoje": true } } }); addTarefa(c.id, "Hemoculturas", "10:00");
    const t = passagemSbar(listarCamas());
    expect(t).toContain("### Cama 7 — Sépsis urinária"); expect(t).toContain("10:00 Hemoculturas"); expect(t).toContain("Bundle Cateter venoso central:** 1/4");
  });
});
