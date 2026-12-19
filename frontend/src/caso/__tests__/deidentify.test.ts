import { describe, expect, it } from "vitest";
import { redact } from "../deidentify";

describe("números de processo", () => {
  it("deteta e substitui processo/episódio com 4+ dígitos", () => {
    expect(redact("Sr. João Silva, processo 1234567, K 6.4")).not.toMatch(/1234567|João/);
    expect(redact("N.º de processo: 98765")).toContain("[PROCESSO]");
    expect(redact("episódio nº 4455, Hb 9")).toContain("Hb 9");
    expect(redact("K 6.4 às 1200")).toBe("K 6.4 às 1200");
  });
});
