"use client";

import { FormEvent, useMemo, useState, useRef, useEffect } from "react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
};

export default function ChatClient({
  conversationId: initialConversationId, // Rename prop so we can use local state
  initialMessages,
}: {
  conversationId: string;
  initialMessages: ChatMessage[];
}) {
  // 1. Add local state for the conversation ID
  const [activeConversationId, setActiveConversationId] = useState(initialConversationId);
  
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const contextPreview = useMemo(() => {
    const text = messages
      .slice(-6)
      .map((message) => `${message.role}: ${message.content}`)
      .join("\n\n");
    return text || "New context will appear here as you chat.";
  }, [messages]);

  // 2. The Reset Function
  const handleNewInterview = () => {
    if (window.confirm("Start a new mock interview? Current progress will be cleared from the screen.")) {
      setMessages([]); 
      setActiveConversationId(crypto.randomUUID()); // Generate a fresh ID for the backend
    }
  };

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || loading) return;

    const optimistic: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };

    setMessages((current) => [...current, optimistic]);
    setDraft("");
    setError("");
    setLoading(true);

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: activeConversationId, // 3. Use the active ID instead of the prop
        message: content,
        messages: [...messages, optimistic].slice(-12),
        
      }),
    });

    setLoading(false);

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "The assistant could not respond.");
      return;
    }

    const data = (await response.json()) as { reply: ChatMessage; userMessageId: string };
    setMessages((current) =>
      current
        .map((message) =>
          message.id === optimistic.id ? { ...message, id: data.userMessageId } : message,
        )
        .concat(data.reply),
    );
  }

  return (
    <section className="chat-shell">
      <aside className="sidebar">
        <div className="context-box">
          <h2>Working context</h2>
          <div className="context-preview muted">{contextPreview}</div>
        </div>
      </aside>
      
      <section className="chat-main">
        {/* 4. Add the Header and Button */}
        <header style={{ padding: "16px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
          <button 
            onClick={handleNewInterview} 
            type="button"
            style={{ padding: "8px 16px", background: "transparent", border: "1px solid var(--border)", borderRadius: "6px", color: "var(--text-main)", cursor: "pointer", fontSize: "14px", transition: "all 0.2s" }}
            onMouseOver={(e) => e.currentTarget.style.background = "var(--bg-secondary)"}
            onMouseOut={(e) => e.currentTarget.style.background = "transparent"}
          >
            + New Interview
          </button>
        </header>

        <div className="messages">
          {messages
            .filter((message) => message.role !== "system")
            .map((message) => (
              <article className={`message ${message.role}`} key={message.id}>
                {message.content}
              </article>
            ))}
          {loading && <article className="message assistant">Thinking...</article>}
          <div ref={messagesEndRef} />
        </div>

        <div className="composer-container">
          {error && <p className="error-banner">{error}</p>}
          <form className="composer" onSubmit={sendMessage}>
            <textarea
              className="textarea"
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Message context assistant..."
              required
            />
            <button className="btn-send" type="submit" disabled={loading || !draft.trim()}>
              Send
            </button>
          </form>
        </div>
      </section>
    </section>
  );
}