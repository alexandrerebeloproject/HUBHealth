import { expect, test } from "./ajuda";

test("calculadora: favorito e histórico", async ({ page }) => {
  await page.goto("./#/geral/2");
  await page.getByRole("button", { name: "Marcar qSOFA como favorita" }).click();
  await expect(page.locator(".calc-lista")).toContainText("Favoritas");
  await page.locator(".calc-chip .calc-nome", { hasText: /^qSOFA$/ }).first().click();
  await page.getByLabel(/Frequência respiratória/).fill("24");
  await page.getByLabel(/TA sistólica/).fill("95");
  await page.getByRole("button", { name: "Calcular qSOFA" }).click();
  await expect(page.locator(".calc-hist")).toContainText("qSOFA: 2");
});

test("simulação: sem cenários pediátricos, regenerar e relatório de debriefing", async ({ page }) => {
  await page.goto("./#/simulacao");
  await expect(page.locator(".sim-card", { hasText: /pediátric/i })).toHaveCount(0);
  await page.getByRole("button", { name: /Bradicardia instável/ }).click();
  await page.getByRole("button", { name: "Atropina 500 µg" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /Regenerar cenário/ }).click();
  await expect(page.getByText("A gerar novo cenário…")).toBeVisible();
  await expect(page.locator(".treino-barra strong").first()).not.toHaveText("Bradicardia instável");
  await expect(page.locator(".treino-log")).not.toContainText("Sem resposta à atropina");
  await page.getByRole("button", { name: /Pacing transcutâneo/ }).click();
  await expect(page.getByRole("heading", { name: /debriefing/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Relatório de debriefing \(PDF\)/ })).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Relatório \(Markdown\)/ }).click()]);
  expect(dl.suggestedFilename()).toMatch(/^debriefing-.*\.md$/);
});

test("quiz: nome obrigatório, resultado guardado no cartão do quiz, editar pergunta e histórico", async ({ page, context }) => {
  await page.goto("./#/simulacao");
  await page.getByRole("tab", { name: "Quiz" }).click();
  await page.getByLabel("Título").fill("Quiz turno A");
  await page.getByLabel("Número de questões").selectOption("10");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copiar ligação" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const p2 = await context.newPage();
  await p2.goto(link);
  for (let i = 0; i < 10; i++) await p2.locator(`input[name=q${i}]`).first().check();
  await p2.getByRole("button", { name: /Terminar/ }).click();
  await expect(p2.getByRole("alert")).toContainText("Escreva o seu nome");
  await expect(p2.getByRole("button", { name: "Copiar resultado" })).toHaveCount(0);
  await p2.getByLabel(/O seu nome/).fill("Ana Silva");
  await p2.getByRole("button", { name: /Terminar/ }).click();
  await p2.getByRole("button", { name: "Copiar resultado" }).click();
  const msg = await p2.evaluate(() => navigator.clipboard.readText());
  expect(msg).toMatch(/HHQ1\./);
  await page.getByRole("tab", { name: "Os meus quizzes" }).click();
  await page.getByPlaceholder(/Cole aqui/).first().fill(msg);
  await page.getByRole("button", { name: "Registar resultados" }).first().click();
  await expect(page.getByText("1 resultado(s) novo(s) registado(s).")).toBeVisible();
  // fica guardado: depois de recarregar continua no cartão, sem voltar a colar
  await page.reload();
  await page.getByRole("tab", { name: "Quiz" }).click();
  await page.getByRole("tab", { name: "Os meus quizzes" }).click();
  const card = page.locator(".qz-card", { hasText: "Quiz turno A" });
  await expect(card).toContainText("1 participante");
  await card.click();
  await page.getByRole("tab", { name: /Resultados/ }).click();
  await expect(page.locator(".tab-res").first()).toContainText("Ana Silva");
  await page.getByRole("tab", { name: "Perguntas", exact: true }).click();
  await page.locator(".qz-perg li").first().getByRole("button", { name: /Editar/ }).click();
  await page.locator(".qz-edit textarea").fill("Pergunta revista pela equipa?");
  await page.getByRole("button", { name: "Guardar alterações" }).click();
  await expect(page.locator(".qz-perg li").first()).toContainText("Pergunta revista pela equipa?");
  await page.getByRole("tab", { name: /Histórico/ }).click();
  await expect(page.locator(".qz-hist")).toContainText("Pergunta editada (enunciado)");
  await expect(page.locator(".qz-hist")).toContainText("1 resultado(s) registado(s): Ana Silva");
  await expect(page.locator(".qz-hist")).toContainText("Ligação copiada");
});

test("árvore de decisão e verificador de fármacos", async ({ page }) => {
  await page.goto("./#/geral/3");
  await page.getByRole("tab", { name: /Hipercaliémia/ }).click();
  await page.getByRole("button", { name: /K⁺ ≥ 6,5/ }).click();
  await page.getByRole("button", { name: "Sim", exact: true }).click();
  await expect(page.locator(".dec")).toContainText("Gluconato de cálcio");
  await page.getByRole("button", { name: /Seguinte/ }).click();
  await expect(page.locator(".dec")).toContainText("Insulina de ação rápida");
  await page.goto("./#/geral/4");
  await page.getByLabel(/Fármacos \(um por linha/).fill("ramipril 5 mg\nespironolactona 25 mg\nibuprofeno");
  await page.getByLabel(/TFG/).fill("25");
  await expect(page.locator(".farm-alerta.alto").first()).toBeVisible();
  await expect(page.locator(".farm")).toContainText("Ajuste renal: AINE");
});

test("fluxogramas de consulta rápida: escolher algoritmo e ver ramos", async ({ page }) => {
  await page.goto("./#/simulacao");
  await page.getByRole("tab", { name: "Fluxogramas" }).click();
  await expect(page.locator(".fx-pagina h2")).toContainText("SBV adulto");
  await page.getByRole("tab", { name: "FV / TVsp" }).click();
  await expect(page.locator(".fx-chocavel").first()).toContainText("CHOQUE");
  await expect(page.locator(".fx-rot.sim").first()).toBeVisible();
  await page.getByRole("tab", { name: "Taquicardia instável" }).click();
  await expect(page.locator(".fx-quadro")).toContainText("Cardioversão elétrica SINCRONIZADA");
  await page.getByRole("tab", { name: "4H / 4T" }).click();
  await expect(page.locator(".fx-grelha .fx-no")).toHaveCount(8);
});
