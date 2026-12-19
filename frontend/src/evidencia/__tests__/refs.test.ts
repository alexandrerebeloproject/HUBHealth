// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { apa, bibtex, guardarRefs, importar, listarRefs, lerBibtex, lerRis, ris, vancouver, Ref } from "../refs";

const BIB = `@article{smith2020,
  author = {Smith, John A. and Silva, Maria},
  title = {Early {dialysis} in AKI: a trial},
  journal = {N Engl J Med}, year = 2020, volume = {383}, number = "3", pages = {240--251},
  doi = {10.1056/NEJMoa2000741}
}
@comment{ignorar}`;
const RIS = `TY  - JOUR
AU  - Costa, Ana
AU  - Rebelo, Pedro
TI  - Hyperkalaemia management
JO  - BMJ
PY  - 2019
VL  - 365
SP  - l1
DO  - 10.1136/bmj.l1
ER  - `;

describe("referências", () => {
  beforeEach(() => localStorage.clear());
  it("lê BibTeX com chavetas, aspas e números", () => {
    const [r] = lerBibtex(BIB);
    expect(r).toMatchObject({ titulo: "Early dialysis in AKI: a trial", ano: 2020, volume: "383", numero: "3", paginas: "240-251", revista: "N Engl J Med" });
    expect(r.autores).toEqual(["Smith, John A.", "Silva, Maria"]);
  });
  it("lê RIS e deteta o formato", () => {
    expect(lerRis(RIS)[0]).toMatchObject({ titulo: "Hyperkalaemia management", ano: 2019, doi: "10.1136/bmj.l1" });
    expect(importar(RIS)[0].autores).toEqual(["Costa, Ana", "Rebelo, Pedro"]);
  });
  it("guarda sem duplicar por DOI", () => {
    expect(guardarRefs(lerBibtex(BIB))).toEqual({ adicionadas: 1, duplicadas: 0 });
    expect(guardarRefs(lerBibtex(BIB))).toEqual({ adicionadas: 0, duplicadas: 1 });
    expect(listarRefs()).toHaveLength(1);
  });
  it("formata Vancouver e APA", () => {
    guardarRefs(lerBibtex(BIB)); const r = listarRefs()[0] as Ref;
    expect(vancouver(r)).toBe("Smith JA, Silva M. Early dialysis in AKI: a trial. N Engl J Med. 2020;383(3):240-251. doi:10.1056/NEJMoa2000741");
    expect(apa(r)).toBe("Smith, J. A., & Silva, M. (2020). Early dialysis in AKI: a trial. N Engl J Med, 383(3), 240-251. https://doi.org/10.1056/NEJMoa2000741");
  });
  it("exporta e volta a importar (ida e volta)", () => {
    guardarRefs(lerBibtex(BIB)); const l = listarRefs();
    expect(lerBibtex(bibtex(l))[0].titulo).toBe(l[0].titulo);
    expect(lerRis(ris(l))[0].paginas).toBe("240-251");
  });
});
