// src/components/ui/AlertStrip.jsx
//
// Single top-of-dashboard strip that consolidates every active account alert
// (trial status, usage hard-cap, usage soft-warning) into ONE row and rotates
// through them as a carousel — replacing the old stack of TrialBanner +
// UsageLimitBanner which piled up multiple strips on top of each other.
//
// Behaviour:
//   • Collects all currently-active alerts from useSubscription().
//   • Shows one at a time; auto-advances every 6s (pauses on hover).
//   • Dots + arrows appear only when there's more than one alert.
//   • Dismiss removes the current alert (trial = session; soft-warning =
//     persisted in localStorage, same keys the old banner used). Hard-cap
//     is never dismissible.

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Zap, X } from "lucide-react";
import { useSubscription } from "../../context/SubscriptionContext";

const DISMISS_KEY_PREFIX = "kylo.usageBanner.dismissed.";

function isWarnDismissed(metric) {
  try {
    const raw = localStorage.getItem(DISMISS_KEY_PREFIX + metric.key);
    return raw ? Number(raw) >= Math.floor(metric.pct * 100) : false;
  } catch { return false; }
}
function markWarnDismissed(metric) {
  try { localStorage.setItem(DISMISS_KEY_PREFIX + metric.key, String(Math.floor(metric.pct * 100))); }
  catch { /* ignore */ }
}

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Compact number for banners: 92886 → "92.9K", 100000 → "100K", 2000000 → "2M".
// Keeps long character counts readable instead of "92886 of 100000".
const compact = (n) => {
  if (n === -1 || n == null) return "Unlimited";
  if (n < 1000) return String(n);
  if (n < 1_000_000) {
    const v = n / 1000;
    return `${v % 1 === 0 ? v : v.toFixed(1)}K`;
  }
  const v = n / 1_000_000;
  return `${v % 1 === 0 ? v : v.toFixed(1)}M`;
};

// Per-severity palette (matches the old banners).
const PALETTE = {
  info:    { bg: "linear-gradient(135deg, #1e3a5f 0%, #1e40af 50%, #1e3a5f 100%)", border: "rgba(96,165,250,0.3)",  accent: "#93c5fd", ctaFg: "#1e40af", badge: "Free Trial" },
  warning: { bg: "linear-gradient(135deg, #78350f 0%, #92400e 50%, #78350f 100%)", border: "rgba(251,146,60,0.35)", accent: "#fdba74", ctaFg: "#92400e", badge: "Trial ending soon" },
  error:   { bg: "linear-gradient(135deg, #7f1d1d 0%, #991b1b 50%, #7f1d1d 100%)", border: "rgba(248,113,113,0.35)", accent: "#fca5a5", ctaFg: "#991b1b", badge: "Trial expired" },
};

// Days-remaining progress ring (trial alert).
function DayArc({ daysLeft, totalDays = 7, size = 34 }) {
  const r = (size - 4) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, daysLeft / totalDays));
  const color = daysLeft <= 2 ? "#f87171" : daysLeft <= 4 ? "#fb923c" : "#34d399";
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={3} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={3}
        strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.6s ease" }} />
      <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
        fill="white" fontSize={11} fontWeight={700}
        style={{ transform: "rotate(90deg)", transformOrigin: `${size / 2}px ${size / 2}px` }}>
        {daysLeft}
      </text>
    </svg>
  );
}

export default function AlertStrip() {
  const navigate = useNavigate();
  const { bannerInfo, daysLeft, subscription, usageBlocked, usageWarning } = useSubscription();

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [trialDismissed, setTrialDismissed] = useState(false);
  const [, force] = useState(0); // re-render after soft-warning dismiss

  const goSubscription = () => navigate("/profile?tab=subscription&view=plans");

  // ── Build the active-alert list ───────────────────────────────────────────
  const alerts = [];

  if (bannerInfo && !trialDismissed) {
    const tone = bannerInfo.type === "expired" ? "error" : bannerInfo.type === "warning" ? "warning" : "info";
    const expired = tone === "error";
    alerts.push({
      id: "trial",
      tone,
      arc: !expired && daysLeft != null && daysLeft > 0 ? daysLeft : null,
      message: (
        <>
          {bannerInfo.message}
          {!expired && subscription?.trial_messages_remaining != null && (
            <span style={{ marginLeft: 8, color: "rgba(255,255,255,0.55)", fontSize: 12 }}>
              · {subscription.trial_messages_remaining} messages remaining
            </span>
          )}
        </>
      ),
      ctaLabel: "Upgrade Now",
      onCta: goSubscription,
      onDismiss: expired ? null : () => setTrialDismissed(true),
    });
  }

  if (usageBlocked) {
    alerts.push({
      id: "usage-blocked",
      tone: "error",
      title: `${cap(usageBlocked.label)} limit reached`,
      message: `You've used ${compact(usageBlocked.used)} of ${compact(usageBlocked.max)} ${usageBlocked.label} on your current plan.`,
      ctaLabel: "Upgrade plan",
      onCta: goSubscription,
      onDismiss: null,
    });
  }

  if (usageWarning && !isWarnDismissed(usageWarning)) {
    const pct = Math.round(usageWarning.pct * 100);
    alerts.push({
      id: `usage-warn-${usageWarning.key}`,
      tone: "warning",
      title: `You've used ${pct}% of your ${usageWarning.label}`,
      message: `${compact(usageWarning.used)} of ${compact(usageWarning.max)} used. Upgrade now to avoid running out.`,
      ctaLabel: "Upgrade plan",
      onCta: goSubscription,
      onDismiss: () => { markWarnDismissed(usageWarning); force((n) => n + 1); },
    });
  }

  const count = alerts.length;

  // Auto-advance the carousel.
  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const id = setInterval(() => setIndex((i) => i + 1), 6000);
    return () => clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  const safe = ((index % count) + count) % count;
  const a = alerts[safe];
  const p = PALETTE[a.tone];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        background: p.bg, borderBottom: `1px solid ${p.border}`,
        // Fixed height + vertical centering keeps every slide the same size,
        // whether the alert is one line (trial) or two (usage limit).
        minHeight: 60, boxSizing: "border-box",
        padding: "0 24px", display: "flex", alignItems: "center", gap: 14,
        color: "white", fontSize: 13, position: "relative", zIndex: 40, flexShrink: 0,
      }}
    >
      {/* Left: arc (trial) or severity icon */}
      {a.arc != null ? (
        <DayArc daysLeft={Math.max(0, a.arc)} />
      ) : (
        <div style={{
          width: 34, height: 34, borderRadius: "50%",
          background: `${p.accent}33`, border: `2px solid ${p.accent}66`,
          display: "grid", placeItems: "center", color: p.accent, flexShrink: 0,
        }}>
          <AlertTriangle size={16} />
        </div>
      )}

      {a.id === "trial" && (
        <span style={{
          fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase",
          background: `${p.accent}26`, color: p.accent, padding: "3px 8px",
          borderRadius: 6, border: `1px solid ${p.accent}30`, flexShrink: 0, whiteSpace: "nowrap",
        }}>
          {p.badge}
        </span>
      )}

      {/* Body */}
      <div style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}>
        {a.title && <div style={{ fontWeight: 700, marginBottom: 2 }}>{a.title}</div>}
        <div style={{ color: a.title ? "rgba(255,255,255,0.78)" : "rgba(255,255,255,0.92)", fontSize: a.title ? 12 : 13 }}>
          {a.message}
        </div>
      </div>

      {/* Carousel position dots — only when more than one alert */}
      {count > 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
          {alerts.map((al, i) => (
            <button key={al.id} aria-label={`Alert ${i + 1}`} onClick={() => setIndex(i)}
              style={{
                width: 6, height: 6, borderRadius: "50%", border: "none", padding: 0, cursor: "pointer",
                background: i === safe ? "#fff" : "rgba(255,255,255,0.35)", transition: "background 0.2s",
              }} />
          ))}
        </div>
      )}

      {/* CTA */}
      <button
        onClick={a.onCta}
        style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px",
          borderRadius: 8, border: "none", background: "white", color: p.ctaFg,
          fontSize: 12, fontWeight: 700, cursor: "pointer", flexShrink: 0,
          boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
        }}
      >
        <Zap size={12} /> {a.ctaLabel}
      </button>

      {/* Dismiss */}
      {a.onDismiss && (
        <button onClick={a.onDismiss} title="Dismiss"
          style={{ ...navBtn, color: "rgba(255,255,255,0.5)" }}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}

const navBtn = {
  background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.6)",
  padding: 4, borderRadius: 4, display: "grid", placeItems: "center", flexShrink: 0,
};
