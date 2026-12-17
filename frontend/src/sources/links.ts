// Pesquisas dirigidas (sem scraping): só abrem a pesquisa no site oficial.
export interface DeepLink { label: string; url: string }
export function deepLinks(q: string): DeepLink[] {
  const e = encodeURIComponent(q);
  return [
    { label: "Google Académico", url: `https://scholar.google.com/scholar?q=${e}` },
    { label: "Cochrane Library", url: `https://www.cochranelibrary.com/search?searchBy=1&searchText=${e}` },
    { label: "SciELO", url: `https://search.scielo.org/?q=${e}` },
    { label: "MSD Manuals", url: `https://www.msdmanuals.com/search?query=${e}` },
    { label: "ESC Guidelines", url: `https://www.escardio.org/search#q=${e}` },
  ];
}
