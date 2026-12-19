// Voz: ditado (reconhecimento do Chrome, que ENVIA o áudio para servidores da Google) e leitura em voz alta (local).
const KA = "scc.voz.aceite";
export const ditadoSuportado = () => typeof window !== "undefined" && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window);
export const leituraSuportada = () => typeof window !== "undefined" && "speechSynthesis" in window;
export const AVISO_DITADO = "O ditado usa o reconhecimento de voz do Chrome, que envia o áudio para servidores da Google para ser transcrito. Não dite nomes, números de processo nem outros dados identificáveis. Continuar?";
export function aceitarAviso(): boolean {
  if (localStorage.getItem(KA) === "1") return true;
  const ok = window.confirm(AVISO_DITADO); if (ok) localStorage.setItem(KA, "1"); return ok;
}
/** Começa o ditado em pt-PT; devolve uma função para parar. */
export function ditar(onTexto: (t: string, final: boolean) => void, onFim: (erro?: string) => void): () => void {
  const SR: any = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
  const r = new SR(); r.lang = "pt-PT"; r.continuous = true; r.interimResults = true;
  r.onresult = (e: any) => { for (let i = e.resultIndex; i < e.results.length; i++) onTexto(e.results[i][0].transcript, e.results[i].isFinal); };
  r.onerror = (e: any) => onFim(e.error === "not-allowed" ? "Permissão do microfone recusada." : e.error === "network" ? "Sem ligação ao serviço de voz." : `Erro no ditado (${e.error}).`);
  r.onend = () => onFim(); r.start();
  return () => { try { r.stop(); } catch { /* já parou */ } };
}
/** Lê em voz alta (sintetizador do sistema, sem rede). Remove marcas de Markdown e citações. */
export function lerEmVozAlta(texto: string) {
  const u = new SpeechSynthesisUtterance(texto.replace(/\[F\d+\]/g, "").replace(/[#*_`|>]/g, " ").replace(/\s+/g, " ").slice(0, 6000));
  u.lang = "pt-PT"; const v = speechSynthesis.getVoices().find((x) => x.lang === "pt-PT") ?? speechSynthesis.getVoices().find((x) => x.lang.startsWith("pt")); if (v) u.voice = v;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
export const pararLeitura = () => leituraSuportada() && speechSynthesis.cancel();
