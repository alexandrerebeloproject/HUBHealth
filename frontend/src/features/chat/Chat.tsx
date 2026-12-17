import { useEffect, useRef, useState } from "react";
import { PROFILES } from "../../brain/prompts";
import { pickProvider } from "../../llm/router";
import { LLMError } from "../../llm/types";
import { Conversation, deleteConversation, listConversations, loadSettings, saveConversation } from "../../lib/store";

const REASONS: Record<string, string> = {
  MAX_TOKENS: "A resposta atingiu o limite de tamanho do modelo e ficou incompleta.",
  length: "A resposta atingiu o limite de tamanho do modelo e ficou incompleta.",
  SAFETY: "O Gemini bloqueou a resposta por filtros de segurança.",
  BLOCKED: "O pedido foi bloqueado pelo Gemini.",
  RECITATION: "O Gemini parou a resposta por filtro de citação.",
};

const newConv = (profile: string): Conversation => ({ id: crypto.randomUUID(), profile, title: "Nova conversa", updated: Date.now(), messages: [] });

export default function Chat({ profileId }: { profileId: string }) {
  const profile = PROFILES[profileId];
  const [list, setList] = useState<Conversation[]>([]);
  const [conv, setConv] = useState<Conversation>(newConv(profileId));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; canFallback: boolean } | null>(null);
  const [notice, setNotice] = useState("");
  const [used, setUsed] = useState("");
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const refresh = () => listConversations(profileId).then(setList).catch(() => {});
  useEffect(() => { setConv(newConv(profileId)); setError(null); refresh(); return () => abort.current?.abort(); }, [profileId]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [conv.messages]);

  async function run(c: Conversation, forceOllama = false) {
    setBusy(true); setError(null); setNotice("");
    const s = loadSettings();
    const { primary, fallback } = pickProvider(forceOllama ? { ...s, provider: "ollama" } : s);
    setUsed(primary.name);
    abort.current = new AbortController();
    const withReply: Conversation = { ...c, messages: [...c.messages, { role: "assistant", content: "" }] };
    setConv(withReply);
    let text = "";
    try {
      const stop = await primary.stream(profile.prompt, c.messages, (t) => {
        text += t;
        setConv({ ...withReply, messages: [...c.messages, { role: "assistant", content: text }] });
      }, abort.current.signal);
      if (stop) setNotice(REASONS[stop] ?? `A resposta parou antes do fim (${stop}).`);
    } catch (e) {
      const err = e instanceof LLMError ? e : new LLMError("Erro inesperado.");
      setError({ text: err.message, canFallback: !!fallback && err.kind !== "key" });
    }
    const final: Conversation = { ...c, updated: Date.now(), messages: text ? [...c.messages, { role: "assistant", content: text }] : c.messages };
    setConv(final);
    if (final.messages.length) await saveConversation(final).then(refresh).catch(() => {});
    setBusy(false);
  }

  function send() {
    const t = input.trim(); if (!t || busy) return;
    const c: Conversation = { ...conv, title: conv.messages.length ? conv.title : t.slice(0, 50), messages: [...conv.messages, { role: "user", content: t }] };
    setInput(""); run(c);
  }

  return (
    <div className="chat">
      <aside className="chat-list card">
        <button className="btn" onClick={() => { setConv(newConv(profileId)); setError(null); }}>+ Nova conversa</button>
        {list.map((c) => (
          <div key={c.id} className={`chat-item ${c.id === conv.id ? "active" : ""}`}>
            <button onClick={() => { setConv(c); setError(null); }}>{c.title}</button>
            <button aria-label="Apagar" onClick={async () => { await deleteConversation(c.id); if (c.id === conv.id) setConv(newConv(profileId)); refresh(); }}>×</button>
          </div>
        ))}
      </aside>
      <section className="chat-main card">
        <div className="chat-msgs">
          {conv.messages.length === 0 && <p className="hint">{profile.titulo}: escreva uma pergunta ou um caso fictício/desidentificado.</p>}
          {conv.messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>{m.content || (busy ? "…" : "")}</div>
          ))}
          {error && (
            <div className="msg err" role="alert">{error.text}
              {error.canFallback && <> <button className="btn" onClick={() => run({ ...conv, messages: conv.messages.filter((m, i, a) => !(i === a.length - 1 && m.role === "assistant" && !m.content)) }, true)}>Continuar no Ollama</button></>}
            </div>
          )}
          {notice && !busy && (
            <div className="msg err" role="status">{notice}{" "}
              <button className="btn" onClick={() => run({ ...conv, messages: [...conv.messages, { role: "user", content: "Continua a resposta a partir de onde parou." }] })}>Continuar</button>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="chat-input">
          <textarea value={input} rows={3} placeholder="Escreva aqui… (Enter envia, Shift+Enter nova linha)" disabled={busy}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
          {busy ? <button className="btn" onClick={() => abort.current?.abort()}>Parar</button> : <button className="btn" onClick={send}>Enviar</button>}
        </div>
        {used && <span className="hint">Fornecedor: {used}</span>}
      </section>
    </div>
  );
}
