"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Markdown } from "./components/markdown";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type Chat = {
  id: string;
  title: string;
  model: string;
  messages: ChatMessage[];
};

const STORAGE_KEY = "civil-war-ww3-chats";
const MODELS = [
  { id: "gpt-4o-mini", name: "GPT-4o mini" },
  { id: "gpt-4.1-mini", name: "GPT-4.1 mini" },
  { id: "gpt-4.1", name: "GPT-4.1" },
];

export default function Home() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [preferredModel, setPreferredModel] = useState(MODELS[0].id);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const activeChat = chats.find((chat) => chat.id === activeId);

  // Browser storage is loaded after mount so server and initial client HTML match.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const savedModel = localStorage.getItem("civil-war-ww3-model");
      if (savedModel && MODELS.some((model) => model.id === savedModel)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreferredModel(savedModel);
      }
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const validChats = parsed.filter(
            (chat): chat is Chat =>
              chat &&
              typeof chat.id === "string" &&
              typeof chat.title === "string" &&
              MODELS.some((model) => model.id === chat.model) &&
              Array.isArray(chat.messages) &&
              chat.messages.every(
                (message: ChatMessage) =>
                  message &&
                  (message.role === "user" || message.role === "assistant") &&
                  typeof message.content === "string",
              ),
          );
          setChats(validChats);
          setActiveId(validChats[0]?.id ?? null);
          if (!savedModel) {
            setPreferredModel(validChats[0]?.model ?? MODELS[0].id);
          }
        }
      }
    } catch (error) {
      console.error("Could not load saved chats", error);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
    } catch (error) {
      console.error("Could not save chats", error);
    }
  }, [chats, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("civil-war-ww3-model", preferredModel);
    } catch (error) {
      console.error("Could not save model preference", error);
    }
  }, [preferredModel, ready]);

  function updateChat(id: string, update: (chat: Chat) => Chat) {
    setChats((current) =>
      current.map((chat) => (chat.id === id ? update(chat) : chat)),
    );
  }

  function startNewChat() {
    setActiveId(null);
    setInput("");
    inputRef.current?.focus();
  }

  function deleteChat(id: string) {
    setChats((current) => current.filter((chat) => chat.id !== id));
    if (activeId === id) setActiveId(null);
  }

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const content = input.trim();
    if (!content || isLoading) return;

    const chat =
      activeChat ??
      ({
        id: crypto.randomUUID(),
        title: content.slice(0, 40),
        model: preferredModel,
        messages: [],
      } satisfies Chat);
    const conversation = [...chat.messages, { role: "user", content } as const];
    setChats((current) => [
      { ...chat, messages: conversation },
      ...current.filter((item) => item.id !== chat.id),
    ]);
    setActiveId(chat.id);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation, model: chat.model }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Unable to get a response");
      }
      if (!response.body) throw new Error("The response stream was unavailable");

      updateChat(chat.id, (current) => ({
        ...current,
        messages: [...conversation, { role: "assistant", content: "" }],
      }));

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantText += decoder.decode(value, { stream: true });
        updateChat(chat.id, (current) => ({
          ...current,
          messages: [
            ...conversation,
            { role: "assistant", content: assistantText },
          ],
        }));
      }
      assistantText += decoder.decode();
      updateChat(chat.id, (current) => ({
        ...current,
        messages: [
          ...conversation,
          { role: "assistant", content: assistantText },
        ],
      }));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "An unexpected error occurred";
      updateChat(chat.id, (current) => ({
        ...current,
        messages: [
          ...conversation,
          { role: "assistant", content: `Error: ${message}` },
        ],
      }));
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }

  const currentMessages = activeChat?.messages ?? [];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">✳</span> GPT Chat</div>
        <button className="new-chat" onClick={startNewChat}>＋ New chat</button>
        <p className="history-label">RECENT</p>
        <nav className="chat-history" aria-label="Chat history">
          {chats.map((chat) => (
            <div className={`history-item ${chat.id === activeId ? "selected" : ""}`} key={chat.id}>
              <button className="history-select" onClick={() => setActiveId(chat.id)}>
                <span>{chat.title || "New chat"}</span>
              </button>
              <button
                className="delete-chat"
                aria-label={`Delete ${chat.title}`}
                title="Delete chat"
                onClick={() => deleteChat(chat.id)}
              >
                ×
              </button>
            </div>
          ))}
          {chats.length === 0 && <p className="no-history">Your chats will appear here.</p>}
        </nav>
        <div className="sidebar-footer">Saved in this browser<Link className="game-shortcut" href="/game">Open strategy game →</Link></div>
      </aside>

      <section className="chat-area" aria-label="GPT chat">
        <header className="topbar">
          <div className="mobile-brand"><span className="status-dot" /> GPT Chat</div>
          <label className="model-picker">
            <span>Model</span>
            <select
              aria-label="Choose GPT model"
              value={activeChat?.model ?? preferredModel}
              disabled={isLoading}
              onChange={(event) => {
                setPreferredModel(event.target.value);
                if (activeChat) {
                  updateChat(activeChat.id, (chat) => ({
                    ...chat,
                    model: event.target.value,
                  }));
                }
              }}
            >
              {MODELS.map((model) => <option value={model.id} key={model.id}>{model.name}</option>)}
            </select>
          </label>
          <Link className="game-top-link" href="/game">Strategy game ↗</Link>
        </header>

        <div className="messages" aria-live="polite">
          {currentMessages.length === 0 ? (
            <div className="empty-state">
              <div className="welcome-icon">✳</div>
              <h1>What can I help with?</h1>
              <p>Ask a question, explore an idea, or get help with a task.</p>
            </div>
          ) : currentMessages.map((message, index) => (
            <article className={`message ${message.role}`} key={`${activeId}-${index}`}>
              <div className="message-avatar">{message.role === "user" ? "You" : "✳"}</div>
              <div className="message-content"><Markdown content={message.content} /></div>
            </article>
          ))}
          {isLoading && currentMessages.at(-1)?.content === "" && (
            <div className="typing-indicator" aria-label="GPT is responding"><span /><span /><span /></div>
          )}
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={sendMessage}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Message GPT..."
              aria-label="Message GPT"
              rows={1}
              disabled={isLoading}
            />
            <button type="submit" className="send-button" disabled={isLoading || !input.trim()} aria-label="Send message">
              ↑
            </button>
          </form>
          <p className="disclaimer">GPT can make mistakes. Check important information.</p>
        </div>
      </section>
    </main>
  );
}
