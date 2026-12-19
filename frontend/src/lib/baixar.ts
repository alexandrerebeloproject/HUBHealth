/** Descarrega texto como ficheiro (fica só no computador). */
export function baixar(nome: string, texto: string, tipo = "text/plain") {
  const a = document.createElement("a"); const u = URL.createObjectURL(new Blob([texto], { type: `${tipo};charset=utf-8` }));
  a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
export const nomeFicheiro = (s: string) => (s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "conversa").toLowerCase();
