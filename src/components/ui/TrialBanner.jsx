// src/components/ui/TrialBanner.jsx
// Sticky top-of-dashboard banner showing trial status / expiry warning.

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "../../context/SubscriptionContext";

// ── Icons ────────────────────────────────────────────────────────────────────
function IconClock({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function IconZap({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function IconX({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ── Progress arc for days remaining ──────────────────────────────────────────
function DayArc({ daysLeft, totalDays = 7, size = 36 }) {
  const r      = (size - 4) / 2;
  const circ   = 2 * Math.PI * r;
  const pct    = Math.max(0, Math.min(1, daysLeft / totalDays));
  const offset = circ * (1 - pct);
  const color  = daysLeft <= 2 ? "#f87171" : daysLeft <= 4 ? "#fb923c" : "#34d399";

  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={3} />
      <circle cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={3}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
      <text
        x={size / 2} y={size / 2}
        textAnchor="middle" dominantBaseline="central"
        fill="white" fontSize={11} fontWeight={700}
        style={{ transform: `rotate(90deg)`, transformOrigin: `${size / 2}px ${size / 2}px` }}
      >
        {daysLeft}
      </text>
    </svg>
  );
}

// ── Main Banner ───────────────────────────────────────────────────────────────
export default function TrialBanner() {
  const navigate = useNavigate();
  const { bannerInfo, daysLeft, subscription } = useSubscription();
  const [dismissed, setDismissed] = useState(false);

  if (!bannerInfo || dismissed) return null;

  const isExpired = bannerInfo.type === "expired";
  const isWarning = bannerInfo.type === "warning";

  // Colour palette per severity
  const styles = isExpired
    ? {
        bg:     "linear-gradient(135deg, #7f1d1d 0%, #991b1b 50%, #7f1d1d 100%)",
        border: "rgba(248,113,113,0.35)",
        badge:  { bg: "rgba(248,113,113,0.2)", color: "#fca5a5", text: "Trial Expired" },
      }
    : isWarning
    ? {
        bg:     "linear-gradient(135deg, #78350f 0%, #92400e 50%, #78350f 100%)",
        border: "rgba(251,146,60,0.35)",
        badge:  { bg: "rgba(251,146,60,0.2)", color: "#fdba74", text: "Trial Ending Soon" },
      }
    : {
        bg:     "linear-gradient(135deg, #1e3a5f 0%, #1e40af 50%, #1e3a5f 100%)",
        border: "rgba(96,165,250,0.3)",
        badge:  { bg: "rgba(96,165,250,0.15)", color: "#93c5fd", text: "Free Trial" },
      };

  return (
    <div
      style={{
        background:    styles.bg,
        borderBottom:  `1px solid ${styles.border}`,
        padding:       "10px 24px",
        display:       "flex",
        alignItems:    "center",
        gap:           14,
        color:         "white",
        fontSize:      13,
        position:      "relative",
        zIndex:        40,
        flexShrink:    0,
      }}
    >
      {/* Left: arc + badge */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        {daysLeft !== null && daysLeft > 0 && !isExpired ? (
          <DayArc daysLeft={Math.max(0, daysLeft)} />
        ) : (
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: "rgba(248,113,113,0.2)",
            border: "2px solid rgba(248,113,113,0.4)",
            display: "grid", placeItems: "center",
            color: "#fca5a5",
          }}>
            <IconClock size={16} />
          </div>
        )}
        <span style={{
          fontSize: 11, fontWeight: 700, letterSpacing: "0.05em",
          textTransform: "uppercase",
          background: styles.badge.bg,
          color:      styles.badge.color,
          padding:    "3px 8px",
          borderRadius: 6,
          border: `1px solid ${styles.badge.color}30`,
        }}>
          {styles.badge.text}
        </span>
      </div>

      {/* Message */}
      <div style={{ flex: 1, color: "rgba(255,255,255,0.92)", lineHeight: 1.4 }}>
        {bannerInfo.message}
        {!isExpired && subscription?.trial_messages_remaining != null && (
          <span style={{ marginLeft: 8, color: "rgba(255,255,255,0.55)", fontSize: 12 }}>
            · {subscription.trial_messages_remaining} messages remaining
          </span>
        )}
      </div>

      {/* CTA */}
      <button
        onClick={() => navigate("/profile?tab=subscription&view=plans")}
        style={{
          display:       "inline-flex",
          alignItems:    "center",
          gap:           6,
          padding:       "7px 14px",
          borderRadius:  8,
          border:        "none",
          background:    "white",
          color:         isExpired ? "#991b1b" : isWarning ? "#92400e" : "#1e40af",
          fontSize:      12,
          fontWeight:    700,
          cursor:        "pointer",
          flexShrink:    0,
          boxShadow:     "0 1px 4px rgba(0,0,0,0.25)",
          transition:    "opacity 0.15s",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
      >
        <IconZap size={12} />
        Upgrade Now
      </button>

      {/* Dismiss — only for non-expired */}
      {!isExpired && (
        <button
          onClick={() => setDismissed(true)}
          style={{
            background:  "none",
            border:      "none",
            cursor:      "pointer",
            color:       "rgba(255,255,255,0.5)",
            padding:     4,
            borderRadius: 4,
            display:     "grid",
            placeItems:  "center",
            flexShrink:  0,
          }}
          title="Dismiss"
        >
          <IconX size={14} />
        </button>
      )}
    </div>
  );
}
