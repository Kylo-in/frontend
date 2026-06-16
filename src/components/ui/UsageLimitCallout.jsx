// src/components/ui/UsageLimitCallout.jsx
//
// Inline plan-limit callout — drop into any page that's "about" a
// specific metric (Conversations, Sources, Chatbots). Renders a small
// card with a progress bar, the used/cap numbers, and an Upgrade CTA.
// Tone follows the metric's status:
//   ok      → null (don't render)
//   warning → soft amber card with progress bar
//   blocked → red card with hard CTA + (optional) "delete to free room" copy
//
// Usage:
//   <UsageLimitCallout metric="documents"
//                      blockedCopy="Delete a document below to free room, or upgrade." />

import React from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Zap } from "lucide-react";
import { useSubscription } from "../../context/SubscriptionContext";

export default function UsageLimitCallout({
  metric,            // "chatbots" | "conversations" | "documents" | "pages"
  blockedCopy,       // optional — extra hint at hard cap (e.g. delete-to-free-room)
  warningCopy,       // optional — extra hint at soft warning
  className = "",
}) {
  const navigate = useNavigate();
  const { getUsage } = useSubscription();
  const m = getUsage(metric);
  if (!m || m.status === "ok") return null;

  const pct = Math.min(100, Math.round(m.pct * 100));
  const isBlocked = m.status === "blocked";

  const palette = isBlocked
    ? {
        bg:     "#fef2f2",
        border: "#fecaca",
        title:  "#991b1b",
        text:   "#7f1d1d",
        bar:    "#dc2626",
        ctaBg:  "#dc2626",
        ctaFg:  "white",
      }
    : {
        bg:     "#fffbeb",
        border: "#fde68a",
        title:  "#92400e",
        text:   "#78350f",
        bar:    "#f59e0b",
        ctaBg:  "#0D7FFF",
        ctaFg:  "white",
      };

  const headline = isBlocked
    ? `${cap(m.label)} limit reached`
    : `${pct}% of your ${m.label} used`;

  const sub = isBlocked
    ? blockedCopy || `You've used ${m.used} of ${m.max} ${m.label}. Upgrade to add more.`
    : warningCopy || `${m.used} of ${m.max} ${m.label} used so far this period.`;

  return (
    <div
      className={className}
      style={{
        background:   palette.bg,
        border:       `1px solid ${palette.border}`,
        borderRadius: 12,
        padding:      "14px 16px",
        display:      "flex",
        alignItems:   "center",
        gap:          14,
      }}
    >
      <div
        style={{
          width: 32, height: 32, borderRadius: 8,
          background: "white",
          border: `1px solid ${palette.border}`,
          display: "grid", placeItems: "center",
          color: palette.title,
          flexShrink: 0,
        }}
      >
        <AlertTriangle size={16} />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: palette.title }}>
          {headline}
        </div>
        <div style={{ fontSize: 12, color: palette.text, marginTop: 2, lineHeight: 1.45 }}>
          {sub}
        </div>
        {!isBlocked && (
          <div
            style={{
              marginTop: 8,
              height: 6, borderRadius: 999,
              background: "rgba(0,0,0,0.06)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${pct}%`, height: "100%",
                background: palette.bar,
                transition: "width 300ms ease",
              }}
            />
          </div>
        )}
      </div>

      <button
        onClick={() => navigate("/profile?tab=subscription&view=plans")}
        style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          padding: "8px 14px", borderRadius: 8, border: "none",
          background: palette.ctaBg, color: palette.ctaFg,
          fontSize: 12, fontWeight: 700, cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <Zap size={12} /> Upgrade
      </button>
    </div>
  );
}

function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
