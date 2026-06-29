// src/components/common/FeatureGate.jsx
//
// Paywall for paid-only product surfaces (Analytics, Conversations).
//
// When the account's plan doesn't grant `feature`, the real children NEVER
// render — so no analytics/conversation API calls are made and no real data is
// fetched for a locked user. Instead we show a BLURRED, fully-dummy preview of
// the page (sample data only) with an upgrade card on top. This is UX only; the
// API also returns 402 with no data (backend require_feature), so the gate
// can't be bypassed via the Network tab either.

import React, { lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Sparkles, Check, ArrowRight, BarChart3, Inbox, UserPlus } from "lucide-react";
import { useSubscription } from "@/context/SubscriptionContext";

// The locked teaser renders the REAL feature page in `preview` mode — same
// layout, hardcoded sample data, ZERO API calls — behind a blur, so it looks
// exactly like the live page. Lazy-loaded so these heavy components (recharts,
// the inbox) stay out of the main bundle and only load when actually gated.
const AnalyticsDashboard = lazy(() => import("@/features/analytics/AnalyticsDashboard"));
const ConversationsInbox = lazy(() => import("@/features/conversations/ConversationsInbox"));
const LeadsDashboard     = lazy(() => import("@/features/leads/LeadsDashboard"));

// Feature → (real preview component, header icon).
const PREVIEWS = {
  analytics:     { Preview: AnalyticsDashboard, Icon: BarChart3 },
  conversations: { Preview: ConversationsInbox, Icon: Inbox },
  leads:         { Preview: LeadsDashboard,     Icon: UserPlus },
};

export default function FeatureGate({ feature, title, blurb, perks = [], children }) {
  const navigate = useNavigate();
  const { subscription, subLoading, planName } = useSubscription();

  // Until we know the plan, render nothing (avoids flashing the page then the
  // gate, or vice-versa).
  if (!subscription && subLoading) {
    return (
      <div style={{ height: "100%", display: "grid", placeItems: "center", color: "var(--ink-500)", fontSize: 13.5, background: "var(--bg)" }}>
        Loading…
      </div>
    );
  }

  const allowed = !!subscription?.features?.[feature];
  if (allowed) return children;

  const { Preview, Icon } = PREVIEWS[feature] || {};
  const FeatureIcon = Icon || Lock;

  return (
    <div style={{ position: "relative", height: "100%", overflow: "hidden", background: "var(--bg)" }}>
      {/* Blurred preview — the REAL page in `preview` mode: dummy data, no API. */}
      {Preview && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute", inset: 0, overflow: "hidden",
            filter: "blur(6px)",
            opacity: 0.7, pointerEvents: "none", userSelect: "none",
          }}
        >
          <Suspense fallback={null}>
            <Preview preview />
          </Suspense>
        </div>
      )}

      {/* Soft theme-aware scrim so the card stays legible — NOT a hard dark
          modal backdrop, so the page reads as a teaser rather than a trap. */}
      <div style={{ position: "absolute", inset: 0, background: "var(--bg)", opacity: 0.42, pointerEvents: "none" }} />

      {/* Upgrade card */}
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 24 }}>
        <div
          style={{
            width: "min(440px, 92vw)", background: "var(--surface)",
            border: "1px solid var(--hairline, #E2E8F0)", borderRadius: 20,
            boxShadow: "0 24px 64px rgba(2, 12, 27, 0.22)", padding: "32px 30px",
            textAlign: "center",
          }}
        >
          {planName && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-500)", background: "var(--accent-50, rgba(37,99,235,0.10))", padding: "5px 11px", borderRadius: 999, marginBottom: 18 }}>
              <Lock size={12} /> {planName} plan
            </span>
          )}

          <div style={{ width: 56, height: 56, margin: "0 auto 18px", borderRadius: 16, background: "var(--accent, #2563eb)", color: "#fff", display: "grid", placeItems: "center" }}>
            <FeatureIcon size={26} />
          </div>

          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--ink-900)", margin: "0 0 10px", letterSpacing: "-0.01em" }}>
            {title || "Upgrade to unlock this feature"}
          </h1>
          <p style={{ fontSize: 14, color: "var(--ink-500)", lineHeight: 1.6, margin: "0 auto 22px", maxWidth: 360 }}>
            {blurb || "This is a paid feature. Upgrade your plan to unlock it for your workspace."}
          </p>

          {perks.length > 0 && (
            <div style={{ textAlign: "left", display: "grid", gap: 10, marginBottom: 24, padding: "0 4px" }}>
              {perks.map((p) => (
                <div key={p} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, color: "var(--ink-700)" }}>
                  <span style={{ width: 20, height: 20, borderRadius: 999, background: "var(--accent-50, rgba(37,99,235,0.12))", color: "var(--accent)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                    <Check size={13} />
                  </span>
                  {p}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate("/profile?tab=subscription&view=plans")}
            style={{ width: "100%", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 14.5, fontWeight: 700, color: "#fff", background: "var(--accent, #2563eb)", border: "none", borderRadius: 12, padding: "13px 20px", cursor: "pointer", marginBottom: 10 }}
          >
            <Sparkles size={16} /> Upgrade your plan <ArrowRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => navigate("/chatbots")}
            style={{ width: "100%", fontSize: 14, fontWeight: 600, color: "var(--ink-700)", background: "transparent", border: "1px solid var(--hairline, #E2E8F0)", borderRadius: 12, padding: "11px 18px", cursor: "pointer" }}
          >
            Back to dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
