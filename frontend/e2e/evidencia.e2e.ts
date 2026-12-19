import { Page } from "@playwright/test";
import { expect, test } from "./ajuda";

const BIB = Buffer.from(`@article{a1, author={Smith, John and Silva, Maria}, title={Cool dialysate and intradialytic hypotension}, journal={Kidney Int}, year={2021}, volume={99}, number={2}, pages={10--20}, doi={10.1/ki.1}}
@article{a2, author={Costa, Ana}, title={Potassium binders in haemodialysis}, journal={BMJ}, year={2023}, doi={10.1/bmj.2}}`);

/** PubMed simulado: devolve os artigos do conjunto atual; o resto das fontes falha (sem rede). */
async function pubmedFalso(page: Page, conj: { ids: string[] }) {
  await page.route(/eutils\.ncbi\.nlm\.nih\.gov\/.*esearch/, (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ esearchresult: { idlist: conj.ids } }) }));
  await page.route(/eutils\.ncbi\.nlm\.nih\.gov\/.*efetch/, (r) => r.fulfill({ contentType: "text/xml", body: `<PubmedArticleSet>${conj.ids.map((i) => `<PubmedArticle><MedlineCitation><PMID>${i}</PMID><Article><Journal><Title>J</Title><JournalIssue><PubDate><Year>2025</Year></PubDate></JournalIssue></Journal><ArticleTitle>Artigo ${i}</ArticleTitle></Article></MedlineCitation></PubmedArticle>`).join("")}</PubmedArticleSet>` }));
  await page.route(/semanticscholar|openalex|clinicaltrials|pmc\.ncbi/, (r) => r.abort());
}

test("referências: importar BibTeX, ficha de leitura crítica e tabela comparativa", async ({ page }) => {
  await page.goto("./#/evidencia");
  await page.locator(".ev-refs input[type=file]").setInputFiles({ name: "r.bib", mimeType: "text/plain", buffer: BIB });
  await expect(page.getByRole("status")).toContainText("2 importadas");
  await expect(page.locator(".ev-refs")).toContainText("Smith J, Silva M. Cool dialysate and intradialytic hypotension. Kidney Int. 2021;99(2):10-20.");
  await page.getByLabel("Estilo").selectOption("apa");
  await expect(page.locator(".ev-refs")).toContainText("Smith, J., & Silva, M. (2021).");
  await page.locator(".ev-ref", { hasText: "Cool dialysate" }).getByRole("button", { name: "leitura crítica" }).click();
  await expect(page).toHaveURL(/#\/evidencia\/1$/);
  await page.getByLabel("P — População").fill("Adultos em hemodiálise");
  await page.getByLabel("I — Intervenção/exposição").fill("Dialisado arrefecido");
  await page.locator("input[name=rob-rand]").first().check();
  await page.getByLabel(/↓ Imprecisão/).selectOption("1");
  await expect(page.locator(".ev-ficha h4").nth(2)).toContainText("moderada");
  await page.getByRole("button", { name: "Guardar ficha" }).click();
  await page.getByRole("tab", { name: "Comparar estudos" }).click();
  await expect(page.locator(".ev-tab")).toContainText("Adultos em hemodiálise");
  await expect(page.locator(".ev-tab")).toContainText("moderada");
});

test("revisão sistemática: estratégia, pesquisa, triagem e PRISMA", async ({ page }) => {
  const conj = { ids: ["11", "12", "13"] }; await pubmedFalso(page, conj);
  await page.goto("./#/evidencia/3");
  page.once("dialog", (d) => d.accept("Dialisado frio"));
  await page.getByRole("button", { name: "＋ Nova revisão" }).click();
  await page.getByLabel("População").fill("hemodialysis");
  await page.getByLabel("Intervenção").fill("cool dialysate");
  await page.getByLabel("Resultado").fill("hypotension");
  await expect(page.locator(".ev-estr")).toHaveText('(hemodialysis[tiab]) AND ("cool dialysate"[tiab]) AND (hypotension[tiab])');
  await page.getByRole("button", { name: "Pesquisar nas fontes ativas" }).click();
  await expect(page.getByRole("status")).toContainText("3 registos novos");
  const regs = page.locator(".ev-reg");
  await regs.nth(0).getByRole("button", { name: "Incluir" }).click();
  await regs.nth(1).getByRole("button", { name: "Excluir" }).click();
  await regs.nth(2).getByRole("button", { name: "Talvez" }).click();
  await page.getByRole("tab", { name: /Texto integral/ }).click();
  await regs.nth(0).getByRole("button", { name: "Incluir" }).click();
  await regs.nth(1).getByLabel("Excluir por motivo").selectOption("população diferente");
  const pr = page.locator(".prisma");
  await expect(pr).toContainText("Registos identificados3");
  await expect(pr).toContainText("população diferente: 1");
  await expect(pr.locator(".pr-fim")).toContainText("1");
});

test("alertas: linha de base e depois só os artigos novos", async ({ page }) => {
  const conj = { ids: ["21", "22"] }; await pubmedFalso(page, conj);
  await page.goto("./#/evidencia/4");
  await page.getByLabel("Nova pesquisa a seguir").fill("hyperkalaemia dialysis");
  await page.getByRole("button", { name: "Seguir pesquisa" }).click();
  await expect(page.getByRole("status")).toContainText("linha de base criada (2 artigos)");
  conj.ids = ["21", "22", "23"];
  await page.getByRole("button", { name: "Verificar", exact: true }).click();
  await expect(page.locator(".ev-alerta")).toContainText("1 novos");
  await expect(page.locator(".ev-alerta")).toContainText("Artigo 23");
  await page.getByRole("button", { name: "＋ Referências" }).click();
  await page.getByRole("tab", { name: "Referências" }).click();
  await expect(page.locator(".ev-refs")).toContainText("Artigo 23");
});

test("leitor: destacar texto de um documento indexado", async ({ page }) => {
  await page.goto("./");
  await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open("scc-rag", 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("docs", { keyPath: "id", autoIncrement: true }).createIndex("path", "path", { unique: true }); d.createObjectStore("chunks", { keyPath: "id", autoIncrement: true }).createIndex("docId", "docId"); };
    r.onsuccess = () => { const t = r.result.transaction(["docs", "chunks"], "readwrite");
      t.objectStore("docs").put({ id: 1, path: "g/kdigo.pdf", size: 1, mtime: 1, title: "KDIGO teste", status: "ok", chunks: 1, pages: 1, type: "guideline", specialties: [], year: 2024, doi: null });
      t.objectStore("chunks").put({ docId: 1, page: 3, text: "Recomendamos vigiar o potássio sérico após iniciar IECA." });
      t.oncomplete = () => res(0); };
  }));
  await page.goto("./#/evidencia/6");
  await page.getByRole("button", { name: "KDIGO teste" }).click();
  await expect(page.locator(".ev-p")).toContainText("vigiar o potássio");
  await page.evaluate(() => { const n = document.querySelector(".ev-p span")!.firstChild!; const r = document.createRange(); r.setStart(n, 13); r.setEnd(n, 37); const s = getSelection()!; s.removeAllRanges(); s.addRange(r); });
  await page.locator(".ev-pag").dispatchEvent("mouseup");
  await page.getByRole("button", { name: /Destacar/ }).click();
  await expect(page.locator(".ev-p mark")).toHaveText("vigiar o potássio sérico");
  await expect(page.locator(".ev-dest")).toContainText("p. 3");
});
