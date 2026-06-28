// src/context/SubscriptionContext.jsx
// Fetches the current user's subscription once on mount (and on demand).
// Exposes subscription data + helpers to all dashboard children.

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { fetchSubscription } from "../services/billingService";
import { useAuth } from "./AuthContext";

// ─── Context ──────────────────────────────────────────────────────────────────
const SubscriptionContext = createContext(null);

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns the number of whole days remaining until `isoDateStr`.
 * Returns a negative number if already past.
 */
export const TRIAL_TOTAL_DAYS = 7;

// Whole calendar days left in the trial, anchored to LOCAL MIDNIGHT so the
// number ticks over exactly once per calendar day — what people expect when
// comparing "yesterday" to "today". (The previous version measured against the
// raw trial_end timestamp with Math.ceil, so it rolled over at the user's
// signup time of day, which made two daytime glances look unchanged.)
//
// The trial_end day itself counts as a remaining day (+1) so we don't show
// "expired" while the backend still treats the trial as active through that
// day, and the result is clamped to the trial length so a brand-new trial
// never reads more than TRIAL_TOTAL_DAYS.
export function daysUntil(isoDateStr) {
  if (!isoDateStr) return null;
  const now = new Date();
  const end = new Date(isoDateStr);
  const dayMs = 1000 * 60 * 60 * 24;
  const endMidnight = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const remaining = Math.round((endMidnight - nowMidnight) / dayMs) + 1;
  return Math.max(0, Math.min(TRIAL_TOTAL_DAYS, remaining));
}

/**
 * Returns a human-readable label for the subscription status banner.
 * Returns null if no banner should be shown.
 */
export function getTrialBannerInfo(sub) {
  if (!sub) return null;

  const { is_trial, is_trial_expired, status, trial_end } = sub;

  if (is_trial_expired || status === "trial_expired") {
    return {
      type:    "expired",
      message: "Your free trial has expired. Upgrade to continue using Kylo.",
      urgent:  true,
    };
  }

  if (is_trial && trial_end) {
    const days = daysUntil(trial_end);
    if (days === null) return null;

    if (days <= 0) {
      return {
        type:    "expired",
        message: "Your free trial has expired. Upgrade to continue using Kylo.",
        urgent:  true,
      };
    }

    if (days <= 3) {
      return {
        type:    "warning",
        message: `Your free trial expires in ${days} day${days === 1 ? "" : "s"}. Upgrade now to keep access.`,
        urgent:  true,
        daysLeft: days,
      };
    }

    return {
      type:    "info",
      message: `You're on a free trial — ${days} day${days === 1 ? "" : "s"} remaining.`,
      urgent:  false,
      daysLeft: days,
    };
  }

  if (status === "halted") {
    return {
      type:    "expired",
      message: "Your subscription is on hold — last payment failed. Reactivate to restore access.",
      urgent:  true,
    };
  }

  if (status === "past_due") {
    return {
      type:    "warning",
      message: "Last payment didn't go through. Razorpay will retry automatically — no action needed yet.",
      urgent:  false,
    };
  }

  if (status === "cancelled") {
    return {
      type:    "warning",
      message: "Your subscription is cancelled — you have access until the end of the current period.",
      urgent:  false,
    };
  }

  if (status === "paused") {
    return {
      type:    "warning",
      message: "Your subscription is paused. Resume from the billing page to continue.",
      urgent:  false,
    };
  }

  return null;
}

// ─── Usage metric helpers ─────────────────────────────────────────────────────
// Backend ships:
//   subscription.limits = { max_chatbots, max_conversations_per_month,
//                           max_pages_scraped, max_documents }
//   subscription.usage  = { chatbots_used, conversations_used,
//                           documents_used, pages_used }
// We normalise into a uniform list so a single banner / inline component
// can render any of them. A metric goes:
//   pct < 0.8   → status="ok"
//   0.8 ≤ pct < 1 → status="warning"   (80% soft warning)
//   pct ≥ 1     → status="blocked"     (hard cap reached)
// max=-1 means unlimited; those metrics are always status="ok".

const METRIC_META = {
  chatbots:      { key: "chatbots",      label: "agents",        noun: "agent"        },
  conversations: { key: "conversations", label: "conversations", noun: "conversation" },
  documents:     { key: "documents",     label: "documents",     noun: "document"     },
  pages:         { key: "pages",         label: "website pages", noun: "page"         },
  characters:    { key: "characters",    label: "characters",    noun: "character"    },
};

export function buildUsageMetrics(sub) {
  if (!sub || !sub.limits || !sub.usage) return [];
  const L = sub.limits;
  const U = sub.usage;
  const raw = [
    { ...METRIC_META.chatbots,      used: U.chatbots_used      ?? 0, max: L.max_chatbots },
    { ...METRIC_META.conversations, used: U.conversations_used ?? 0, max: L.max_conversations_per_month },
    { ...METRIC_META.documents,     used: U.documents_used     ?? 0, max: L.max_documents },
    { ...METRIC_META.pages,         used: U.pages_used         ?? 0, max: L.max_pages_scraped },
    { ...METRIC_META.characters,    used: U.characters_used    ?? 0, max: L.max_kb_characters },
  ];
  return raw.map((m) => {
    const unlimited = m.max === -1 || m.max == null;
    const pct = unlimited || m.max === 0 ? 0 : Math.min(1, m.used / m.max);
    let status = "ok";
    if (!unlimited && m.max > 0) {
      if (m.used >= m.max) status = "blocked";
      else if (pct >= 0.8) status = "warning";
    }
    // max=0 with any attempted use is treated as blocked (e.g. trial docs).
    if (m.max === 0 && m.used > 0) status = "blocked";
    return { ...m, unlimited, pct, status };
  });
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export const SubscriptionProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();

  const [subscription, setSubscription] = useState(null);
  const [subLoading,   setSubLoading]   = useState(false);
  const [subError,     setSubError]     = useState(null);

  const refreshSubscription = useCallback(async () => {
    if (!isAuthenticated) return;
    setSubLoading(true);
    setSubError(null);
    try {
      const data = await fetchSubscription();
      setSubscription(data);
    } catch (err) {
      console.error("❌ Failed to fetch subscription:", err);
      setSubError(err);
    } finally {
      setSubLoading(false);
    }
  }, [isAuthenticated]);

  // Fetch once on mount (or when auth changes)
  useEffect(() => {
    if (isAuthenticated) {
      refreshSubscription();
    }
  }, [isAuthenticated, refreshSubscription]);

  // Re-fetch on tab focus so the sidebar/banner pick up webhook-driven state
  // changes (e.g. trial → active after a renewal lands) without a hard reload.
  useEffect(() => {
    if (!isAuthenticated) return;
    const onFocus = () => refreshSubscription();
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshSubscription();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isAuthenticated, refreshSubscription]);

  // Periodic refresh while the tab is open. Catches webhook-driven changes
  // that happen during a long-lived session (renewal, halt, downgrade
  // applied). 60s is long enough not to hammer the API but short enough
  // that paid-state lands within roughly one webhook cycle of arrival.
  useEffect(() => {
    if (!isAuthenticated) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refreshSubscription();
    }, 60_000);
    return () => clearInterval(id);
  }, [isAuthenticated, refreshSubscription]);

  const bannerInfo = getTrialBannerInfo(subscription);

  // ── Usage helpers (80% soft, 100% hard) ────────────────────────────────
  // Backend now ships `limits` + `usage` on the subscription payload (see
  // gates_service.get_subscription_status). We turn those into a stable
  // array of {key, label, used, max, pct, status} so UI components don't
  // have to know about the underlying shape. -1 means "unlimited" — we
  // surface those as pct=0 / status=ok so they never trigger warnings.
  const usageMetrics = buildUsageMetrics(subscription);
  const usageWarning = usageMetrics.find((m) => m.status === "warning");
  const usageBlocked = usageMetrics.find((m) => m.status === "blocked");

  // ── Conversation credits: reset date + "almost out" warning ──────────────
  // The backend ships `usage_reset_date` (next monthly reset, anchored to the
  // user's join date). We warn when they're within 20% of the conversation
  // limit (≥80% used) OR within 7 days of the reset.
  const usageResetDate = subscription?.usage_reset_date ?? null;
  const daysUntilReset = usageResetDate
    ? Math.max(0, Math.ceil((new Date(usageResetDate) - new Date()) / 86_400_000))
    : null;
  const convMetric = usageMetrics.find((m) => m.key === "conversations");
  const creditsLow =
    !!convMetric &&
    !convMetric.unlimited &&
    (convMetric.pct >= 0.8 || (daysUntilReset !== null && daysUntilReset <= 7));

  const value = {
    subscription,
    subLoading,
    subError,
    refreshSubscription,
    bannerInfo,
    // Convenience booleans
    isTrial:        subscription?.is_trial        ?? false,
    isTrialExpired: subscription?.is_trial_expired ?? false,
    hasPaidAccess:  subscription?.has_paid_access  ?? false,
    daysLeft:       subscription?.trial_end ? daysUntil(subscription.trial_end) : null,
    messagesLeft:   subscription?.trial_messages_remaining ?? null,
    planName:       subscription?.plan_name ?? null,
    // Usage
    usageMetrics,
    usageWarning,        // first metric ≥80% but not yet at cap (or null)
    usageBlocked,        // first metric at/over cap (or null)
    getUsage: (key) => usageMetrics.find((m) => m.key === key) || null,
    // Conversation credits
    usageResetDate,      // ISO date string of the next monthly reset (or null)
    daysUntilReset,      // whole days until that reset (or null)
    creditsLow,          // true when ≥80% used OR ≤7 days from reset
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error("useSubscription must be used within a <SubscriptionProvider>");
  }
  return context;
};
