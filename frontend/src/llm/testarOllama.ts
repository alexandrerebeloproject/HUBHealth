// Diagnóstico da ligação ao Ollama: diz o que falta em vez de um erro genérico.
export interface TesteOllama { estado: "ok" | "aviso" | "erro"; texto: string; comandos?: string[]; modelos?: string[] }
type Buscar = (url: string, o?: RequestInit) => Promise<Response>;

const semTag = (m: string) => m.trim().replace(/:latest$/, "");
/** Modelos configurados na app que ainda não foram descarregados. */
export const emFalta = (querem: string[], tem: string[]) => { const t = new Set(tem.map(semTag)); return [...new Set(querem.map(semTag))].filter((m) => m && !t.has(m)); };

export async function testarOllama(url: string, modelos: { texto: string; visao: string; embeddings: string }, origem = location.origin, buscar: Buscar = (u, o) => fetch(u, o), limite = 30_000): Promise<TesteOllama> {
  const alvo = url.trim().replace(/\/+$/, "") + "/api/tags"; const sinal = () => AbortSignal.timeout(limite);
  const semOrigem: TesteOllama = { estado: "erro", texto: "O Ollama está a correr, mas não autoriza este site. Corra o comando abaixo no PowerShell, feche o Ollama (ícone junto ao relógio → Quit), volte a abri-lo e teste de novo.", comandos: [`setx OLLAMA_ORIGINS "${origem}"`] };
  let r: Response;
  try { r = await buscar(alvo, { signal: sinal() }); }
  catch (e: any) {
    if (e?.name === "TimeoutError") return { estado: "erro", texto: "O Ollama não respondeu a tempo. Se o Chrome mostrou um pedido de acesso à rede local ou a aplicações do dispositivo, escolha Permitir e teste de novo." };
    // Um pedido «no-cors» chega ao Ollama mesmo sem autorização: distingue «não autorizado» de «não está a correr».
    try { await buscar(alvo, { mode: "no-cors", signal: sinal() }); return semOrigem; }
    catch { return { estado: "erro", texto: "Não consegui chegar ao Ollama. Confirme que está aberto (ícone junto ao relógio) e que o URL está certo. Se o Chrome perguntou pelo acesso à rede local e foi recusado, autorize-o no ícone à esquerda do endereço do site e teste de novo." }; }
  }
  if (r.status === 403) return semOrigem;
  if (!r.ok) return { estado: "erro", texto: `O Ollama respondeu com o erro ${r.status}.` };
  let tem: string[];
  try { tem = ((await r.json()).models ?? []).map((m: { name: string }) => m.name); } catch { return { estado: "erro", texto: "Este URL respondeu, mas não parece ser o Ollama." }; }
  const lista = tem.length ? ` Modelos instalados: ${tem.join(", ")}.` : " Ainda não tem modelos instalados.";
  if (emFalta([modelos.texto], tem).length) return { estado: "aviso", modelos: tem, texto: `Ligação ao Ollama a funcionar.${lista} Falta o modelo de texto; descarregue-o com:`, comandos: [`ollama pull ${modelos.texto.trim()}`] };
  const op = emFalta([modelos.visao, modelos.embeddings], tem);
  return { estado: "ok", modelos: tem, texto: `Ollama pronto a usar.${lista}${op.length ? " Opcionais em falta (imagens e pesquisa por significado):" : ""}`, comandos: op.map((m) => `ollama pull ${m}`) };
}
