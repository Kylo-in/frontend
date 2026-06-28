// src/features/analytics/AnalyticsDashboard.jsx
//
// LIVE analytics dashboard, wired to analyticsService.
// Data sources (apps/analytics):
//   • /analytics/summary/       → KPI numbers for the period
//   • /analytics/volume/        → daily DailyStats rows (one per chatbot/day)
//   • /analytics/by-bot/        → per-chatbot totals
//   • /analytics/top-questions/ → most-asked end-user questions
//
// The backend does NOT yet model channel split, CSAT, peak hours, knowledge
// gaps, or escalations (escalated is always 0), so those panels are
// intentionally absent — we only render numbers we can actually compute.
// Theme-aware via the app's CSS custom properties (var(--bg), var(--ink-900)…).

import React, { useEffect, useMemo, useState } from "react";
import {
  MessageSquare, CheckCircle2, Clock, Users,
  ArrowUpRight, ArrowDownRight, ArrowRight, Globe,
  Sparkles, BarChart3, BookOpen, Plus, RefreshCw, ThumbsUp, Info,
} from "lucide-react";
import {
  AreaChart, Area, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  fetchAnalyticsSummary, fetchAnalyticsVolume,
  fetchAnalyticsByBot, fetchTopQuestions,
} from "../../services/analyticsService";

// ── Palette (real hex so recharts gradients resolve) ─────────────────────────
const BLUE = "#0d7fff";
const GREEN = "#22c55e";
const AMBER = "#f59e0b";
const RED = "#ef4444";

// ── Helpers ──────────────────────────────────────────────────────────────────

const RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90 };
const RANGES = Object.keys(RANGE_DAYS);

function fmtNum(n) {
  n = n || 0;
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}

// Cap long visitor questions so one outlier can't blow out the card layout.
// The full text stays available via the element's title (hover) tooltip.
function truncate(s, n = 64) {
  if (!s) return s;
  return s.length > n ? s.slice(0, n).trimEnd() + "…" : s;
}

function fmtDay(iso) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// Volume endpoint returns one row per (chatbot, day). Collapse to one row/day.
function aggregateByDate(rows) {
  const map = new Map();
  for (const r of rows || []) {
    const key = r.date;
    const cur = map.get(key) || { date: key, total: 0, resolved: 0, escalated: 0, messages: 0, rtSum: 0, rtN: 0 };
    cur.total    += r.total_conversations || 0;
    cur.resolved += r.resolved || 0;
    cur.escalated += r.escalated || 0;
    cur.messages += r.total_messages || 0;
    if (r.avg_response_time_s != null) { cur.rtSum += r.avg_response_time_s; cur.rtN += 1; }
    map.set(key, cur);
  }
  return Array.from(map.values())
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map((d) => ({
      d: fmtDay(d.date),
      date: d.date,
      total: d.total,
      auto: d.resolved,
      escalated: d.escalated,
      messages: d.messages,
      rt: d.rtN ? +(d.rtSum / d.rtN).toFixed(2) : null,
      resPct: d.total ? Math.round((d.resolved / d.total) * 100) : 0,
    }));
}

// Simple first-half vs second-half trend, in %. null when not computable.
function trendPct(arr) {
  const xs = (arr || []).filter((v) => v != null);
  if (xs.length < 4) return null;
  const m = Math.floor(xs.length / 2);
  const a = xs.slice(0, m), b = xs.slice(m);
  const avg = (l) => l.reduce((s, v) => s + v, 0) / (l.length || 1);
  const av = avg(a);
  if (!av) return null;
  return Math.round(((avg(b) - av) / av) * 100);
}

// ── Sample data for the locked/preview state ─────────────────────────────────
// Hardcoded dummy data used ONLY when `preview` is true (the blurred paywall
// teaser for plans without analytics). Renders the real dashboard layout with
// realistic numbers and makes NO API calls — no real account data is fetched.
const SAMPLE_ANALYTICS = {
  summary: {
    total_conversations: 18, resolution_rate: 78, avg_response_time_s: 1.3,
    escalated: 2, satisfaction_rate: 91,
    rated_messages: 11, positive_ratings: 10, negative_ratings: 1,
  },
  volume: [
    { date: "2026-06-16", total_conversations: 2, resolved: 1, escalated: 0, total_messages: 8,  avg_response_time_s: 1.5 },
    { date: "2026-06-17", total_conversations: 3, resolved: 2, escalated: 1, total_messages: 12, avg_response_time_s: 1.4 },
    { date: "2026-06-18", total_conversations: 3, resolved: 3, escalated: 0, total_messages: 11, avg_response_time_s: 1.3 },
    { date: "2026-06-19", total_conversations: 4, resolved: 3, escalated: 0, total_messages: 15, avg_response_time_s: 1.2 },
    { date: "2026-06-20", total_conversations: 6, resolved: 5, escalated: 1, total_messages: 22, avg_response_time_s: 1.2 },
  ],
  bots: [
    { chatbot_id: "s1", chatbot_name: "Support Assistant", total: 12, resolved: 10, total_messages: 46 },
    { chatbot_id: "s2", chatbot_name: "Sales Concierge",   total: 6,  resolved: 4,  total_messages: 22 },
  ],
  questions: [
    { question: "What are your pricing plans?", count: 4 },
    { question: "How do I get started?", count: 3 },
    { question: "Do you offer a free trial?", count: 2 },
  ],
};

// ── Data hook ────────────────────────────────────────────────────────────────

function useAnalytics(range, reloadKey, preview = false) {
  const days = RANGE_DAYS[range] ?? 30;
  const [state, setState] = useState(() =>
    preview
      ? { loading: false, error: null, ...SAMPLE_ANALYTICS }
      : { loading: true, error: null, summary: null, volume: [], bots: [], questions: [] }
  );

  useEffect(() => {
    if (preview) return;  // locked teaser → never fetch, no real data pulled
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.all([
      fetchAnalyticsSummary({ days }),
      fetchAnalyticsVolume({ days }),
      fetchAnalyticsByBot({ days }),
      fetchTopQuestions({ days, limit: 8 }),
    ])
      .then(([summary, volume, bots, questions]) => {
        if (cancelled) return;
        setState({
          loading: false, error: null,
          summary: summary || null,
          volume: Array.isArray(volume) ? volume : (volume?.results || []),
          bots: Array.isArray(bots) ? bots : (bots?.results || []),
          questions: Array.isArray(questions) ? questions : (questions?.results || []),
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setState((s) => ({ ...s, loading: false, error: err }));
      });
    return () => { cancelled = true; };
  }, [days, reloadKey, preview]);

  return state;
}

// ── Main ─────────────────────────────────────────────────────────────────────

export default function AnalyticsDashboard({ preview = false }) {
  const [range, setRange] = useState("7d");
  const [reloadKey, setReloadKey] = useState(0);

  // Preview the first-run/empty state with ?empty=1
  const isEmptyPreview = typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("empty");

  const { loading, error, summary, volume, bots, questions } = useAnalytics(range, reloadKey, preview);

  const series = useMemo(() => aggregateByDate(volume), [volume]);

  const kpis = useMemo(() => {
    const s = summary || {};
    const rt = s.avg_response_time_s;
    return [
      {
        icon: MessageSquare, label: "Conversations", tone: BLUE,
        value: fmtNum(s.total_conversations), unit: "",
        spark: series.map((p) => p.total),
        delta: trendPct(series.map((p) => p.total)),
        tip: "Total visitor conversations your agents handled in the selected period. Your own dashboard test chats are excluded.",
      },
      {
        icon: CheckCircle2, label: "Resolution rate", tone: GREEN,
        value: s.resolution_rate != null ? String(s.resolution_rate) : "0", unit: "%",
        spark: series.map((p) => p.resPct),
        delta: trendPct(series.map((p) => p.resPct)), deltaUnit: "pp",
        tip: "Share of conversations the agent resolved on its own, without being handed off to a human agent.",
      },
      {
        icon: Clock, label: "Avg first response", tone: BLUE,
        value: rt != null ? String(rt) : "—", unit: rt != null ? "s" : "",
        spark: series.map((p) => p.rt ?? 0),
        delta: trendPct(series.map((p) => p.rt).filter((v) => v != null)),
        tip: "Average time the agent took to send its first reply in a conversation, in seconds.",
      },
      {
        icon: Users, label: "Human handoffs", tone: AMBER,
        value: String(s.escalated ?? 0), unit: "",
        spark: series.map((p) => p.escalated),
        delta: trendPct(series.map((p) => p.escalated)),
        tip: "Conversations escalated to a human agent during the period.",
      },
      {
        icon: ThumbsUp, label: "Satisfaction", tone: GREEN,
        value: s.satisfaction_rate != null ? String(s.satisfaction_rate) : "—",
        unit: s.satisfaction_rate != null ? "%" : "",
        spark: [],
        delta: null,
        // Raw 👍/👎 tallies shown where the sparkline would be.
        sub: (s.rated_messages || 0) > 0
          ? `👍 ${s.positive_ratings || 0} · 👎 ${s.negative_ratings || 0}`
          : "No ratings yet",
        tip: "Of the replies visitors actually rated, the share that got a 👍. This counts ratings (👍/👎), not conversations — so a few ratings can read as a high or low percentage.",
      },
    ];
  }, [summary, series]);

  if (isEmptyPreview) return <AnalyticsEmpty />;

  const overallAuto = summary?.resolution_rate != null ? `${summary.resolution_rate}%` : "—";
  const hasData = (summary?.total_conversations || 0) > 0 || series.length > 0;

  return (
    <div style={{ height: "100%", overflowY: "auto", background: "var(--bg)", color: "var(--ink-800)", fontFamily: "var(--font-sans, system-ui, sans-serif)" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 28px 48px" }}>

        {/* ── Header ── */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, color: "var(--ink-900)" }}>Analytics</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--ink-500)" }}>Conversation performance across all agents</p>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", background: "var(--surface)", border: "1px solid var(--hairline-2)", borderRadius: 10, padding: 3 }}>
              {RANGES.map((r) => (
                <button key={r} onClick={() => setRange(r)} style={{
                  padding: "5px 12px", borderRadius: 8, border: "none", cursor: "pointer",
                  fontSize: 12.5, fontWeight: 600,
                  background: range === r ? "var(--accent)" : "transparent",
                  color: range === r ? "#fff" : "var(--ink-600)",
                }}>{r}</button>
              ))}
            </div>
            <button onClick={() => setReloadKey((k) => k + 1)} disabled={loading} style={{ ...pillBtn, opacity: loading ? 0.6 : 1 }}>
              <RefreshCw size={14} style={loading ? { animation: "kspin 0.8s linear infinite" } : undefined} /> Refresh
            </button>
          </div>
        </div>

        <style>{"@keyframes kspin{to{transform:rotate(360deg)}}"}</style>

        {error ? (
          <Card>
            <div style={{ padding: "32px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", marginBottom: 6 }}>Couldn't load analytics</div>
              <div style={{ fontSize: 13, color: "var(--ink-500)", marginBottom: 16 }}>
                {error?.response?.status === 401 ? "Your session may have expired — try signing in again." : "Something went wrong fetching your stats."}
              </div>
              <button onClick={() => setReloadKey((k) => k + 1)} style={{ ...pillBtn, margin: "0 auto" }}><RefreshCw size={14} /> Retry</button>
            </div>
          </Card>
        ) : (
          <>
            {/* ── KPI row ── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginBottom: 16 }}>
              {kpis.map((k, i) => <KpiCard key={i} k={k} loading={loading} />)}
            </div>

            {!loading && !hasData && (
              <Card style={{ marginBottom: 16 }}>
                <div style={{ padding: "20px 8px", textAlign: "center", fontSize: 13, color: "var(--ink-500)" }}>
                  No conversations in this period yet. Once your bots start chatting, the charts below fill in.
                </div>
              </Card>
            )}

            {/* ── Volume + Resolution ── */}
            <div style={{ display: "grid", gridTemplateColumns: "1.9fr 1fr", gap: 16, marginBottom: 16 }}>
              <Card>
                <CardTitle title="Conversation volume" sub="Total vs auto-resolved"
                  tip="Daily conversations over time — the total line vs. how many the agent auto-resolved without a human."
                  right={<div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11, color: "var(--ink-400)" }}>Auto-resolved</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "var(--ink-900)" }}>{overallAuto}</div>
                  </div>} />
                <Legend2 items={[{ c: BLUE, l: "Total" }, { c: GREEN, l: "Auto-resolved" }]} />
                <div style={{ height: 240, marginTop: 8 }}>
                  {loading ? <Skeleton h={240} /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={BLUE} stopOpacity={0.25} />
                            <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="var(--hairline)" />
                        <XAxis dataKey="d" tick={{ fontSize: 11, fill: "var(--ink-400)" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "var(--ink-400)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: "var(--hairline-2)" }} />
                        <Area type="monotone" name="Total" dataKey="total" stroke={BLUE} strokeWidth={2.5} fill="url(#gTotal)" />
                        <Area type="monotone" name="Auto-resolved" dataKey="auto" stroke={GREEN} strokeWidth={2.5} fill="none" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Card>

              <Card>
                <CardTitle title="Resolution rate" sub="Share auto-resolved without a human"
                  tip="Daily percentage of conversations the agent resolved on its own, without handing off to a human." />
                <div style={{ height: 240 }}>
                  {loading ? <Skeleton h={240} /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={series} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke="var(--hairline)" />
                        <XAxis dataKey="d" tick={{ fontSize: 10, fill: "var(--ink-400)" }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fontSize: 10, fill: "var(--ink-400)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, "Resolved"]} cursor={{ stroke: "var(--hairline-2)" }} />
                        <Line type="monotone" dataKey="resPct" stroke={GREEN} strokeWidth={2.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Card>
            </div>

            {/* ── Performance by bot + Top questions ── */}
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)", gap: 16 }}>
              <Card pad={0}>
                <div style={{ padding: 20 }}>
                  <CardTitle title="Performance by agent" sub="Ranked by conversation volume"
                    tip="Each agent's conversation volume, resolution and message totals, ranked by volume."
                    right={<a href="/chatbots" style={linkBtn}>Manage <ArrowRight size={14} /></a>} />
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ borderTop: "1px solid var(--hairline)", borderBottom: "1px solid var(--hairline)" }}>
                        {["Agent", "Conversations", "Resolution", "Resolved", "Messages"].map((h, i) => (
                          <th key={h} style={{ textAlign: i === 0 ? "left" : "center", padding: "10px 16px", fontSize: 10.5, fontWeight: 700, letterSpacing: 0.5, color: "var(--ink-400)", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        [0, 1, 2].map((i) => (
                          <tr key={i} style={{ borderBottom: "1px solid var(--hairline)" }}>
                            <td colSpan={5} style={{ padding: "14px 16px" }}><Skeleton h={20} /></td>
                          </tr>
                        ))
                      ) : bots.length === 0 ? (
                        <tr><td colSpan={5} style={{ padding: "28px 16px", textAlign: "center", fontSize: 13, color: "var(--ink-400)" }}>No agent activity in this period.</td></tr>
                      ) : (
                        bots.map((b, i) => {
                          const total = b.total || 0;
                          const resPct = total ? Math.round((b.resolved / total) * 100) : null;
                          return (
                            <tr key={b.chatbot_id || i} style={{ borderBottom: "1px solid var(--hairline)" }}>
                              <td style={{ padding: "12px 16px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                  <BotAvatar name={b.chatbot_name || "Unknown"} />
                                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-900)" }}>{b.chatbot_name || "Unknown"}</div>
                                </div>
                              </td>
                              <td style={{ padding: "12px 16px", textAlign: "center", fontSize: 13, fontWeight: 600, color: "var(--ink-800)" }}>{total}</td>
                              <td style={{ padding: "12px 16px", textAlign: "center", fontSize: 13, fontWeight: 600, color: resPct == null ? "var(--ink-400)" : GREEN }}>{resPct == null ? "—" : `${resPct}%`}</td>
                              <td style={{ padding: "12px 16px", textAlign: "center", fontSize: 13, color: "var(--ink-700)" }}>{b.resolved || 0}</td>
                              <td style={{ padding: "12px 16px", textAlign: "center", fontSize: 13, color: "var(--ink-700)" }}>{b.total_messages ?? "—"}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card>
                <CardTitle title="Top questions" sub="Most asked across all agents"
                  tip="The most frequently asked visitor questions across all your agents in this period." />
                {loading ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} h={28} />)}
                  </div>
                ) : questions.length === 0 ? (
                  <div style={{ padding: "20px 8px", textAlign: "center", fontSize: 13, color: "var(--ink-400)" }}>No questions recorded yet.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {questions.map((q, i) => (
                      <div key={i}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span title={q.question} style={{ flex: 1, minWidth: 0, fontSize: 12.5, color: "var(--ink-800)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{truncate(q.question)}</span>
                          <span style={{ flexShrink: 0, fontSize: 12.5, fontWeight: 700, color: "var(--ink-800)", width: 34, textAlign: "right" }}>{q.count}</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5 }}>
                          <div style={{ flex: 1, height: 5, borderRadius: 100, background: "var(--surface-sunk)", overflow: "hidden" }}>
                            <div style={{ width: `${q.pct || 0}%`, height: "100%", background: BLUE, borderRadius: 100 }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

// ── KPI card ─────────────────────────────────────────────────────────────────

function KpiCard({ k, loading }) {
  const goodWhenUp = k.label !== "Human handoffs" && k.label !== "Avg first response";
  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <span style={{ width: 26, height: 26, borderRadius: 8, background: "var(--surface-sunk)", display: "grid", placeItems: "center" }}>
          <k.icon size={14} style={{ color: "var(--ink-500)" }} />
        </span>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-600)" }}>{k.label}</span>
        {k.tip && <InfoTip text={k.tip} />}
        <span style={{ marginLeft: "auto" }}>
          {!loading && <Delta value={k.delta} unit={k.deltaUnit ?? "%"} goodWhenUp={goodWhenUp} />}
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: "var(--ink-900)", lineHeight: 1 }}>
          {loading ? <Skeleton h={30} w={64} /> : <>{k.value}<span style={{ fontSize: 15, fontWeight: 600, color: "var(--ink-400)", marginLeft: 2 }}>{k.unit}</span></>}
        </div>
        <div style={{ width: 96, height: 38, display: "flex", alignItems: "flex-end", justifyContent: "flex-end" }}>
          {!loading && k.spark.some((v) => v) && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={k.spark.map((v, i) => ({ i, v }))}>
                <Line type="monotone" dataKey="v" stroke={k.tone} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
          {!loading && !k.spark.some((v) => v) && k.sub && (
            <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--ink-500)", whiteSpace: "nowrap", textAlign: "right" }}>
              {k.sub}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}

// ── Atoms ────────────────────────────────────────────────────────────────────

function Delta({ value, unit = "%", goodWhenUp = true }) {
  if (value === null || value === undefined) return null;
  const up = value >= 0;
  const good = goodWhenUp ? up : !up;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 12, fontWeight: 600, color: good ? GREEN : RED }}>
      {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
      {Math.abs(value)}{unit}
    </span>
  );
}

function Card({ children, style, pad = 20 }) {
  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--hairline)",
      borderRadius: 16, padding: pad, ...style,
    }}>{children}</div>
  );
}

// Small ⓘ icon that reveals a short description on hover/focus.
function InfoTip({ text }) {
  const [show, setShow] = useState(false);
  return (
    <span
      style={{ position: "relative", display: "inline-flex", alignItems: "center" }}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <button
        type="button"
        aria-label={text}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
        style={{
          border: "none", background: "transparent", padding: 0, margin: 0,
          display: "inline-flex", cursor: "help", color: "var(--ink-400)",
        }}
      >
        <Info size={13} />
      </button>
      {show && (
        <span
          role="tooltip"
          style={{
            position: "absolute", top: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)",
            zIndex: 50, width: 220, padding: "8px 10px", borderRadius: 8,
            background: "var(--ink-900)", color: "var(--surface)",
            fontSize: 11.5, fontWeight: 500, lineHeight: 1.45, textAlign: "left",
            boxShadow: "0 6px 22px rgba(0,0,0,0.20)", pointerEvents: "none",
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
}

function CardTitle({ title, sub, right, tip }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", marginBottom: 16 }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>{title}</span>
          {tip && <InfoTip text={tip} />}
        </div>
        {sub && <div style={{ fontSize: 12, color: "var(--ink-500)", marginTop: 2 }}>{sub}</div>}
      </div>
      {right && <div style={{ marginLeft: "auto" }}>{right}</div>}
    </div>
  );
}

function BotAvatar({ name }) {
  const initials = name.split(/[ ·]/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const hue = (name.charCodeAt(0) * 41) % 360;
  return (
    <div style={{
      width: 30, height: 30, borderRadius: 9, flexShrink: 0,
      background: `linear-gradient(135deg, hsl(${hue},65%,55%), hsl(${(hue + 35) % 360},70%,48%))`,
      display: "grid", placeItems: "center", color: "#fff", fontSize: 11, fontWeight: 700,
    }}>{initials || "?"}</div>
  );
}

function Legend2({ items }) {
  return (
    <div style={{ display: "flex", gap: 16 }}>
      {items.map((it) => (
        <span key={it.l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--ink-600)" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: it.c }} /> {it.l}
        </span>
      ))}
    </div>
  );
}

function Skeleton({ h = 16, w = "100%" }) {
  return (
    <div style={{
      width: w, height: h, borderRadius: 8,
      background: "linear-gradient(90deg, var(--surface-sunk) 25%, var(--hairline) 37%, var(--surface-sunk) 63%)",
      backgroundSize: "400% 100%", animation: "kshimmer 1.2s ease infinite",
    }}>
      <style>{"@keyframes kshimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}"}</style>
    </div>
  );
}

// ── Shared styles ────────────────────────────────────────────────────────────

const tooltipStyle = {
  background: "var(--surface)", border: "1px solid var(--hairline-2)",
  borderRadius: 10, fontSize: 12, color: "var(--ink-800)",
};

const pillBtn = {
  display: "inline-flex", alignItems: "center", gap: 6,
  padding: "8px 13px", borderRadius: 10, fontSize: 12.5, fontWeight: 600,
  border: "1px solid var(--hairline-2)", background: "var(--surface)",
  color: "var(--ink-700)", cursor: "pointer", whiteSpace: "nowrap",
};

const linkBtn = {
  display: "inline-flex", alignItems: "center", gap: 5,
  fontSize: 12.5, fontWeight: 600, color: "var(--accent)",
  background: "none", border: "none", cursor: "pointer", textDecoration: "none",
};

// ── Empty / first-run state ──────────────────────────────────────────────────

const EMPTY_FEATURES = [
  { icon: MessageSquare, title: "Volume & resolution", body: "Track how many chats your agents handle and auto-resolve." },
  { icon: Globe,         title: "Per-agent breakdown", body: "Compare conversation volume and resolution across agents." },
  { icon: Sparkles,      title: "Top questions",       body: "Surface what your customers ask most across all agents." },
];

export function AnalyticsEmpty() {
  return (
    <div style={{ height: "100%", overflowY: "auto", background: "var(--bg)", fontFamily: "var(--font-sans, system-ui, sans-serif)" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 28px 48px" }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, color: "var(--ink-900)" }}>Analytics</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--ink-500)" }}>Conversation performance across all agents</p>
        </div>

        {/* hero card with faint bar illustration */}
        <div style={{ position: "relative", overflow: "hidden", border: "1px solid var(--hairline)", borderRadius: 16, background: "var(--surface)", padding: "56px 24px 0", minHeight: 360 }}>
          <div aria-hidden style={{ position: "absolute", top: -120, left: "50%", transform: "translateX(-50%)", width: 460, height: 460, borderRadius: "50%", border: "1px solid var(--hairline)", opacity: 0.6 }} />
          <div aria-hidden style={{ position: "absolute", top: -40, left: "50%", transform: "translateX(-50%)", width: 300, height: 300, borderRadius: "50%", border: "1px solid var(--hairline)", opacity: 0.6 }} />

          <div style={{ position: "relative", textAlign: "center", maxWidth: 480, margin: "0 auto" }}>
            <div style={{ width: 60, height: 60, borderRadius: 16, background: "var(--accent-50)", color: "var(--accent)", display: "grid", placeItems: "center", margin: "0 auto 18px" }}>
              <BarChart3 size={26} />
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--ink-900)" }}>No analytics yet</h2>
            <p style={{ margin: "10px 0 22px", fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-500)" }}>
              Once your first agent goes live and starts handling conversations, you'll see volume, resolution rate and your top questions here.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <a href="/chatbots/new" style={{ ...pillBtn, background: "var(--accent)", color: "#fff", border: "none", padding: "10px 16px", fontSize: 13, textDecoration: "none" }}><Plus size={15} /> Create your first agent</a>
              <a href="/chatbots" style={{ ...pillBtn, padding: "10px 16px", fontSize: 13, textDecoration: "none" }}><BookOpen size={15} /> View your agents</a>
            </div>
          </div>

          <div aria-hidden style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 14, height: 120, marginTop: 28, opacity: 0.5 }}>
            {[40, 64, 52, 78, 92, 70, 96, 110].map((h, i) => (
              <div key={i} style={{ width: 46, height: h, background: "var(--accent-100)", borderRadius: "6px 6px 0 0" }} />
            ))}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 16 }}>
          {EMPTY_FEATURES.map((f, i) => (
            <Card key={i}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--surface-sunk)", display: "grid", placeItems: "center", marginBottom: 12 }}>
                <f.icon size={17} style={{ color: "var(--ink-500)" }} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-900)", marginBottom: 4 }}>{f.title}</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-500)" }}>{f.body}</div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
