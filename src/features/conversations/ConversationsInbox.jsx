// src/features/conversations/ConversationsInbox.jsx
//
// LIVE conversations inbox, wired to conversationsService + chatbotService.
//
// There is no single "all conversations" endpoint, so we fetch the user's
// chatbots and then each bot's conversations (the list payload already nests
// full messages via ConversationSerializer, so no extra detail call needed),
// then merge + sort by most-recent.
//
// Real fields only. The backend does not model intent, geo-location, linked
// CRM records, AI summaries or channel (web vs WhatsApp), so those mock panels
// are gone — we surface visitor_metadata, handoff_reason and rating state
// instead. The inbox is read-only: it renders the conversation list and each
// transcript; there is no human takeover / agent-reply path (agents are
// AI-only).
//
// Theme-aware via the app's CSS custom properties (var(--bg), var(--ink-900)…).

import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Search, Globe, Sparkles, Trash2,
  Mail, User as UserIcon, Bot, Clock, CornerUpRight,
  MessageSquare, Plus, Code2, RefreshCw, AlertTriangle, Link2, ChevronDown,
} from "lucide-react";
import { fetchChatbots } from "../../services/chatbotService";
import MarkdownText from "../../components/ui/MarkdownText";
import { MessengerIcon, InstagramIcon, WhatsAppIcon } from "../../components/ui/BrandIcons";
import { confirm } from "@/lib/confirm";
import {
  listConversationsForBot, listConversationMessages,
  deleteConversation, markConversationViewed, notifyConversationViewed,
} from "../../services/conversationsService";

// ── helpers ──────────────────────────────────────────────────────────────────

const asArray = (d) => (Array.isArray(d) ? d : (d?.results || []));

function since(iso) {
  if (!iso) return "";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  return `${Math.floor(s / 86400)} d`;
}

function fmtTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtStarted(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Map a raw backend conversation → the view model the UI renders.
function toView(conv, bot) {
  const vm = conv.visitor_metadata || {};
  const name = vm.name || vm.full_name || vm.email || "Anonymous visitor";
  const resolved = !conv.is_active;
  let bucket = "ai";
  if (resolved) bucket = "resolved";
  else if (conv.needs_human || conv.human_active) bucket = "needs";

  let tag, tagTone;
  if (resolved) { tag = "Resolved"; tagTone = "green"; }
  else if (conv.human_active) { tag = "You're live"; tagTone = "blue"; }
  else if (conv.needs_human) { tag = "Needs you"; tagTone = "amber"; }
  else { tag = "AI handling"; tagTone = "blue"; }

  return {
    id: conv.id,
    botId: bot?.id || conv.chatbot,
    botName: bot?.name || bot?.display_name || "Agent",
    name,
    source: conv.source || "widget",
    bucket, tag, tagTone,
    isActive: conv.is_active,
    needsHuman: conv.needs_human,
    humanActive: conv.human_active,
    handoffReason: conv.handoff_reason || "",
    handoffAt: conv.handoff_at,
    email: vm.email || null,
    referrer: vm.referrer || vm.page || vm.url || null,
    visitorType: vm.returning ? "Returning visitor" : "Visitor",
    createdAt: conv.created_at,
    // Prefer the latest-message timestamp: updated_at is auto_now and gets
    // touched by non-activity saves (mark-viewed used to, takeover/resolve
    // still do), which made old chats show "just now" in the list.
    updatedAt: conv.last_message_at || conv.updated_at || conv.created_at,
    unread: !!conv.unread,
    preview: conv.last_message_preview || "No messages yet",
    positiveCount: conv.positive_count || 0,
    negativeCount: conv.negative_count || 0,
    messages: (conv.messages || [])
      .filter((m) => m.role !== "system")
      .map((m) => ({
        id: m.id, role: m.role, text: m.content, time: fmtTime(m.created_at),
        rating: m.rating || null, ratingComment: m.rating_comment || "",
      })),
  };
}

const TAG_TONES = {
  amber: { bg: "var(--amber-50)",  color: "var(--amber)"  },
  blue:  { bg: "var(--accent-50)", color: "var(--accent)" },
  green: { bg: "var(--green-50)",  color: "var(--green)"  },
};

// ── Sample data for the locked/preview state ─────────────────────────────────
// Used ONLY when `preview` is true (the blurred paywall teaser for plans
// without conversations). Renders the REAL inbox layout with dummy data and
// makes NO API calls — no real visitor data is fetched.
const SAMPLE_BOT = { id: "b1", name: "Support Assistant" };
const SAMPLE_CONVERSATIONS = [
  {
    id: "c1", chatbot: "b1", is_active: true, needs_human: false, human_active: false,
    visitor_metadata: { name: "Aarav Sharma", email: "aarav@example.com", returning: true, page: "/pricing" },
    created_at: "2026-06-20T09:10:00Z", updated_at: "2026-06-20T09:24:00Z",
    last_message_preview: "Perfect, I'll upgrade today. Thanks!", positive_count: 2, negative_count: 0,
    messages: [
      { id: "m1", role: "user", content: "Hi! Does the Growth plan include team seats?", created_at: "2026-06-20T09:10:00Z" },
      { id: "m2", role: "assistant", content: "Yes — Growth includes team seats, and you can add more anytime from Settings → Team.", created_at: "2026-06-20T09:11:00Z", model_used: "gpt-4o", model_tier: "standard" },
      { id: "m3", role: "user", content: "Great. Can teammates take over a live chat?", created_at: "2026-06-20T09:12:00Z" },
      { id: "m4", role: "assistant", content: "Absolutely — any teammate can jump in and take over from the AI the moment a chat needs a human.", created_at: "2026-06-20T09:13:00Z", model_used: "gpt-4o", model_tier: "standard" },
    ],
  },
  { id: "c2", chatbot: "b1", is_active: true, needs_human: true, human_active: false,
    visitor_metadata: { name: "Priya Nair", email: "priya@example.com", page: "/billing" },
    created_at: "2026-06-20T08:40:00Z", updated_at: "2026-06-20T08:58:00Z",
    last_message_preview: "Can I get a refund for last month?", positive_count: 0, negative_count: 1, messages: [] },
];

// ── data hook ────────────────────────────────────────────────────────────────

function useInbox(reloadKey, preview = false) {
  const [state, setState] = useState(() =>
    preview
      ? { loading: false, error: null, conversations: SAMPLE_CONVERSATIONS.map((c) => toView(c, SAMPLE_BOT)) }
      : { loading: true, error: null, conversations: [] }
  );

  useEffect(() => {
    if (preview) return;  // locked teaser → never fetch, no real data pulled
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    (async () => {
      try {
        const bots = asArray(await fetchChatbots());
        const lists = await Promise.all(
          bots.map((b) =>
            listConversationsForBot(b.id)
              .then((d) => asArray(d).map((c) => toView(c, b)))
              .catch(() => [])
          )
        );
        if (cancelled) return;
        const merged = lists.flat().sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        );
        setState({ loading: false, error: null, conversations: merged });
      } catch (err) {
        if (!cancelled) setState({ loading: false, error: err, conversations: [] });
      }
    })();
    return () => { cancelled = true; };
  }, [reloadKey, preview]);

  return [state, setState];
}

// ── atoms ────────────────────────────────────────────────────────────────────

function avatarHue(name) {
  const s = (name || "?").trim() || "?";
  return (s.charCodeAt(0) * 41 + (s.charCodeAt(1) || 0) * 7) % 360;
}

function Avatar({ name, size = 36, radius = 10 }) {
  const safe = (name || "?").trim() || "?";
  const initials = safe.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const hue = avatarHue(safe);
  return (
    <div style={{
      width: size, height: size, borderRadius: radius,
      background: `linear-gradient(135deg, hsl(${hue},65%,55%), hsl(${(hue + 35) % 360},70%,48%))`,
      display: "grid", placeItems: "center", flexShrink: 0,
      color: "#fff", fontSize: size * 0.38, fontWeight: 700,
    }}>{initials}</div>
  );
}

function ChannelBadge({ source = "widget", size = 16 }) {
  // Brand marks for the messaging channels; Globe-in-accent for the web widget.
  if (source === "messenger") {
    return (
      <span style={{ display: "grid", placeItems: "center", borderRadius: "50%", border: "2px solid var(--surface)", boxSizing: "content-box", background: "var(--surface)" }}>
        <MessengerIcon size={size} />
      </span>
    );
  }
  if (source === "instagram") {
    return (
      <span style={{ display: "grid", placeItems: "center", borderRadius: 5, border: "2px solid var(--surface)", boxSizing: "content-box", background: "var(--surface)" }}>
        <InstagramIcon size={size} />
      </span>
    );
  }
  if (source === "whatsapp") {
    return (
      <span style={{ display: "grid", placeItems: "center", borderRadius: "50%", border: "2px solid var(--surface)", boxSizing: "content-box", background: "var(--surface)" }}>
        <WhatsAppIcon size={size} />
      </span>
    );
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: "var(--accent)",
      display: "grid", placeItems: "center",
      border: "2px solid var(--surface)", boxSizing: "content-box",
    }}>
      <Globe size={size * 0.62} color="#fff" strokeWidth={2.5} />
    </div>
  );
}

const TABS = [
  { key: "all",      label: "All" },
  { key: "needs",    label: "Needs you" },
  { key: "ai",       label: "AI" },
  { key: "resolved", label: "Resolved" },
  { key: "positive", label: "👍 Positive" },
  { key: "negative", label: "👎 Negative" },
];

// ── main ─────────────────────────────────────────────────────────────────────

export default function ConversationsInbox({ preview = false }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [{ loading, error, conversations }, setState] = useInbox(reloadKey, preview);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");   // all | widget | messenger | instagram
  // Preselect a conversation when deep-linked (e.g. the Leads page's
  // "View conversation" → /conversations?c=<id>). The valid-selection effect
  // below keeps it selected once the list loads (or falls back if it's gone).
  const [selectedId, setSelectedId] = useState(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("c") || null;
  });

  const isEmptyPreview = typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("empty");

  const counts = useMemo(() => ({
    all:      conversations.length,
    needs:    conversations.filter((c) => c.bucket === "needs").length,
    ai:       conversations.filter((c) => c.bucket === "ai").length,
    resolved: conversations.filter((c) => c.bucket === "resolved").length,
    positive: conversations.filter((c) => c.positiveCount > 0).length,
    negative: conversations.filter((c) => c.negativeCount > 0).length,
  }), [conversations]);

  const list = useMemo(() => {
    const term = search.trim().toLowerCase();
    return conversations.filter((c) => {
      // Rating tabs filter by 👍/👎 tallies; the rest filter by bucket.
      if (tab === "positive") { if (!(c.positiveCount > 0)) return false; }
      else if (tab === "negative") { if (!(c.negativeCount > 0)) return false; }
      else if (tab !== "all" && c.bucket !== tab) return false;
      if (sourceFilter !== "all" && c.source !== sourceFilter) return false;
      if (term && !(`${c.name} ${c.preview} ${c.botName}`.toLowerCase().includes(term))) return false;
      return true;
    });
  }, [conversations, tab, search, sourceFilter]);

  // Keep a valid selection as data/filter changes.
  useEffect(() => {
    if (loading) return;
    if (selectedId && conversations.some((c) => c.id === selectedId)) return;
    setSelectedId(list[0]?.id || conversations[0]?.id || null);
  }, [loading, conversations, list, selectedId]);

  const selected = conversations.find((c) => c.id === selectedId) || null;

  // Mark whichever conversation is currently DISPLAYED as viewed — whether it
  // was opened by a click or auto-selected on load — then tell the sidebar to
  // refresh its unread badge. Keyed on selectedId so it runs once per open.
  useEffect(() => {
    if (preview || !selectedId) return;   // teaser → no mark-viewed API call
    // Clear the row's unread highlight immediately — the server-side stamp
    // below makes it stick across reloads and updates the sidebar badge.
    setState((s) => ({
      ...s,
      conversations: s.conversations.map((c) =>
        c.id === selectedId && c.unread ? { ...c, unread: false } : c
      ),
    }));
    markConversationViewed(selectedId)
      .then(() => notifyConversationViewed())
      .catch(() => {});
  }, [selectedId, preview]);

  const handleSelect = useCallback((id) => {
    setSelectedId(id);
  }, []);

  const removeConv = useCallback((id) => {
    setState((s) => ({ ...s, conversations: s.conversations.filter((c) => c.id !== id) }));
  }, [setState]);

  if (isEmptyPreview) return <ConversationsEmpty />;

  const needsCount = counts.needs;

  return (
    <div style={{
      display: "flex", height: "100%", overflow: "hidden",
      background: "var(--bg)", color: "var(--ink-800)",
      fontFamily: "var(--font-sans, system-ui, sans-serif)",
    }}>
      {/* ── Column 1: conversation list ── */}
      <aside style={{
        width: 340, flexShrink: 0, borderRight: "1px solid var(--hairline)",
        background: "var(--surface)", display: "flex", flexDirection: "column",
      }}>
        <div style={{ padding: "16px 16px 10px", display: "flex", alignItems: "center", gap: 8 }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--ink-900)" }}>Conversations</h1>
          {needsCount > 0 && (
            <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--amber)", fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--amber)" }} />
              {needsCount} need you
            </span>
          )}
          <button onClick={() => setReloadKey((k) => k + 1)} title="Refresh" disabled={loading}
            style={{ ...iconBtn, marginLeft: needsCount > 0 ? 0 : "auto", width: 30, height: 30 }}>
            <RefreshCw size={14} style={loading ? { animation: "kspin 0.8s linear infinite" } : undefined} />
          </button>
        </div>
        <style>{"@keyframes kspin{to{transform:rotate(360deg)}}"}</style>

        <div style={{ padding: "0 16px 10px" }}>
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--ink-400)" }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search people, bots, messages…"
              style={{
                width: "100%", padding: "8px 10px 8px 32px", boxSizing: "border-box",
                borderRadius: 10, border: "1px solid var(--hairline-2)",
                background: "var(--surface-sunk)", fontSize: 13, color: "var(--ink-800)", outline: "none",
              }}
            />
          </div>
        </div>

        {/* Source filter — Website / Messenger / Instagram */}
        <div style={{ padding: "0 16px 10px" }}>
          <div style={{ position: "relative" }}>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              style={{
                width: "100%", appearance: "none", WebkitAppearance: "none",
                padding: "8px 30px 8px 12px", boxSizing: "border-box",
                borderRadius: 10, border: "1px solid var(--hairline-2)",
                background: "var(--surface-sunk)", fontSize: 13, fontWeight: 500,
                color: "var(--ink-700)", cursor: "pointer", outline: "none",
              }}
            >
              <option value="all">All sources</option>
              <option value="widget">Website</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="messenger">Messenger</option>
              <option value="instagram">Instagram</option>
            </select>
            <ChevronDown size={14} style={{ position: "absolute", right: 11, top: "50%", transform: "translateY(-50%)", color: "var(--ink-400)", pointerEvents: "none" }} />
          </div>
        </div>

        <div style={{ padding: "0 16px 8px", display: "flex", gap: 6, flexWrap: "wrap" }}>
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "5px 10px", borderRadius: 100, border: "none", cursor: "pointer",
                fontSize: 12, fontWeight: 600,
                background: active ? "var(--ink-900)" : "var(--surface-sunk)",
                color: active ? "var(--surface)" : "var(--ink-600)",
              }}>
                {t.label}
                <span style={{
                  fontSize: 11, fontWeight: 700, padding: "1px 6px", borderRadius: 100,
                  background: active ? "rgba(255,255,255,0.22)" : "var(--hairline)",
                  color: active ? "#fff" : "var(--ink-500)",
                }}>{counts[t.key]}</span>
              </button>
            );
          })}
        </div>

        <div style={{ flex: 1, overflowY: "auto", borderTop: "1px solid var(--hairline)" }}>
          {loading ? (
            [0, 1, 2, 3].map((i) => <RowSkeleton key={i} />)
          ) : error ? (
            <div style={{ padding: 28, textAlign: "center", color: "var(--ink-500)", fontSize: 13 }}>
              <AlertTriangle size={20} style={{ color: "var(--amber)", marginBottom: 8 }} />
              <div>Couldn't load conversations.</div>
              <button onClick={() => setReloadKey((k) => k + 1)} style={{ ...ghostBtn, margin: "12px auto 0" }}>
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          ) : list.length === 0 ? (
            <div style={{ padding: 32, textAlign: "center", color: "var(--ink-400)", fontSize: 13 }}>
              {conversations.length === 0 ? "No conversations yet" : "No conversations in this filter"}
            </div>
          ) : (
            list.map((c) => (
              <ConvRow key={c.id} c={c} active={c.id === selectedId} onClick={() => handleSelect(c.id)} />
            ))
          )}
        </div>
      </aside>

      {/* ── Column 2: transcript ── */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, background: "var(--bg)" }}>
        {selected ? (
          <Transcript
            key={selected.id}
            c={selected}
            onDeleted={removeConv}
            preview={preview}
          />
        ) : (
          <div style={{ flex: 1, display: "grid", placeItems: "center", color: "var(--ink-400)", fontSize: 13 }}>
            {loading ? "Loading…" : "Select a conversation"}
          </div>
        )}
      </main>

      {/* ── Column 3: contact / context panel ── */}
      <aside style={{
        width: 320, flexShrink: 0, borderLeft: "1px solid var(--hairline)",
        background: "var(--surface)", overflowY: "auto",
      }}>
        {selected && <ContactPanel c={selected} />}
      </aside>
    </div>
  );
}

// ── list row ─────────────────────────────────────────────────────────────────

function ConvRow({ c, active, onClick }) {
  const tone = TAG_TONES[c.tagTone] || TAG_TONES.blue;
  return (
    <button onClick={onClick} style={{
      width: "100%", textAlign: "left", cursor: "pointer", border: "none",
      borderLeft: active ? "3px solid var(--accent)" : "3px solid transparent",
      borderBottom: "1px solid var(--hairline)",
      background: active ? "var(--accent-50)" : "transparent",
      padding: "12px 14px", display: "flex", gap: 11, alignItems: "flex-start",
    }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "var(--surface-sunk)"; }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
    >
      <div style={{ position: "relative", flexShrink: 0 }}>
        <Avatar name={c.name} size={38} radius={11} />
        <div style={{ position: "absolute", right: -3, bottom: -3 }}><ChannelBadge source={c.source} size={15} /></div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 13.5, fontWeight: c.unread ? 800 : 600, color: "var(--ink-900)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
          {c.unread && (
            <span title="New messages" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent)", flexShrink: 0 }} />
          )}
          {c.bucket === "needs" && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--amber)", flexShrink: 0 }} />}
          <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: c.unread ? 700 : 400, color: c.unread ? "var(--accent)" : "var(--ink-400)", flexShrink: 0 }}>{since(c.updatedAt)}</span>
        </div>
        <p style={{
          margin: "2px 0 6px", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          fontWeight: c.unread ? 600 : 400, color: c.unread ? "var(--ink-800)" : "var(--ink-500)",
        }}>
          {c.preview}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
          <span style={{ fontSize: 11, color: "var(--ink-400)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.botName}</span>
          <span style={{ color: "var(--hairline-2)" }}>·</span>
          <span style={{ fontSize: 11, fontWeight: 600, color: tone.color, whiteSpace: "nowrap" }}>{c.tag}</span>
          {c.positiveCount > 0 && (
            <span title={`${c.positiveCount} positive rating${c.positiveCount > 1 ? "s" : ""}`}
              style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, color: "var(--green, #16a34a)", whiteSpace: "nowrap" }}>
              👍 {c.positiveCount}
            </span>
          )}
          {c.negativeCount > 0 && (
            <span title={`${c.negativeCount} negative rating${c.negativeCount > 1 ? "s" : ""}`}
              style={{ marginLeft: c.positiveCount > 0 ? 0 : "auto", fontSize: 11, fontWeight: 700, color: "var(--red, #dc2626)", whiteSpace: "nowrap" }}>
              👎 {c.negativeCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function RowSkeleton() {
  return (
    <div style={{ padding: "12px 14px", display: "flex", gap: 11, borderBottom: "1px solid var(--hairline)" }}>
      <div style={{ width: 38, height: 38, borderRadius: 11, background: "var(--surface-sunk)", flexShrink: 0 }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ height: 12, width: "60%", borderRadius: 6, background: "var(--surface-sunk)" }} />
        <div style={{ height: 10, width: "90%", borderRadius: 6, background: "var(--surface-sunk)" }} />
        <div style={{ height: 10, width: "40%", borderRadius: 6, background: "var(--surface-sunk)" }} />
      </div>
    </div>
  );
}

// ── transcript ───────────────────────────────────────────────────────────────

function Transcript({ c, onDeleted, preview = false }) {
  const [messages, setMessages] = useState(c.messages);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  // Refresh the transcript from the server when the selected conversation
  // changes (the list payload may be slightly stale). Read-only — the inbox
  // never writes messages back.
  useEffect(() => {
    if (preview) { setMessages(c.messages); return; }  // teaser → no message fetch
    let cancelled = false;
    setMessages(c.messages);
    listConversationMessages(c.id)
      .then((d) => {
        if (cancelled) return;
        const arr = asArray(d).filter((m) => m.role !== "system")
          .map((m) => ({
            id: m.id, role: m.role, text: m.content, time: fmtTime(m.created_at),
            rating: m.rating || null, ratingComment: m.rating_comment || "",
            catalogCards: m.catalog_cards || null,
          }));
        if (arr.length) setMessages(arr);
      })
      .catch(() => {});
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id, preview]);

  const doDelete = async () => {
    if (!(await confirm({
      title: "Delete conversation?",
      message: "Its messages are deleted too. This can't be undone.",
      confirmLabel: "Delete",
    }))) return;
    setBusy(true);
    try {
      await deleteConversation(c.id);
      onDeleted(c.id);
    } catch {
      setNotice("Couldn't delete the conversation.");
      setBusy(false);
    }
  };

  return (
    <>
      {/* header */}
      <div style={{
        padding: "12px 20px", borderBottom: "1px solid var(--hairline)",
        background: "var(--surface)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0,
      }}>
        <div style={{ position: "relative" }}>
          <Avatar name={c.name} size={38} radius={11} />
          <div style={{ position: "absolute", right: -3, bottom: -3 }}><ChannelBadge source={c.source} size={15} /></div>
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>{c.name}</span>
          </div>
          <span style={{ fontSize: 12, color: "var(--ink-500)" }}>{c.botName} · {c.tag}</span>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          <button style={iconBtn} onClick={doDelete} disabled={busy} title="Delete conversation"><Trash2 size={15} /></button>
        </div>
      </div>

      {/* messages (read-only transcript) */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 28px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ alignSelf: "center", fontSize: 11, color: "var(--ink-400)", background: "var(--surface-sunk)", padding: "3px 12px", borderRadius: 100 }}>
          Started {fmtStarted(c.createdAt)}
        </div>
        {messages.length === 0 && (
          <div style={{ alignSelf: "center", color: "var(--ink-400)", fontSize: 13, marginTop: 20 }}>No messages in this conversation.</div>
        )}
        {messages.map((m) => <MessageRow key={m.id} m={m} />)}
        {c.needsHuman && c.handoffReason && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "4px 0" }}>
            <div style={{ flex: 1, height: 1, background: "var(--hairline)" }} />
            <span style={{ fontSize: 11, color: "var(--amber)", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <CornerUpRight size={12} /> Handed off: {c.handoffReason}
            </span>
            <div style={{ flex: 1, height: 1, background: "var(--hairline)" }} />
          </div>
        )}
        {notice && (
          <div style={{ alignSelf: "center", fontSize: 12, color: "var(--amber)", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <AlertTriangle size={13} /> {notice}
          </div>
        )}
      </div>
    </>
  );
}

function MessageRow({ m }) {
  const isUser = m.role === "user";
  const isAgent = m.role === "agent";
  const label = isAgent ? "You" : !isUser ? "Kylo AI" : null;

  const bubble = isUser
    ? { background: "var(--accent)", color: "#fff" }
    : isAgent
      ? { background: "var(--accent-50)", color: "var(--ink-900)", border: "1px solid var(--accent)" }
      : { background: "var(--surface)", color: "var(--ink-800)", border: "1px solid var(--hairline)" };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: isUser ? "flex-end" : "flex-start", maxWidth: "76%", alignSelf: isUser ? "flex-end" : "flex-start" }}>
      {label && (
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 0.3, color: "var(--accent)", marginBottom: 4, marginLeft: 2, display: "inline-flex", alignItems: "center", gap: 4 }}>
          {!isAgent && <Sparkles size={10} />} {label}
        </span>
      )}
      <div style={{
        padding: "10px 14px", borderRadius: 16,
        borderBottomRightRadius: isUser ? 5 : 16,
        borderBottomLeftRadius: isUser ? 16 : 5,
        fontSize: 13.5, lineHeight: 1.55,
        whiteSpace: (isUser || isAgent) ? "pre-wrap" : "normal", ...bubble,
      }}>{(isUser || isAgent) ? m.text : <MarkdownText>{m.text}</MarkdownText>}</div>
      {/* Catalog cards the visitor was shown with this reply (read-only). */}
      {!isUser && m.catalogCards?.items?.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          {m.catalogCards.items.map((it, i) => (
            <div key={it.sku || i} style={{
              width: 168, border: "1px solid var(--hairline)", borderRadius: 12,
              background: "var(--surface)", overflow: "hidden",
            }}>
              <div style={{
                height: 64, background: it.color || "var(--surface-sunk)",
                display: "grid", placeItems: "center", overflow: "hidden",
              }}>
                {it.image ? (
                  <img src={it.image} alt={it.title || ""} loading="lazy"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={(e) => { e.currentTarget.style.display = "none"; }} />
                ) : (
                  <span style={{ fontSize: 20, fontWeight: 800, color: "#fff" }}>
                    {String(it.title || "?").charAt(0)}
                  </span>
                )}
              </div>
              <div style={{ padding: "7px 9px 9px" }}>
                <div style={{
                  fontSize: 11.5, fontWeight: 700, color: "var(--ink-900)", lineHeight: 1.3,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {it.title || it.sku}
                </div>
                {it.subtitle && (
                  <div style={{ fontSize: 10.5, color: "var(--ink-500)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {it.subtitle}
                  </div>
                )}
                {it.price && (
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)", marginTop: 2 }}>{it.price}</div>
                )}
                {Array.isArray(it.chips) && it.chips.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginTop: 4 }}>
                    {it.chips.slice(0, 3).map((ch) => (
                      <span key={ch} style={{
                        fontSize: 9.5, fontWeight: 600, padding: "1px 6px", borderRadius: 100,
                        background: "var(--surface-sunk)", color: "var(--ink-500)",
                        border: "1px solid var(--hairline)",
                      }}>{ch}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {m.catalogCards.total_matches > m.catalogCards.items.length && (
            <div style={{ alignSelf: "center", fontSize: 11, color: "var(--ink-400)" }}>
              +{m.catalogCards.total_matches - m.catalogCards.items.length} more matched
            </div>
          )}
        </div>
      )}
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 4, marginRight: isUser ? 2 : 0, marginLeft: isUser ? 0 : 2 }}>
        <span style={{ fontSize: 10, color: "var(--ink-400)" }}>{m.time}</span>
        {m.rating === "up" && (
          <span title="Visitor rated this helpful" style={{ fontSize: 11, fontWeight: 700, color: "var(--green, #16a34a)" }}>👍</span>
        )}
        {m.rating === "down" && (
          <span title="Visitor rated this not helpful" style={{ fontSize: 11, fontWeight: 700, color: "var(--red, #dc2626)" }}>👎</span>
        )}
      </div>
      {m.rating === "down" && m.ratingComment && (
        <div style={{
          marginTop: 4, marginLeft: 2, fontSize: 11.5, fontStyle: "italic", color: "var(--ink-500)",
          background: "var(--surface-sunk)", border: "1px solid var(--hairline)", borderRadius: 8, padding: "5px 9px",
        }}>
          “{m.ratingComment}”
        </div>
      )}
    </div>
  );
}

// ── contact panel ────────────────────────────────────────────────────────────

function ContactPanel({ c }) {
  const rows = [
    c.email && { icon: Mail, label: "Email", value: c.email },
    c.referrer && { icon: Link2, label: "Came from", value: c.referrer },
    { icon: Bot, label: "Agent", value: c.botName, accent: true },
    { icon: UserIcon, label: "Assigned to", value: c.humanActive ? "You" : "Kylo AI" },
    { icon: Clock, label: "Started", value: fmtStarted(c.createdAt) },
  ].filter(Boolean);

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 8, paddingBottom: 18, borderBottom: "1px solid var(--hairline)" }}>
        <Avatar name={c.name} size={64} radius={18} />
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>{c.name}</div>
          <div style={{ fontSize: 12, color: "var(--ink-500)" }}>{c.visitorType}</div>
        </div>
      </div>

      {c.needsHuman && c.handoffReason && (
        <div style={{ padding: "16px 0", borderBottom: "1px solid var(--hairline)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <CornerUpRight size={13} style={{ color: "var(--amber)" }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-800)" }}>Handoff reason</span>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-600)" }}>{c.handoffReason}</p>
        </div>
      )}

      <div style={{ padding: "16px 0", display: "flex", flexDirection: "column", gap: 14 }}>
        {rows.map((r, i) => <MetaRow key={i} icon={r.icon} label={r.label} value={r.value} accent={r.accent} />)}
      </div>
    </div>
  );
}

function MetaRow({ icon: Icon, label, value, accent }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <Icon size={15} style={{ color: "var(--ink-400)", marginTop: 1, flexShrink: 0 }} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.5, color: "var(--ink-400)", textTransform: "uppercase" }}>{label}</div>
        <div style={{ fontSize: 12.5, color: accent ? "var(--accent)" : "var(--ink-700)", fontWeight: accent ? 600 : 500, marginTop: 2, wordBreak: "break-word" }}>{value}</div>
      </div>
    </div>
  );
}

// ── shared button styles ─────────────────────────────────────────────────────

const iconBtn = {
  width: 34, height: 34, borderRadius: 10, border: "1px solid var(--hairline-2)",
  background: "var(--surface)", color: "var(--ink-600)", cursor: "pointer",
  display: "grid", placeItems: "center", flexShrink: 0,
};

const ghostBtn = {
  display: "inline-flex", alignItems: "center", gap: 6,
  padding: "7px 12px", borderRadius: 10, fontSize: 12.5, fontWeight: 600,
  border: "1px solid var(--hairline-2)", background: "var(--surface)",
  color: "var(--ink-700)", cursor: "pointer", whiteSpace: "nowrap",
};

const primaryBtn = {
  display: "inline-flex", alignItems: "center", gap: 6,
  padding: "7px 14px", borderRadius: 10, fontSize: 12.5, fontWeight: 700,
  border: "none", background: "var(--accent)", color: "#fff",
  cursor: "pointer", whiteSpace: "nowrap",
};

// ── empty / first-run state ──────────────────────────────────────────────────

export function ConversationsEmpty() {
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "var(--bg)", fontFamily: "var(--font-sans, system-ui, sans-serif)" }}>
      <div style={{ padding: "20px 28px", borderBottom: "1px solid var(--hairline)", background: "var(--surface)" }}>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--ink-900)" }}>Conversations</h1>
      </div>
      <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 24, position: "relative", overflow: "hidden" }}>
        <div aria-hidden style={{ position: "absolute", width: 520, height: 520, borderRadius: "50%", border: "1px solid var(--hairline)", opacity: 0.7 }} />
        <div aria-hidden style={{ position: "absolute", width: 360, height: 360, borderRadius: "50%", border: "1px solid var(--hairline)", opacity: 0.7 }} />
        <div style={{ position: "relative", textAlign: "center", maxWidth: 460 }}>
          <div style={{ width: 60, height: 60, borderRadius: 16, background: "var(--accent-50)", color: "var(--accent)", display: "grid", placeItems: "center", margin: "0 auto 18px" }}>
            <MessageSquare size={26} />
          </div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--ink-900)" }}>No conversations yet</h2>
          <p style={{ margin: "10px 0 22px", fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-500)" }}>
            When your agent starts chatting with visitors on your website, every conversation lands here — with full transcripts and one-tap human handoff.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <a href="/chatbots/new" style={{ ...primaryBtn, padding: "10px 16px", fontSize: 13, textDecoration: "none" }}><Plus size={15} /> Create an agent</a>
            <a href="/chatbots" style={{ ...ghostBtn, padding: "10px 16px", fontSize: 13, textDecoration: "none" }}><Code2 size={15} /> Get embed code</a>
          </div>
        </div>
      </div>
    </div>
  );
}
