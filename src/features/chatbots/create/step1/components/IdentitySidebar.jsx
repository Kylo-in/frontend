// src/features/chatbots/create/step1/components/IdentitySidebar.jsx
// IdentitySidebar.jsx — Live Preview + Tip + Setup Completeness
import React from "react";
import { Bot, ArrowRight, Info } from "lucide-react";
import { SectionCard, primary } from "./shared";
import { PERSONALITIES } from "./PersonalityCard";

// ── Live preview widget ──────────────────────────────────────
const LivePreview = ({ greeting, avatarSrc, personality }) => {
  const p = PERSONALITIES.find(p => p.id === personality) || PERSONALITIES[0];
  const displayName  = "Your Assistant";
  const displayGreet = greeting?.trim() || "Hello! I'm your AI assistant. How can I help you today?";

  return (
    <SectionCard style={{
      border: `1px solid ${primary[100]}`,
      background: `linear-gradient(145deg, ${primary[600]} 0%, ${primary[800]} 100%)`,
      overflow: "hidden",
    }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
        <p style={{
          fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.55)",
          letterSpacing: "0.1em", textTransform: "uppercase", margin: 0,
        }}>
          Live Identity Preview
        </p>
      </div>

      <div style={{ padding: "16px" }}>
        {/* Bot header bar */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          backgroundColor: "rgba(255,255,255,0.1)",
          padding: "8px 12px", borderRadius: 10, marginBottom: 12, minWidth: 0,
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7, flexShrink: 0,
            backgroundColor: avatarSrc ? "transparent" : primary[400],
            display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
          }}>
            {avatarSrc
              ? <img src={avatarSrc} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <Bot size={14} color="#fff" strokeWidth={1.5} />}
          </div>
          <div style={{ minWidth: 0, flex: 1, overflow: "hidden" }}>
            <p style={{
              fontSize: 11, fontWeight: 700, color: "#fff", margin: 0,
              textTransform: "uppercase", letterSpacing: "0.06em",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {displayName}
            </p>
            <span style={{ fontSize: 9, fontWeight: 600, color: p.accent, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {p.label}
            </span>
          </div>
          <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#10B981", flexShrink: 0 }} />
        </div>

        {/* Message bubble */}
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <div style={{
            width: 24, height: 24, borderRadius: 6, flexShrink: 0,
            backgroundColor: avatarSrc ? "transparent" : primary[400],
            display: "flex", alignItems: "center", justifyContent: "center",
            overflow: "hidden", marginTop: 2,
          }}>
            {avatarSrc
              ? <img src={avatarSrc} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <Bot size={12} color="#fff" strokeWidth={1.5} />}
          </div>
          <div style={{
            flex: 1, minWidth: 0,
            backgroundColor: "rgba(255,255,255,0.15)",
            borderRadius: "4px 12px 12px 12px",
            padding: "10px 14px", backdropFilter: "blur(4px)",
          }}>
            <p style={{ fontSize: 12, color: "#fff", margin: 0, lineHeight: 1.6, fontWeight: 400, wordBreak: "break-word" }}>
              {displayGreet}
            </p>
          </div>
        </div>

        {/* Input mock */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          backgroundColor: "rgba(255,255,255,0.08)",
          borderRadius: 10, padding: "8px 12px", marginTop: 14, minWidth: 0,
        }}>
          <p style={{
            fontSize: 12, color: "rgba(255,255,255,0.35)", margin: 0, flex: 1,
            overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis",
          }}>
            Type a message…
          </p>
          <div style={{
            width: 24, height: 24, borderRadius: 7, flexShrink: 0,
            backgroundColor: primary[400],
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <ArrowRight size={11} color="#fff" strokeWidth={2.5} />
          </div>
        </div>
      </div>
    </SectionCard>
  );
};

// ── Tip card ─────────────────────────────────────────────────
const TipCard = ({ text }) => (
  <SectionCard style={{ padding: "14px 16px" }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
      <div style={{
        width: 30, height: 30, borderRadius: 8, flexShrink: 0,
        background: `linear-gradient(135deg, ${primary[100]}, ${primary[200]})`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Info size={14} color={primary[600]} />
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{
          fontSize: 10, fontWeight: 700, color: primary[600],
          margin: "0 0 3px", letterSpacing: "0.08em", textTransform: "uppercase",
        }}>
          Identity Tip
        </p>
        <p
          style={{ fontSize: 12, color: "#6B7280", margin: 0, lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: text }}
        />
      </div>
    </div>
  </SectionCard>
);

// ── Completeness checklist ───────────────────────────────────
const CompletenessPanel = ({ items }) => (
  <SectionCard style={{ padding: "16px 18px" }}>
    <p style={{
      fontSize: 10, fontWeight: 700, color: "#9CA3AF",
      letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 12px",
    }}>
      Setup Completeness
    </p>
    {items.map(item => (
      <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0" }}>
        <div style={{
          width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
          backgroundColor: item.done ? "#10B981" : "#F3F4F6",
          border: item.done ? "none" : "1.5px solid #D1D5DB",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "background-color 300ms ease",
        }}>
          {item.done && (
            <svg width="8" height="8" viewBox="0 0 8 8">
              <polyline points="1,4 3,6 7,2" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
        <span style={{
          fontSize: 12, fontWeight: 500,
          color: item.done ? "#374151" : "#9CA3AF",
          transition: "color 250ms ease",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>
          {item.label}
        </span>
      </div>
    ))}
  </SectionCard>
);

// ── IdentitySidebar (exported) ───────────────────────────────
export default function IdentitySidebar({ greeting, avatarSrc, personality, completeness }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, width: 272, minWidth: 0, overflow: "hidden" }}>
      <LivePreview greeting={greeting} avatarSrc={avatarSrc} personality={personality} />
      <TipCard
        text={`Names under <strong style="color:#374151">20 characters</strong> perform best in mobile chat headers. Avoid generic names like "Bot" — branded names increase trust by up to <strong style="color:#374151">35%</strong>.`}
      />
      <CompletenessPanel items={completeness} />
    </div>
  );
}