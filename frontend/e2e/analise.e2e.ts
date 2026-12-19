import { Page } from "@playwright/test";
import { expect, semear, test } from "./ajuda";

/** Ollama simulado: responde com o texto dado (formato NDJSON do /api/chat). */
async function ollamaFalso(page: Page, resposta: (pedido: any) => string) {
  await page.route(/(localhost|127\.0\.0\.1):11434\/api\/chat/, async (r) => {
    const txt = resposta(JSON.parse(r.request().postData() ?? "{}"));
    await r.fulfill({ contentType: "application/x-ndjson", body: JSON.stringify({ message: { content: txt } }) + "\n" + JSON.stringify({ done: true, done_reason: "stop" }) + "\n" });
  });
}

test("linha temporal: gráficos, alertas KDIGO/K⁺ e tabela", async ({ page }) => {
  await page.goto("./#/turno");
  await page.getByRole("button", { name: "Ver exemplo" }).click();
  await expect(page.locator(".lt-g")).toHaveCount(6);
  const al = page.locator(".lt-al");
  await expect(al).toContainText("KDIGO");
  await expect(al).toContainText("estádio 2");
  await expect(al).toContainText("K⁺ 6.2");
  await expect(al).toContainText("Troponina 12 → 38");
  await page.getByText("Ver como tabela").click();
  await expect(page.locator(".lt table")).toContainText("Creatinina");
});

test("notas SBAR organizadas pela IA, com desidentificação antes do envio", async ({ page }) => {
  let enviado = "";
  await ollamaFalso(page, (p) => { enviado = p.messages.map((m: any) => m.content).join("\n"); return JSON.stringify({ S: "Hipercaliémia 6.4", B: "DRC 4 em HD", A: "Risco de arritmia", R: "HD urgente" }); });
  await page.goto("./#/turno/1");
  await page.getByLabel("Notas soltas").fill("Sr. João Silva, processo 1234567, K 6.4, DRC 4 em HD. Pedir HD urgente.");
  await expect(page.getByText(/Possíveis identificadores/)).toBeVisible();
  await page.getByRole("button", { name: /Organizar em SBAR/ }).click();
  await expect(page.getByLabel(/R — Recomendação/)).toHaveValue("HD urgente");
  expect(enviado).not.toContain("1234567");
});

test("2.ª opinião: o outro modelo responde e compara", async ({ page }) => {
  await semear(page, { id: "c2", profile: "geral", title: "Dor torácica", updated: Date.now(), messages: [
    { role: "user", content: "Dor torácica com ST normal: que fazer?" },
    { role: "assistant", content: "Seriar troponina.", provider: "gemini", modelo: "gemini-x" },
  ] });
  await page.evaluate(() => localStorage.setItem("scc.settings.v1", JSON.stringify({ provider: "auto", gemini_api_key: "k", gemini_model: "gemini-x" })));
  await ollamaFalso(page, () => "ECG seriado e troponina.\n\n### Concordância com a 1.ª resposta\nAcordo: seriar troponina.");
  await page.goto("./#/geral");
  await page.locator(".chat-item button", { hasText: "Dor torácica" }).click();
  await page.getByRole("button", { name: /2\.ª opinião/ }).click();
  const seg = page.locator(".segunda");
  await expect(seg).toContainText("Ollama");
  await expect(seg).toContainText("Concordância com a 1.ª resposta");
});

test("comparar ECG: FA de novo e QRS largo", async ({ page }) => {
  await page.goto("./#/cardio");
  await page.getByText("Comparar dois ECG").click();
  const f = (c: string, k: string, v: string) => page.getByLabel(`${c} ${k}`, { exact: true }).fill(v);
  await f("A (anterior)", "FC (bpm)", "70"); await f("A (anterior)", "QRS (ms)", "90"); await f("A (anterior)", "QT (ms)", "400");
  await f("B (atual)", "FC (bpm)", "120"); await f("B (atual)", "QRS (ms)", "130"); await f("B (atual)", "QT (ms)", "380");
  await page.getByLabel("B (atual) Ritmo", { exact: true }).selectOption("irregular");
  await page.getByLabel("B (atual) Onda P", { exact: true }).selectOption("ausente");
  const c = page.locator(".cmp-ecg");
  await expect(c).toContainText("fibrilhação auricular");
  await expect(c).toContainText("QRS alargou");
});
