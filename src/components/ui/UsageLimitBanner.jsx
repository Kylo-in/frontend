// src/components/ui/UsageLimitBanner.jsx
//
// Global plan-limit banner. Mounts at the top of the dashboard (next to
// TrialBanner) and surfaces:
//   • the FIRST metric at ≥80% as a soft yellow warning, OR
//   • the FIRST metric at hard cap (100%) as a red block CTA.
//
// Hard-cap takes precedence over soft-warning. Both link to billing.
// Soft warning is dismissible (per-metric, persisted in localStorage so
// a refresh doesn't re-pop the banner); the hard-cap CTA is not.
//
// Component pulls data from `useSubscription()`'s `usageMetrics` so all
// limit logic stays in the context.

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Zap, X } from "lucide-react";
import { useSubscription } from "../../context/SubscriptionContext";

const DISMISS_KEY_PREFIX = "kylo.usageBanner.dismissed.";

function isDismissed(metric) {
  try {
    const raw = localStorage.getItem(DISMISS_KEY_PREFIX + metric.key);
    if (!raw) return false;
    // Store the threshold dismissed at so a NEW threshold cross (e.g. 80
    // → 100) shows the banner again.
    return Number(raw) >= Math.floor(metric.pct * 100);
  } catch {
    return false;
  }
}

function markDismissed(metric) {
  try {
    localStorage.setItem(
      DISMISS_KEY_PREFIX + metric.key,
      String(Math.floor(metric.pct * 100)),
    );
  } catch {
    /* ignore quota errors */
  }
}

export default function UsageLimitBanner() {
  const navigate = useNavigate();
  const { usageBlocked, usageWarning } = useSubscription();
  const [, setTick] = useState(0); // force re-render after dismiss

  // Hard cap always wins — non-dismissible.
  if (usageBlocked) {
    return (
      <Banner
        tone="error"
        Icon={AlertTriangle}
        title={`${cap(usageBlocked.label)} limit reached`}
        message={`You've used ${compact(usageBlocked.used)} of ${compact(usageBlocked.max)} ${usageBlocked.label} on your current plan.`}
        cta="Upgrade plan"
        onCta={() => navigate("/profile?tab=subscription&view=plans")}
      />
    );
  }

  // Soft warning — dismissible per (metric, threshold).
  if (usageWarning && !isDismissed(usageWarning)) {
    const pct = Math.round(usageWarning.pct * 100);
    return (
      <Banner
        tone="warning"
        Icon={AlertTriangle}
        title={`You've used ${pct}% of your ${usageWarning.label}`}
        message={`${compact(usageWarning.used)} of ${compact(usageWarning.max)} used. Upgrade now to avoid running out.`}
        cta="Upgrade plan"
        onCta={() => navigate("/profile?tab=subscription&view=plans")}
        onDismiss={() => {
          markDismissed(usageWarning);
          setTick((t) => t + 1);
        }}
      />
    );
  }

  return null;
}

function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

// Compact number: 92886 → "92.9K", 100000 → "100K", 2000000 → "2M".
function compact(n) {
  if (n === -1 || n == null) return "Unlimited";
  if (n < 1000) return String(n);
  if (n < 1_000_000) {
    const v = n / 1000;
    return `${v % 1 === 0 ? v : v.toFixed(1)}K`;
  }
  const v = n / 1_000_000;
  return `${v % 1 === 0 ? v : v.toFixed(1)}M`;
}

function Banner({ tone, Icon, title, message, cta, onCta, onDismiss }) {
  const palette = tone === "error"
    ? {
        bg:     "linear-gradient(135deg, #7f1d1d 0%, #991b1b 50%, #7f1d1d 100%)",
        border: "rgba(248,113,113,0.35)",
        accent: "#fca5a5",
        ctaBg:  "white",
        ctaFg:  "#991b1b",
      }
    : {
        bg:     "linear-gradient(135deg, #78350f 0%, #92400e 50%, #78350f 100%)",
        border: "rgba(251,146,60,0.35)",
        accent: "#fdba74",
        ctaBg:  "white",
        ctaFg:  "#92400e",
      };

  return (
    <div
      style={{
        background:    palette.bg,
        borderBottom:  `1px solid ${palette.border}`,
        padding:       "10px 24px",
        display:       "flex",
        alignItems:    "center",
        gap:           14,
        color:         "white",
        fontSize:      13,
        position:      "relative",
        zIndex:        39,
        flexShrink:    0,
      }}
    >
      <div
        style={{
          width: 36, height: 36, borderRadius: "50%",
          background: `${palette.accent}33`,
          border: `2px solid ${palette.accent}66`,
          display: "grid", placeItems: "center",
          color: palette.accent,
          flexShrink: 0,
        }}
      >
        <Icon size={16} />
      </div>

      <div style={{ flex: 1, lineHeight: 1.4 }}>
        <div style={{ fontWeight: 700, marginBottom: 2 }}>{title}</div>
        <div style={{ color: "rgba(255,255,255,0.78)", fontSize: 12 }}>
          {message}
        </div>
      </div>

      <button
        onClick={onCta}
        style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          padding: "7px 14px", borderRadius: 8, border: "none",
          background: palette.ctaBg, color: palette.ctaFg,
          fontSize: 12, fontWeight: 700, cursor: "pointer",
          flexShrink: 0,
          boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
        }}
      >
        <Zap size={12} /> {cta}
      </button>

      {onDismiss && (
        <button
          onClick={onDismiss}
          title="Dismiss"
          style={{
            background: "none", border: "none", cursor: "pointer",
            color: "rgba(255,255,255,0.5)", padding: 4, borderRadius: 4,
            display: "grid", placeItems: "center", flexShrink: 0,
          }}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
