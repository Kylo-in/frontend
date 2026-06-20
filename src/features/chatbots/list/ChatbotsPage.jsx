// src/features/chatbots/list/ChatbotsPage.jsx
// Chatbots screen — hero + activity feed, stat strip, filter/search, bot grid.

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { fetchChatbots, createChatbot, deleteChatbot } from "@/services/chatbotService";
import { fetchAnalyticsSummary, fetchAnalyticsVolume, fetchTopQuestions } from "@/services/analyticsService";
import { fetchConversationCount, listConversationsForBot } from "@/services/conversationsService";
import { useAuth } from "@/context/AuthContext";
import { useSubscription } from "@/context/SubscriptionContext";
import { tokens } from "@/tokens";

import { Sparkline, BotAvatar, fmt, enrichBot } from "@/components/ui/KyloAtoms";
import {
  IconChat, IconTrend, IconTrendDown,
  IconSparkle, IconPlus, IconMore, IconChevRight,
} from "@/components/ui/KyloIcons";
import UpgradeModal from "./components/UpgradeModal";
import OnboardingView from "./components/OnboardingView";
import TemplatePickerModal from "./components/TemplatePickerModal";
import { Skeleton, SkeletonCard } from "@/components/common/Skeleton";

// ─────────────────────────────────────────────────────────
// Dashboard root
// ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate();
  const { user }  = useAuth();
  const { isTrialExpired, getUsage } = useSubscription();

  // Chatbots-cap awareness: server still authoritatively blocks (402) at
  // create time, but we mirror the same gate in the UI so the user sees
  // an inline reason instead of a generic error toast.
  const chatbotsMetric = getUsage("chatbots");
  const isChatbotCapReached = chatbotsMetric?.status === "blocked";

  // When the trial is over OR the plan's chatbot cap is hit, creation is
  // blocked server-side (402). Gate the entry points proactively so the
  // user hits the upgrade prompt up front instead of after picking a template.
  const startCreateFlow = () => {
    if (isTrialExpired || isChatbotCapReached) setShowUpgradeModal(true);
    else setShowTemplatePicker(true);
  };

  const [chatbots,         setChatbots]         = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [error,            setError]            = useState(null);
  const [isCreating,       setIsCreating]       = useState(false);
  const [showUpgradeModal,  setShowUpgradeModal]  = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  // Persist onboarding progress per-user across reloads. The backend has no
  // dedicated field for these granular step toggles (only `is_first_login`),
  // so we use localStorage scoped by user id.
  const onboardingStorageKey = user?.id ? `kylo.onboarding.steps.${user.id}` : null;
  const [completedSteps,    setCompletedSteps]    = useState(() => {
    if (typeof window === "undefined") return [];
    const uid = user?.id;
    if (!uid) return [];
    try {
      const raw = localStorage.getItem(`kylo.onboarding.steps.${uid}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  });
  const [deleteTarget, setDeleteTarget] = useState(null);   // chatbot row pending confirm
  const [isDeleting,   setIsDeleting]   = useState(false);

  // Fetch
  const loadChatbots = React.useCallback(() => {
    setLoading(true);
    return fetchChatbots()
      .then((data) => { setChatbots(data); setError(null); })
      .catch((err) => {
        console.error("Failed to fetch chatbots:", err);
        setError("Failed to load chatbots. Please try again.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadChatbots(); }, [loadChatbots]);

  // Re-hydrate completedSteps once user becomes available (auth bootstraps async).
  useEffect(() => {
    if (!user?.id) return;
    try {
      const raw = localStorage.getItem(`kylo.onboarding.steps.${user.id}`);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setCompletedSteps(parsed);
    } catch { /* ignore */ }
  }, [user?.id]);

  // Persist any change to completedSteps.
  useEffect(() => {
    if (!onboardingStorageKey) return;
    try { localStorage.setItem(onboardingStorageKey, JSON.stringify(completedSteps)); } catch { /* ignore */ }
  }, [completedSteps, onboardingStorageKey]);

  // Create — accepts an optional override payload (e.g. from a template).
  // Falls back to a blank-bot default when called with no args.
  const handleCreate = async (overrideArg = null) => {
    // Defensive: some callers pass `onClick={handleCreate}`, which would
    // forward a SyntheticEvent. Treat any event-like value as "no override".
    const override = overrideArg && (overrideArg.nativeEvent || overrideArg.preventDefault)
      ? null
      : overrideArg;

    setIsCreating(true);
    try {
      // Auto-suffix to dodge collisions with existing (alive) bots.
      const taken = new Set(chatbots.map(b => b.name));
      const uniqueName = (base) => {
        if (!taken.has(base)) return base;
        let i = 2;
        while (taken.has(`${base} ${i}`)) i += 1;
        return `${base} ${i}`;
      };

      const defaults = {
        name:        uniqueName(`Chatbot ${chatbots.length + 1}`),
        description: "New chatbot",
        temperature: 0.7,
        model:       "gpt-5-nano",
      };
      const payload = { ...defaults, ...(override || {}) };
      if (override?.name) payload.name = uniqueName(override.name);

      const bot = await createChatbot(payload);
      // Identity tab was retired — drop the user straight into Appearance,
      // where bot name + welcome message + brand visuals all live. Old
      // /identity bookmarks redirect here too.
      navigate(`/chatbots/${bot.id}/customize`);
    } catch (err) {
      const data = err.response?.data;
      const msg = data?.detail
        || data?.message
        || data?.name?.[0]
        || (typeof data === "string" ? data : "")
        || "Failed to create chatbot";
      // Backend now returns 402 for both "trial expired" and "chatbot limit
      // reached" (was previously a mix of 400/403). The shared apiClient
      // interceptor also emits a kylo:limit-reached event but we open the
      // modal directly here so the user doesn't lose the in-flight intent.
      if (err.response?.status === 402 || err.response?.status === 403) {
        setShowUpgradeModal(true);
      } else {
        setError(msg);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const toggleStep = (id) =>
    setCompletedSteps((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );

  // Soft-delete: backend marks the bot as deleted (is_deleted=True),
  // disables embed/chat, and excludes it from list/detail responses.
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteChatbot(deleteTarget.id);
      setChatbots(prev => prev.filter(b => b.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.message || "Failed to delete chatbot";
      setError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <ChatbotsPageSkeleton />;

  const bots = chatbots.map(enrichBot);
  const isEmpty = chatbots.length === 0;

  return (
    <>
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {/* The chatbots-limit callout is intentionally not shown here — the
          consolidated AlertStrip carousel already surfaces the cap. */}
      {isEmpty ? (
        <OnboardingView
          isCreating={isCreating}
          completedSteps={completedSteps}
          toggleStep={toggleStep}
          tokens={tokens}
          userName={user?.first_name}
          locked={isTrialExpired}
          onCreateChatbot={startCreateFlow}
          onPickTemplate={startCreateFlow}
        />
      ) : (
        <ChatbotsScreen
          bots={bots}
          userName={user?.first_name || "there"}
          isCreating={isCreating}
          onCreate={startCreateFlow}
          onOpenBot={(id) => navigate(`/chatbots/${id}`)}
          onOpenUpgrade={() => setShowUpgradeModal(true)}
          onDeleteBot={(bot) => setDeleteTarget(bot)}
          onRefresh={loadChatbots}
        />
      )}
      {showTemplatePicker && (
        <TemplatePickerModal
          onClose={() => setShowTemplatePicker(false)}
          onCreate={(payload) => handleCreate(payload)}
          onStartBlank={() => handleCreate()}
        />
      )}
      {showUpgradeModal && (
        <UpgradeModal onClose={() => setShowUpgradeModal(false)} />
      )}
      {deleteTarget && (
        <DeleteChatbotModal
          bot={deleteTarget}
          busy={isDeleting}
          onCancel={() => !isDeleting && setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}

// ─────────────────────────────────────────────────────────
// Delete confirmation modal
// ─────────────────────────────────────────────────────────
function DeleteChatbotModal({ bot, busy, onCancel, onConfirm }) {
  const [typed, setTyped] = React.useState("");
  const matches = typed.trim() === (bot.name || "").trim();

  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div style={{ background: "var(--surface)", borderRadius: 16, width: "100%", maxWidth: 460, boxShadow: "var(--shadow-lg)" }}>
        <div style={{ padding: "20px 24px 12px", borderBottom: "1px solid var(--hairline)" }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--red)" }}>Delete chatbot</h3>
          <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--ink-500)" }}>
            This hides <strong>{bot.name}</strong> from your dashboard and disables its embed token and chat endpoint immediately. Conversations and analytics are kept for your records.
          </p>
        </div>

        <div style={{ padding: "16px 24px 4px" }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-700)" }}>
            Type <span style={{ fontFamily: "monospace", background: "var(--surface-sunk)", padding: "1px 6px", borderRadius: 4 }}>{bot.name}</span> to confirm
          </label>
          <input
            value={typed}
            onChange={e => setTyped(e.target.value)}
            autoFocus
            disabled={busy}
            placeholder={bot.name}
            style={{
              width: "100%", marginTop: 8,
              padding: "9px 12px", borderRadius: 8,
              border: "1px solid var(--hairline-2)", fontSize: 13,
              background: "var(--surface)", outline: "none", color: "var(--ink-800)",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div style={{ padding: "16px 24px 20px", display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button
            onClick={onCancel}
            disabled={busy}
            style={{ padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, background: "var(--surface)", border: "1px solid var(--hairline-2)", color: "var(--ink-700)", cursor: busy ? "not-allowed" : "pointer" }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!matches || busy}
            style={{
              padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 700,
              background: matches && !busy ? "var(--red)" : "var(--surface-sunk)",
              color: matches && !busy ? "#fff" : "var(--ink-400)",
              border: "none", cursor: matches && !busy ? "pointer" : "not-allowed",
            }}
          >
            {busy ? "Deleting…" : "Delete chatbot"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// ChatbotsScreen
// ─────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────
// Small inline glyphs not in KyloIcons
// ─────────────────────────────────────────────────────────
function GlobeIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18" />
    </svg>
  );
}
function WhatsAppIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.97L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.27.86 5.83 2.41a8.18 8.18 0 0 1 2.42 5.83c0 4.54-3.7 8.24-8.25 8.24a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24Zm-2.6 4.42c-.18 0-.46.07-.7.33-.24.26-.92.9-.92 2.2 0 1.3.95 2.55 1.08 2.73.13.18 1.85 2.97 4.6 4.05 2.28.9 2.74.72 3.24.67.5-.04 1.6-.65 1.83-1.28.22-.63.22-1.17.16-1.28-.07-.11-.24-.18-.5-.31-.27-.13-1.6-.79-1.84-.88-.25-.09-.43-.13-.61.14-.18.26-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.13-1.13-.42-2.15-1.33-.8-.71-1.33-1.58-1.49-1.85-.16-.27-.02-.41.12-.54.12-.12.27-.31.4-.47.13-.16.18-.27.27-.45.09-.18.04-.34-.02-.47-.07-.13-.6-1.45-.82-1.98-.22-.52-.44-.45-.6-.46l-.51-.01Z" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────
// Small helpers
// ─────────────────────────────────────────────────────────
const _sum = (arr, k) => arr.reduce((a, r) => a + (Number(r[k]) || 0), 0);
const _avg = (arr, k) => {
  const v = arr.map((r) => r[k]).filter((x) => x != null && !Number.isNaN(Number(x))).map(Number);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

function timeAgo(value) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const s = Math.max(1, Math.round((Date.now() - then) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} d ago`;
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");

function greetingPrefix() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function convText(c) {
  return (
    c?.last_message?.content ||
    c?.last_message_preview ||
    c?.preview ||
    c?.snippet ||
    c?.summary ||
    c?.title ||
    c?.subject ||
    "New conversation"
  );
}

// ─────────────────────────────────────────────────────────
// ChatbotsScreen — redesigned "has bots" dashboard home
// ─────────────────────────────────────────────────────────
function ChatbotsScreen({ bots, userName, isCreating, onCreate, onOpenBot, onDeleteBot, onOpenUpgrade }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Team members without the 'create' permission don't see create actions.
  const canCreate = user?.team?.can_create !== false;
  const { getUsage, planName, subscription } = useSubscription();
  // Paid-feature gates. Free users must pull NO analytics/conversation data —
  // not even for the dashboard widgets — so every such fetch below is gated.
  const hasAnalytics     = !!subscription?.features?.analytics;
  const hasConversations = !!subscription?.features?.conversations;

  const [summary, setSummary] = useState(null);
  const [series, setSeries]   = useState([]);   // daily stats (14d)
  const [convCount, setConvCount] = useState(null);
  const [recent, setRecent]   = useState([]);
  const [topQuestions, setTopQuestions] = useState(null); // null = loading

  // Stats: 30-day summary (cumulative "support saved") + 14-day daily series
  // (for the 7-vs-7 KPI deltas) + open/unread counts + most-asked questions.
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      hasAnalytics ? fetchAnalyticsSummary({ days: 30 }).catch(() => null) : Promise.resolve(null),
      hasAnalytics ? fetchAnalyticsVolume({ days: 14 }).catch(() => []) : Promise.resolve([]),
      hasConversations ? fetchConversationCount().catch(() => null) : Promise.resolve(null),
      hasAnalytics ? fetchTopQuestions({ days: 30, limit: 5 }).catch(() => []) : Promise.resolve([]),
    ]).then(([s, v, c, q]) => {
      if (cancelled) return;
      setSummary(s);
      setSeries(Array.isArray(v) ? v : v?.results || []);
      setConvCount(c);
      setTopQuestions(Array.isArray(q) ? q : q?.results || []);
    });
    return () => { cancelled = true; };
    // Re-run when entitlements resolve so paid users still load once features arrive.
  }, [hasAnalytics, hasConversations]);

  // Recent conversations across bots — powers Needs attention + Recent activity.
  // Conversations is a paid feature, so free users fetch none of this.
  useEffect(() => {
    let cancelled = false;
    if (!hasConversations || !bots.length) { setRecent([]); return; }
    Promise.all(
      bots.slice(0, 8).map((b) =>
        listConversationsForBot(b.id)
          .then((r) => (Array.isArray(r) ? r : r.results || []).map((c) => ({ ...c, _bot: b })))
          .catch(() => [])
      )
    ).then((lists) => {
      if (cancelled) return;
      const rows = lists.flat().sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0));
      setRecent(rows);
    });
    return () => { cancelled = true; };
  }, [bots, hasConversations]);

  // ── KPI maths (last 7 days vs the 7 before) ────────────────────────
  const last7 = series.slice(-7);
  const prev7 = series.slice(-14, -7);
  const hasNow  = last7.length > 0;
  const hasPrev = prev7.length > 0;

  const conv7 = _sum(last7, "total_conversations");
  const convP = _sum(prev7, "total_conversations");
  const res7  = _sum(last7, "resolved");
  const resP  = _sum(prev7, "resolved");
  const rate7 = conv7 ? (res7 / conv7) * 100 : null;
  const rateP = convP ? (resP / convP) * 100 : null;
  const rt7   = _avg(last7, "avg_response_time_s");
  const rtP   = _avg(prev7, "avg_response_time_s");
  const ho7   = _sum(last7, "escalated");
  const hoP   = _sum(prev7, "escalated");

  // Display values (fall back to the 30-day summary when the series is sparse)
  const convVal = hasNow ? conv7 : (summary?.total_conversations ?? 0);
  const rateVal = (hasNow && conv7) ? rate7 : (summary?.resolution_rate ?? null);
  const rtVal   = (hasNow && rt7 != null) ? rt7 : (summary?.avg_response_time_s ?? null);
  const hoVal   = hasNow ? ho7 : (summary?.escalated ?? 0);

  const dConv = hasPrev ? { dir: conv7 >= convP ? "up" : "down", tone: conv7 >= convP ? "good" : "bad", text: `${conv7 - convP >= 0 ? "+" : "−"}${fmt(Math.abs(conv7 - convP))}` } : null;
  const dRate = (hasPrev && rateP != null && rate7 != null) ? (() => { const d = rate7 - rateP; return { dir: d >= 0 ? "up" : "down", tone: d >= 0 ? "good" : "bad", text: `${d >= 0 ? "+" : "−"}${Math.abs(Math.round(d))}pp` }; })() : null;
  const dRt   = (hasPrev && rtP != null && rt7 != null) ? (() => { const d = rt7 - rtP; return { dir: d <= 0 ? "down" : "up", tone: d <= 0 ? "good" : "bad", text: `${Math.abs(d).toFixed(1)}s` }; })() : null;
  const dHo   = hasPrev ? (() => { const d = ho7 - hoP; return { dir: d > 0 ? "up" : "down", tone: d <= 0 ? "good" : "bad", text: `${d >= 0 ? "+" : "−"}${Math.abs(d)}` }; })() : null;

  // ── Support saved (derived from auto-resolved chats) ───────────────
  const autoResolved = summary?.resolved ?? _sum(series, "resolved");
  const savedHours = Math.round((autoResolved * 4) / 60);   // ~4 min handle time
  const savedMoney = autoResolved * 35;                      // ~₹35 / chat

  // ── Sorted bots (most recent first) ────────────────────────────────
  const sortedBots = [...bots].sort((a, b) => {
    const at = a.updated_at || a.created_at || 0;
    const bt = b.updated_at || b.created_at || 0;
    return new Date(bt) - new Date(at);
  });

  const displayName = (userName && userName !== "there") ? userName : (user?.full_name?.split(" ")[0] || "");

  const convUsage = getUsage("conversations");
  const botUsage  = getUsage("chatbots");

  return (
    <div className="page">
      <div className="page-inner">
        {/* Greeting */}
        <div className="dash-greet">
          <div>
            <div className="date">
              {new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" })}
            </div>
            <h1>{greetingPrefix()}{displayName ? `, ${displayName}` : ""}</h1>
          </div>
          <div className="dash-greet-actions">
            <a className="btn btn-secondary" href="https://docs.kylo.ai" target="_blank" rel="noreferrer">
              Docs
            </a>
            {canCreate && (
              <button className="btn btn-primary" onClick={() => onCreate()} disabled={isCreating}>
                <IconPlus size={15} /> New chatbot
              </button>
            )}
          </div>
        </div>

        {/* KPI cards */}
        <div className="kpi-row">
          <KpiCard label="Conversations" value={fmt(convVal)} sub="last 7 days" delta={dConv} />
          <KpiCard label="Resolution rate" value={rateVal != null ? `${Math.round(rateVal)}` : "—"} unit={rateVal != null ? "%" : ""} sub="auto-resolved" delta={dRate} />
          <KpiCard label="Avg first response" value={rtVal != null ? rtVal.toFixed(1) : "—"} unit={rtVal != null ? "s" : ""} sub="AI reply time" delta={dRt} />
          <KpiCard label="Human handoffs" value={fmt(hoVal)} sub="last 7 days" delta={dHo} />
        </div>

        {/* Support saved banner */}
        <div className="saved-banner">
          <div className="saved-left">
            <span className="saved-ico"><IconTrend size={20} /></span>
            <div>
              <div className="saved-cap">Estimated support saved this month</div>
              <div className="saved-amt">
                {inr(savedMoney)}
                <span className="meta">· {fmt(autoResolved)} chats auto-resolved · ~{savedHours} hrs</span>
              </div>
            </div>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate("/analytics")}>
            View analytics <IconChevRight size={14} />
          </button>
        </div>

        {/* Two-column body */}
        <div className="dash-cols">
          <div className="dash-main">
            <div className="dash-sec-head">
              <h2>Your chatbots</h2>
              <button className="dash-link" onClick={() => navigate("/analytics")}>
                Manage all <IconChevRight size={14} />
              </button>
            </div>
            <div className="dash-bot-grid">
              {sortedBots.map((bot) => (
                <DashBotCard key={bot.id} bot={bot} onOpen={() => onOpenBot(bot.id)} onDelete={() => onDeleteBot(bot)} />
              ))}
              <NewDashBotCard isCreating={isCreating} onCreate={onCreate} />
            </div>

            <KnowledgeGaps questions={topQuestions} bots={sortedBots} onAdd={(id) => navigate(`/chatbots/${id}/sources`)} />
          </div>

          <aside className="dash-rail">
            <NeedsAttention recent={recent} awaiting={convCount?.unread} onOpen={(c) => onOpenBot(c._bot.id)} onViewAll={() => navigate("/conversations")} />
            <GrowthWidget planName={planName} subscription={subscription} convUsage={convUsage} botUsage={botUsage} onUpgrade={onOpenUpgrade} onManage={() => navigate("/settings")} />
            <RecentActivity recent={recent} />
          </aside>
        </div>
      </div>
    </div>
  );
}

// ── KPI card ─────────────────────────────────────────────
function KpiCard({ label, value, unit, sub, delta }) {
  return (
    <div className="kpi">
      <div className="kpi-head">
        <span className="kpi-label">{label}</span>
        {delta && (
          <span className={`kpi-delta ${delta.tone}`}>
            {delta.dir === "up" ? <IconTrend size={12} /> : <IconTrendDown size={12} />}
            {delta.text}
          </span>
        )}
      </div>
      <div className="kpi-value">
        {value}{unit ? <span className="unit">{unit}</span> : null}
      </div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

// ── Bot card ─────────────────────────────────────────────
const STATUS_DOT = { live: "var(--green)", paused: "#F59E0B", training: "var(--accent)", draft: "var(--ink-400)" };
const STATUS_LABEL = { live: "Live", paused: "Paused", training: "Training", draft: "Draft" };

function DashBotCard({ bot, onOpen, onDelete }) {
  const [menu, setMenu] = useState(false);
  const ref = React.useRef(null);
  useEffect(() => {
    if (!menu) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setMenu(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [menu]);

  const type = bot.type || "";
  const channels = (bot.channels && bot.channels.length) ? bot.channels : ["website"];
  const spark = bot.spark || [];
  const dot = STATUS_DOT[bot.status] || STATUS_DOT.draft;

  return (
    <div className="dcard" onClick={onOpen}>
      <div className="dcard-top">
        <BotAvatar bot={bot} size={40} />
        <div className="dcard-id">
          <div className="dcard-title">{bot.name}</div>
          <div className="dcard-meta">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: dot, display: "inline-block" }} />
              {STATUS_LABEL[bot.status] || "Draft"}
            </span>
            {type && <><span>·</span><span style={{ textTransform: "capitalize" }}>{type}</span></>}
          </div>
        </div>
        <div ref={ref} style={{ position: "relative" }}>
          <button className="dcard-more" onClick={(e) => { e.stopPropagation(); setMenu((m) => !m); }} aria-label="Options">
            <IconMore size={16} />
          </button>
          {menu && (
            <div style={{ position: "absolute", top: "100%", right: 0, marginTop: 4, background: "var(--surface)", border: "1px solid var(--hairline)", borderRadius: 10, boxShadow: "var(--shadow-md)", padding: 4, zIndex: 20, minWidth: 130 }}>
              <button onClick={(e) => { e.stopPropagation(); setMenu(false); onOpen(); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", fontSize: 13, color: "var(--ink-900)", background: "none", border: "none", borderRadius: 7, cursor: "pointer" }}>Open</button>
              <button onClick={(e) => { e.stopPropagation(); setMenu(false); onDelete(); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", fontSize: 13, color: "var(--red)", background: "none", border: "none", borderRadius: 7, cursor: "pointer" }}>Delete</button>
            </div>
          )}
        </div>
      </div>

      <p className="dcard-desc">{bot.descr}</p>

      <div className="dcard-chips">
        {channels.slice(0, 3).map((ch, i) => (
          <span className="chan-ico" key={i} title={ch}>
            {String(ch).toLowerCase().includes("whats") ? <WhatsAppIcon size={14} /> : <GlobeIcon size={14} />}
          </span>
        ))}
        {bot.model && <span className="model-badge">{bot.model}</span>}
      </div>

      <div className="dcard-foot">
        <div className="dcard-convos">
          {fmt(bot.msgsMo || 0)}
          <span className="lbl">conversations</span>
        </div>
        <Sparkline data={spark} width={92} height={34} color={dot} />
      </div>
    </div>
  );
}

function NewDashBotCard({ isCreating, onCreate }) {
  return (
    <div className="dcard dcard-new" onClick={() => onCreate()}>
      <span className="plus">
        {isCreating
          ? <span style={{ width: 18, height: 18, borderRadius: "50%", border: "2.5px solid var(--accent)", borderTopColor: "transparent", animation: "spin 0.7s linear infinite", display: "inline-block" }} />
          : <IconPlus size={20} />}
      </span>
      <div className="t">{isCreating ? "Creating…" : "New chatbot"}</div>
      <div className="s">Point it at a website or upload docs</div>
    </div>
  );
}

// ── Needs attention ──────────────────────────────────────
function NeedsAttention({ recent, awaiting, onOpen, onViewAll }) {
  const items = recent.slice(0, 3);
  const count = awaiting != null ? awaiting : items.length;
  return (
    <div className="panel">
      <div className="panel-head">
        <span className="t">Needs attention {count > 0 && <span className="count">{count}</span>}</span>
        <button className="dash-link" onClick={onViewAll}>View all</button>
      </div>
      {items.length === 0 ? (
        <div style={{ fontSize: 13, color: "var(--ink-500)", padding: "10px 6px" }}>You're all caught up — nothing waiting.</div>
      ) : (
        items.map((c, i) => (
          <div className="attn-item" key={c.id || i} onClick={() => onOpen(c)}>
            <span className="attn-dot" />
            <div className="attn-body">
              <div className="attn-q">{convText(c)}</div>
              <div className="attn-meta">{c._bot?.name}{c._bot?.name ? " · " : ""}{timeAgo(c.updated_at || c.created_at)}</div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ── Top questions (live, from /analytics/top-questions/) ────────
// The backend can't yet flag a question as "unanswered", so we surface the
// most-asked end-user questions over the last 30 days — a real, actionable
// signal for what knowledge to add. "+ Add" jumps to that bot's sources.
function KnowledgeGaps({ questions, bots, onAdd }) {
  if (!bots.length) return null;

  const primaryBot = bots[0];
  const rows = (questions || []).filter((q) => q && q.question);

  return (
    <div className="panel">
      <div className="panel-head">
        <span className="t"><IconSparkle size={15} /> Top questions</span>
        <span style={{ fontSize: 11.5, color: "var(--ink-500)" }}>Most asked · last 30 days</span>
      </div>

      {questions === null ? (
        <div className="gaps-row first" style={{ color: "var(--ink-500)", fontSize: 12.5 }}>Loading…</div>
      ) : rows.length === 0 ? (
        <div className="gaps-row first" style={{ color: "var(--ink-500)", fontSize: 12.5 }}>
          No questions yet — they’ll appear here as visitors chat with your bot.
        </div>
      ) : (
        rows.map((g, i) => (
          <div className={`gaps-row${i === 0 ? " first" : ""}`} key={i}>
            <div>
              <div className="gaps-q" title={g.question}>{g.question}</div>
              <div className="gaps-meta">asked {g.count}×</div>
            </div>
            <button className="gaps-add" onClick={() => primaryBot && onAdd(primaryBot.id)}>
              <IconPlus size={13} /> Add
            </button>
          </div>
        ))
      )}
    </div>
  );
}

// ── Growth / plan widget ─────────────────────────────────
function GrowthWidget({ planName, subscription, convUsage, botUsage, onUpgrade, onManage }) {
  const renews = subscription?.current_period_end || subscription?.renews_at || subscription?.next_billing_date;
  const price = subscription?.plan_amount || subscription?.plan_price || subscription?.amount;
  const convPct = convUsage && !convUsage.unlimited && convUsage.max > 0 ? Math.min(100, Math.round((convUsage.used / convUsage.max) * 100)) : null;
  const botPct  = botUsage && !botUsage.unlimited && botUsage.max > 0 ? Math.min(100, Math.round((botUsage.used / botUsage.max) * 100)) : null;
  const remaining = convPct != null ? 100 - convPct : null;

  return (
    <div className="panel">
      <div className="panel-head">
        <span className="t"><IconSparkle size={15} /> {planName || "Your plan"}</span>
        {price ? <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--accent)", background: "var(--accent-50)", borderRadius: 999, padding: "2px 8px" }}>{inr(price)}/mo</span> : null}
      </div>
      {renews && <div style={{ fontSize: 11.5, color: "var(--ink-500)" }}>Renews {new Date(renews).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}</div>}

      {convUsage && (
        <>
          <div className="growth-row"><span>Conversations</span><span className="v">{convUsage.unlimited ? "Unlimited" : `${(convUsage.used || 0).toLocaleString("en-IN")} / ${(convUsage.max || 0).toLocaleString("en-IN")}`}</span></div>
          {convPct != null && <div className="bar"><span style={{ width: `${convPct}%` }} /></div>}
          {remaining != null && <div className={`growth-note${remaining <= 15 ? " warn" : ""}`}>{remaining}% of your monthly quota remaining</div>}
        </>
      )}

      {botUsage && (
        <>
          <div className="growth-row"><span>Active bots</span><span className="v">{botUsage.unlimited ? "Unlimited" : `${botUsage.used || 0} / ${botUsage.max || 0}`}</span></div>
          {botPct != null && <div className={`bar${botUsage.status === "blocked" ? " warn" : ""}`}><span style={{ width: `${botPct}%` }} /></div>}
        </>
      )}

      <div className="growth-actions">
        <button className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={onUpgrade}>Upgrade</button>
        <button className="btn btn-secondary" onClick={onManage}>Manage</button>
      </div>
    </div>
  );
}

// ── Recent activity (real conversations) ─────────────────
function RecentActivity({ recent }) {
  const items = recent.slice(0, 5);
  return (
    <div className="panel">
      <div className="panel-head"><span className="t">Recent activity</span></div>
      {items.length === 0 ? (
        <div style={{ fontSize: 13, color: "var(--ink-500)", padding: "10px 6px" }}>No recent activity yet.</div>
      ) : (
        items.map((c, i) => (
          <div className="act-item" key={c.id || i}>
            <span className="act-ico"><IconChat size={14} /></span>
            <div>
              <div className="act-txt">New conversation{c._bot?.name ? ` on ${c._bot.name}` : ""}</div>
              <div className="act-time">{timeAgo(c.updated_at || c.created_at)}</div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Skeleton — page-shaped placeholder shown during initial load
// (style guide §7: prefer skeletons over spinners).
// ─────────────────────────────────────────────────────────
function ChatbotsPageSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3 w-72" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="border border-gray-100 rounded-xl p-4 bg-white">
            <Skeleton className="h-3 w-24 mb-3" />
            <Skeleton className="h-7 w-16" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────
function LoadingSpinner() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        flex: 1,
      }}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            display: "inline-block",
            width: 32,
            height: 32,
            borderRadius: "50%",
            border: "3px solid var(--accent)",
            borderRightColor: "transparent",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <p style={{ marginTop: 12, color: "var(--ink-500)", fontSize: 14 }}>
          Loading…
        </p>
      </div>
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  return (
    <div
      style={{
        margin: "16px 32px 0",
        padding: "12px 16px",
        background: "var(--red-50)",
        border: "1px solid var(--red)",
        borderRadius: 10,
        color: "var(--red)",
        fontSize: 14,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      {message}
      <button
        onClick={onDismiss}
        style={{ color: "var(--red)", fontWeight: 700, background: "none", border: "none", cursor: "pointer" }}
      >
        ✕
      </button>
    </div>
  );
}
