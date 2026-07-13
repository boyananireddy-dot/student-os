import { useEffect, useRef, useState } from "react";

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const logRef = useRef(null);

  useEffect(() => {
    fetch("/api/ai/history")
      .then((r) => r.json())
      .then((rows) => setMessages(rows.map((r) => ({ role: r.role, content: r.content }))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, loading]);

  const send = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: nextMessages.slice(0, -1) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "The study assistant hit a snag.");
      } else {
        setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
      }
    } catch {
      setError("Could not reach the study assistant.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">Study Assistant<span className="stamp">ask anything, in the margins</span></h2>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="paper-card chat-shell">
        <div className="chat-log" ref={logRef}>
          {messages.length === 0 && !loading && (
            <div className="assistant-hint">
              Ask me to explain a concept, quiz you before an exam, or help plan your study week.
            </div>
          )}
          {messages.map((m, i) => (
            <div className={`msg ${m.role === "user" ? "msg-user" : "msg-assistant"}`} key={i}>
              {m.content}
            </div>
          ))}
          {loading && <div className="msg msg-assistant">thinking&hellip;</div>}
        </div>
        <form className="chat-input-row" onSubmit={send}>
          <div className="field" style={{ flex: 1 }}>
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(e);
                }
              }}
              placeholder="e.g. Explain the Krebs cycle in simple terms"
            />
          </div>
          <button className="btn btn-felt" type="submit" disabled={loading}>Send</button>
        </form>
      </div>
    </>
  );
}
