// src/features/chatbots/create/overview/PreviewChat.jsx
//
// Inline chat preview for the Overview "Test your bot" card. Renders a real,
// docked conversation that fills the card — rather than embedding the floating
// website widget (which is built for a page corner and looks cropped inside a
// small panel). Talks to the same backend via sendChatMessage.

import React, { useEffect, useRef, useState } from "react";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { sendChatMessage } from "@/services/chatbotService";
import { tokens } from "@/tokens";
import MarkdownText from "@/components/ui/MarkdownText";

const PRIMARY = tokens.primary[600];

export default function PreviewChat({ chatbotId, botName = "AI agent", greeting }) {
  const [messages, setMessages] = useState(() => [
    { role: "assistant", content: greeting || `Hi! I'm ${botName}. Ask me anything to test how I respond.` },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [convId, setConvId] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending || !chatbotId) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setSending(true);
    try {
      const data = await sendChatMessage(chatbotId, text, convId);
      if (data?.conversation_id) setConvId(data.conversation_id);
      const reply = data?.assistant_message?.content || "Sorry, I couldn't generate a response.";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (e) {
      const detail = e?.response?.data?.detail || "Something went wrong. Try again.";
      setMessages((m) => [...m, { role: "assistant", content: detail, error: true }]);
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "#fff" }}>
      {/* Messages */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            {m.role === "assistant" && (
              <div style={{
                width: 26, height: 26, borderRadius: "50%", flexShrink: 0, marginRight: 8,
                background: tokens.primary[50], display: "grid", placeItems: "center",
              }}>
                <Sparkles size={14} color={PRIMARY} />
              </div>
            )}
            <div style={{
              maxWidth: "78%", padding: "9px 13px", borderRadius: 14, fontSize: 13.5, lineHeight: 1.5,
              whiteSpace: m.role === "user" ? "pre-wrap" : "normal", wordBreak: "break-word",
              ...(m.role === "user"
                ? { background: PRIMARY, color: "#fff", borderBottomRightRadius: 4 }
                : { background: m.error ? "#FEF2F2" : "#F1F5F9", color: m.error ? "#B91C1C" : "#0F172A", borderBottomLeftRadius: 4 }),
            }}>
              {m.role === "user" ? m.content : <MarkdownText>{m.content}</MarkdownText>}
            </div>
          </div>
        ))}
        {sending && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#94A3B8", fontSize: 12, paddingLeft: 34 }}>
            <Loader2 size={13} className="spin" /> Thinking…
          </div>
        )}
      </div>

      {/* Composer */}
      <div style={{ borderTop: "1px solid #F1F5F9", padding: 12, display: "flex", gap: 8, alignItems: "flex-end" }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder="Type your message…"
          style={{
            flex: 1, resize: "none", maxHeight: 96, padding: "9px 12px", borderRadius: 10,
            border: "1px solid #E2E8F0", fontSize: 13.5, outline: "none", fontFamily: "inherit",
            lineHeight: 1.5, color: "#0F172A", boxSizing: "border-box",
          }}
        />
        <button
          onClick={send}
          disabled={sending || !input.trim()}
          aria-label="Send"
          style={{
            width: 38, height: 38, flexShrink: 0, borderRadius: 10, border: "none",
            background: sending || !input.trim() ? "#E2E8F0" : PRIMARY,
            color: sending || !input.trim() ? "#94A3B8" : "#fff",
            cursor: sending || !input.trim() ? "not-allowed" : "pointer",
            display: "grid", placeItems: "center",
          }}
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
