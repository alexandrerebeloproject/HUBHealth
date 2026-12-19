import { describe, expect, it } from "vitest";
import { reconhecer, verificar, relatorio } from "../regras";

const ids = (t: string) => reconhecer(t).encontrados;

describe("verificador de fármacos", () => {
  it("reconhece nomes, sinónimos e ignora doses", () => {
    const r = reconhecer("Ramipril 5 mg, aldactone 25mg\nIbuprofeno 400 mg; xpto");
    expect(r.encontrados.map((f) => f.id)).toEqual(["iecas", "espironolactona", "aine"]);
    expect(r.desconhecidos).toEqual(["xpto"]);
  });
  it("QT duplo e QTc ≥ 500", () => {
    const a = verificar(ids("haloperidol, citalopram"), { qtc: 510 });
    expect(a.some((x) => x.titulo.startsWith("Vários fármacos que prolongam") && x.nivel === "alto")).toBe(true);
    expect(a.some((x) => x.titulo.includes("510"))).toBe(true);
  });
  it("hipercaliémia, duplo bloqueio e triple whammy", () => {
    const a = verificar(ids("ramipril, losartan, ibuprofeno, furosemida"), { tfg: 40 });
    const t = a.map((x) => x.titulo).join("|");
    expect(t).toContain("Duplo bloqueio"); expect(t).toContain("Triple whammy"); expect(t).toContain("hipercaliémia");
  });
  it("ajuste renal escolhe o limiar mais restritivo", () => {
    expect(verificar(ids("metformina"), { tfg: 25 })[0].texto).toContain("contraindicada");
    expect(verificar(ids("metformina"), { tfg: 40 })[0].texto).toContain("30–44");
    expect(verificar(ids("metformina"), { tfg: 70 })).toHaveLength(0);
  });
  it("beta-bloqueante + verapamil é alto; amiodarona + digoxina", () => {
    expect(verificar(ids("bisoprolol, verapamil")).find((x) => x.titulo.includes("bradicardizante"))?.nivel).toBe("alto");
    expect(verificar(ids("amiodarona, digoxina")).some((x) => x.titulo === "Amiodarona + digoxina")).toBe(true);
  });
  it("relatório sem alertas avisa que não exclui", () => {
    expect(relatorio(ids("metformina"), [], {})).toContain("não exclui");
  });
});
