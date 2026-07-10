// src/components/ui/WidgetFrame.jsx
//
// STATIC widget frame — the visual chrome of the embed widget
// (backend/apps/chatbots/templates/widget/chatbot_widget.html) as a dumb
// presentational component. No iframe, no backend, no chatbot instance:
// pages inject whatever conversation content they want.
//
// Two render modes exist in the app — keep them straight:
//   1. LIVE  — WidgetPreview.jsx: iframes the real widget with an ephemeral
//              preview token. Use when actual AI behavior matters.
//   2. STATIC — this component. Use when only the LOOK matters (catalog
//              preview, onboarding, illustrations).
//
// Composition:
//   <WidgetFrame botName="…">
//     <WidgetFrame.UserMessage>…</WidgetFrame.UserMessage>
//     <WidgetFrame.BotMessage>…</WidgetFrame.BotMessage>
//     …anything else (e.g. a card carousel)…
//   </WidgetFrame>

import React from "react";
import { Bot, Send } from "lucide-react";
import faviconUrl from "../../assets/favicon.png";

const ACCENT_GRADIENT =
  "linear-gradient(135deg, var(--accent) 0%, var(--accent-600, var(--accent)) 100%)";
const AVATAR_GRADIENT = "linear-gradient(135deg, #fbbf24 0%, #f97316 100%)";

function Avatar({ size }) {
  return (
    <span style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: AVATAR_GRADIENT,
      boxShadow: size >= 40 ? "0 4px 12px rgba(0,0,0,0.18)" : "0 2px 8px rgba(0,0,0,0.18)",
      border: size >= 40 ? "3px solid rgba(255,255,255,0.5)" : "none",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <Bot size={Math.round(size * 0.48)} color="#fefce8" />
    </span>
  );
}

// Kylo brand mark — the actual favicon, so it matches the browser-tab logo.
function KyloMark({ size = 14 }) {
  return (
    <img
      src={faviconUrl}
      alt="Kylo"
      // Desaturated so the mark reads as the same muted grey as the text.
      style={{ display: "block", height: size, width: "auto", flexShrink: 0, borderRadius: 3, filter: "grayscale(1) opacity(0.7)" }}
    />
  );
}

export default function WidgetFrame({
  botName = "Your agent",
  placeholder = "Type your message…",
  showBranding = true,
  width = "min(380px, 100%)",
  height, // e.g. "560px" — fixes the frame and makes the thread scroll, like the real widget
  children,
}) {
  return (
    <div style={{
      width, height, background: "var(--surface)", borderRadius: 16,
      overflow: "hidden", boxShadow: "0 12px 32px rgba(15,23,42,0.14)",
      display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", padding: "16px 20px",
        background: ACCENT_GRADIENT,
      }}>
        <span style={{ marginRight: 14, display: "flex" }}><Avatar size={48} /></span>
        <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em", color: "#fff" }}>
          {botName}
        </span>
      </div>

      {/* Messages — scrolls internally when the frame has a fixed height,
          exactly like .messages in the real widget */}
      <div style={{
        background: "var(--surface-sunk)", padding: "18px 16px",
        display: "flex", flexDirection: "column", gap: 14,
        flex: 1, minHeight: 0, overflowY: "auto",
      }}>
        {children}
      </div>

      {/* Composer (visual only) */}
      <div style={{ borderTop: "1px solid var(--hairline)", background: "var(--surface)", padding: "14px 16px" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 12,
          background: "var(--surface-sunk)", borderRadius: 24, padding: "8px 10px 8px 20px",
        }}>
          <span style={{ flex: 1, fontSize: 14.5, color: "var(--ink-400)" }}>
            {placeholder}
          </span>
          <span style={{
            width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
            background: ACCENT_GRADIENT,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Send size={16} color="#fff" />
          </span>
        </div>
      </div>

      {/* Branding footer */}
      {showBranding && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
          fontSize: 12, fontWeight: 500, color: "var(--ink-400)",
          padding: "10px 0 12px", borderTop: "1px solid var(--hairline)", background: "var(--surface)",
        }}>
          <KyloMark size={14} />
          <span>Powered by <a href="https://kylo.in" target="_blank" rel="noopener noreferrer" style={{ color: "var(--ink-400)", fontWeight: 600, textDecoration: "none" }}>Kylo</a></span>
        </div>
      )}
    </div>
  );
}

// Visitor bubble — gradient pill, bottom-right notch.
WidgetFrame.UserMessage = function UserMessage({ children }) {
  return (
    <div style={{ display: "flex", justifyContent: "flex-end" }}>
      <span style={{
        background: ACCENT_GRADIENT, color: "#f9fafb",
        borderRadius: 18, borderBottomRightRadius: 6,
        padding: "11px 15px", fontSize: 14.5, lineHeight: 1.5, maxWidth: "75%",
        boxShadow: "0 4px 14px rgba(15,23,42,0.12)",
      }}>
        {children}
      </span>
    </div>
  );
};

// Bot bubble — 32px avatar + surface bubble, bottom-left notch.
WidgetFrame.BotMessage = function BotMessage({ children }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
      <Avatar size={32} />
      <span style={{
        background: "var(--surface)", border: "1px solid var(--hairline)",
        boxShadow: "0 1px 2px rgba(15,23,42,0.05), 0 4px 12px rgba(15,23,42,0.05)",
        borderRadius: 18, borderBottomLeftRadius: 6,
        padding: "11px 15px", fontSize: 14.5, color: "var(--ink-900)",
        lineHeight: 1.5, maxWidth: "78%",
      }}>
        {children}
      </span>
    </div>
  );
};
