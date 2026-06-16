// src/features/chatbots/create/step1/components/IdentityPreview.jsx
//
// Mock chat-bubble pane shown alongside the Identity form. Renders exactly
// what the visitor will see when the widget opens: avatar in the header,
// the display name, and the initial greeting in the first assistant
// bubble. Updates live as the user types — no save round-trip needed.

import React from "react";
import { presetDataUrl } from "./AvatarPicker";

export default function IdentityPreview({
  displayName,
  greeting,
  avatarPreset,
  avatarUrl,
}) {
  const src  = avatarUrl || presetDataUrl(avatarPreset);
  const name = (displayName || "").trim() || "Assistant";
  const msg  = (greeting || "").trim()
    || "Hello! I'm your AI assistant. How can I help you today?";

  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--hairline)",
        borderRadius: 14,
        overflow: "hidden",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Section label */}
      <div style={{
        padding: "12px 16px",
        borderBottom: "1px solid var(--hairline)",
        fontSize: 11,
        fontWeight: 700,
        color: "var(--ink-400)",
        textTransform: "uppercase",
        letterSpacing: "0.07em",
      }}>
        Live preview
      </div>

      {/* Mock widget frame */}
      <div style={{
        flex: 1,
        padding: 16,
        background: "var(--surface-sunk)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
      }}>
        <div
          style={{
            width: "100%",
            maxWidth: 320,
            background: "#fff",
            borderRadius: 14,
            border: "1px solid var(--hairline)",
            boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Widget header */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 14px",
            background: "linear-gradient(135deg,#0D7FFF 0%,#0A66CC 100%)",
            color: "#fff",
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8, overflow: "hidden",
              boxShadow: "0 0 0 2px rgba(255,255,255,0.35)",
              flexShrink: 0,
            }}>
              <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{
                fontSize: 13, fontWeight: 700,
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}>{name}</div>
              <div style={{ fontSize: 11, opacity: 0.85, display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 6, height: 6, borderRadius: 3, background: "#10B981", display: "inline-block" }} />
                Online
              </div>
            </div>
          </div>

          {/* Bubble */}
          <div style={{ padding: "14px 14px 18px", display: "flex", gap: 8, alignItems: "flex-start" }}>
            <div style={{
              width: 24, height: 24, borderRadius: 6, overflow: "hidden",
              flexShrink: 0, border: "1px solid var(--hairline)",
            }}>
              <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{
              background: "var(--surface-sunk)",
              borderRadius: "12px 12px 12px 4px",
              padding: "9px 12px",
              fontSize: 12.5,
              color: "var(--ink-800)",
              lineHeight: 1.5,
              maxWidth: "100%",
              wordBreak: "break-word",
              whiteSpace: "pre-wrap",
            }}>
              {msg}
            </div>
          </div>

          {/* Composer placeholder */}
          <div style={{
            borderTop: "1px solid var(--hairline)",
            padding: "10px 12px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "#fff",
          }}>
            <div style={{
              flex: 1,
              padding: "8px 10px",
              fontSize: 12,
              color: "var(--ink-400)",
              background: "var(--surface-sunk)",
              borderRadius: 8,
            }}>
              Type a message…
            </div>
            <div style={{
              width: 28, height: 28, borderRadius: 7,
              background: "var(--accent, #0D7FFF)",
              display: "grid", placeItems: "center",
              color: "#fff", fontSize: 14, fontWeight: 700,
            }}>›</div>
          </div>
        </div>
      </div>
    </div>
  );
}
