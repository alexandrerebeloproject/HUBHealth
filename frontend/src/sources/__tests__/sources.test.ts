// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { buildPubmedTerm, evidenceFromTypes, parsePubmedXml } from "../pubmed";
import { parsePmcSummary } from "../pmc";
import { parseTrials } from "../clinicaltrials";
import { parseS2 } from "../semanticscholar";
import { abstractFromInverted, parseOpenAlex } from "../openalex";
import { parseYoutube } from "../youtube";
import { mergeItems } from "../merge";
import { searchAll } from "../index";
import { DEFAULT_SOURCES } from "../index";
import { parseQueriesJson } from "../../brain/queries";
import { SourceItem } from "../types";

const XML = `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>123</PMID><Article><Journal><JournalIssue><PubDate><Year>2023</Year></PubDate></JournalIssue><Title>Cochrane Database Syst Rev</Title></Journal>
<ArticleTitle>Anticoagulation for AF: a meta-analysis</ArticleTitle><Abstract><AbstractText Label="BACKGROUND">Fundo.</AbstractText><AbstractText>Resultado.</AbstractText></Abstract>
<AuthorList><Author><LastName>Silva</LastName><Initials>A</Initials></Author></AuthorList><PublicationTypeList><PublicationType>Meta-Analysis</PublicationType></PublicationTypeList></Article></MedlineCitation>
<PubmedData><ArticleIdList><ArticleId IdType="doi">10.1000/ABC.1</ArticleId></ArticleIdList></PubmedData></PubmedArticle></PubmedArticleSet>`;

const item = (o: Partial<SourceItem>): SourceItem => ({ source: "pubmed", sources: ["pubmed"], title: "T", authors: [], year: 2020, venue: null, doi: null, pmid: null, nct: null, url: "u", abstract: "", evidence: "não classificado", ...o });

describe("parsers", () => {
  it("pubmed xml", () => {
    const [a] = parsePubmedXml(XML);
    expect(a.pmid).toBe("123"); expect(a.doi).toBe("10.1000/ABC.1"); expect(a.year).toBe(2023); expect(a.evidence).toBe("meta-análise");
    expect(a.abstract).toBe("BACKGROUND: Fundo. Resultado."); expect(a.authors).toEqual(["Silva A"]);
  });
  it("filtros pubmed", () => {
    expect(buildPubmedTerm("af", { rct: true, meta: true })).toBe('(af) AND ("Meta-Analysis"[pt] OR "Randomized Controlled Trial"[pt])');
    expect(buildPubmedTerm("af", {})).toBe("af");
  });
  it("evidência", () => { expect(evidenceFromTypes(["Practice Guideline"], null)).toBe("guideline"); expect(evidenceFromTypes(["Journal Article"], "Cochrane Database Syst Rev")).toBe("revisão sistemática"); });
  it("pmc", () => expect(parsePmcSummary({ result: { uids: ["9"], 9: { title: "X", pubdate: "2021 Jan", articleids: [{ idtype: "pmcid", value: "PMC9" }, { idtype: "doi", value: "10.1/x" }] } } })[0].url).toContain("PMC9"));
  it("clinicaltrials", () => expect(parseTrials({ studies: [{ protocolSection: { identificationModule: { nctId: "NCT01", briefTitle: "T" }, statusModule: { startDateStruct: { date: "2022-03" } } } }] })[0]).toMatchObject({ nct: "NCT01", year: 2022 }));
  it("s2", () => expect(parseS2({ data: [{ title: "A randomized trial", year: 2019, externalIds: { DOI: "10.2/y", PubMed: "5" }, authors: [{ name: "J" }], citationCount: 3 }] })[0]).toMatchObject({ doi: "10.2/y", pmid: "5", evidence: "RCT" }));
  it("openalex", () => {
    expect(abstractFromInverted({ Olá: [0], mundo: [1] })).toBe("Olá mundo");
    expect(parseOpenAlex({ results: [{ title: "Systematic review of X", doi: "https://doi.org/10.3/z", publication_year: 2021, ids: { pmid: "https://pubmed.ncbi.nlm.nih.gov/77" } }] })[0]).toMatchObject({ doi: "10.3/z", pmid: "77", evidence: "revisão sistemática" });
  });
  it("youtube", () => expect(parseYoutube({ items: [{ id: { videoId: "abc" }, snippet: { title: "Aula", publishedAt: "2022-01-01T00:00:00Z" } }] })[0]).toMatchObject({ evidence: "vídeo educacional", year: 2022 }));
});

describe("merge", () => {
  it("remove duplicados por DOI/PMID/título e ordena por evidência", () => {
    const r = mergeItems([
      [item({ title: "Estudo A longo título para teste", doi: "10.1/A", evidence: "RCT", abstract: "curto" })],
      [item({ source: "openalex", sources: ["openalex"], title: "Outro", doi: "https://doi.org/10.1/a", abstract: "resumo mais comprido", evidence: "meta-análise" }),
       item({ title: "Guideline X", evidence: "guideline", pmid: "9" }), item({ title: "Vídeo", evidence: "vídeo educacional" }),
       item({ title: "Guideline X", pmid: "9", evidence: "não classificado", source: "pmc", sources: ["pmc"] })],
    ]);
    expect(r.length).toBe(3);
    expect(r.map((x) => x.evidence)).toEqual(["guideline", "meta-análise", "vídeo educacional"]);
    expect(r[1].sources).toEqual(["pubmed", "openalex"]); expect(r[1].abstract).toBe("resumo mais comprido");
    expect(r[0].sources).toEqual(["pubmed", "pmc"]);
  });
});

describe("searchAll", () => {
  it("falha de uma fonte não bloqueia as outras", async () => {
    const orig = globalThis.fetch;
    globalThis.fetch = (async (u: string) => String(u).includes("openalex") ? new Response(JSON.stringify({ results: [{ title: "Meta-analysis of Z", doi: "10.9/q" }] }), { status: 200 }) : new Response("x", { status: 500 })) as any;
    const r = await searchAll("z", { ...DEFAULT_SOURCES, pubmed: false, semanticscholar: true, openalex: true }, {});
    globalThis.fetch = orig;
    expect(r.items.length).toBe(1);
    expect(r.status.find((s) => s.id === "semanticscholar")?.ok).toBe(false);
    expect(r.status.find((s) => s.id === "openalex")?.ok).toBe(true);
  });
});

describe("queries", () => {
  it("json rodeado de markdown", () => expect(parseQueriesJson('```json\n{"pubmed":"a AND b","general":"a b"}\n```')).toEqual({ pubmed: "a AND b", general: "a b" }));
  it("inválido", () => expect(parseQueriesJson("sem json")).toBeNull());
});

describe("queries por fonte", () => {
  it("PubMed recebe a query booleana e as outras as palavras-chave", async () => {
    const urls: string[] = []; const orig = globalThis.fetch;
    globalThis.fetch = (async (u: string) => { urls.push(String(u)); return new Response("{}", { status: 200 }); }) as any;
    await searchAll({ pubmed: '"AF"[Mesh] AND x', general: "atrial fibrillation lecture" }, { ...DEFAULT_SOURCES, pubmed: true, openalex: true, semanticscholar: false, youtube: false }, {});
    globalThis.fetch = orig;
    expect(urls.some((u) => u.includes("esearch") && decodeURIComponent(u).includes('"AF"[Mesh] AND x'))).toBe(true);
    expect(urls.some((u) => u.includes("openalex") && u.includes("atrial%20fibrillation%20lecture"))).toBe(true);
  });
});
