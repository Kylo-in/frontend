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
// are gone — we surface visitor_metadata, handoff_reason and live state
// instead. Agent replies / take-over / hand-back only work on bots whose
// bot_mode is "ai_with_live_chat" (backend returns 403 otherwise), so the
// composer is gated accordingly.
//
// Theme-aware via the app's CSS custom properties (var(--bg), var(--ink-900)…).

import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Search, Globe, Sparkles, UserPlus, RotateCcw, Trash2,
  Phone, Mail, User as UserIcon, Bot, Clock, Send, CornerUpRight,
  MessageSquare, Plus, Code2, RefreshCw, AlertTriangle, Link2,
} from "lucide-react";
import { fetchChatbots } from "../../services/chatbotService";
import MarkdownText from "../../components/ui/MarkdownText";
import {
  listConversationsForBot, listConversationMessages,
  sendAgentReply, takeOverConversation, handBackConversation,
  deleteConversation, markConversationViewed, notifyConversationViewed,
} from "../../services/conversationsService";

// ── helpers ──────────────────────────────────────────────────────────────────

const LIVE_CHAT_MODE = "ai_with_live_chat";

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
    botName: bot?.name || bot?.display_name || "Chatbot",
    botMode: bot?.bot_mode || null,
    name,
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
    updatedAt: conv.updated_at,
    preview: conv.last_message_preview || "No messages yet",
    positiveCount: conv.positive_count || 0,
    negativeCount: conv.negative_count || 0,
    messages: (conv.messages || [])
      .filter((m) => m.role !== "system")
      .map((m) => ({
        id: m.id, role: m.role, text: m.content, time: fmtTime(m.created_at),
        rating: m.rating || null, ratingComment: m.rating_comment || "",
        modelUsed: m.model_used || null, modelTier: m.model_tier || null,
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
const SAMPLE_BOT = { id: "b1", name: "Support Assistant", bot_mode: "ai" };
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

function ChannelBadge({ size = 16 }) {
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

function Pill({ children, bg, color, dot }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 9px", borderRadius: 100,
      fontSize: 11, fontWeight: 600, background: bg, color, whiteSpace: "nowrap",
    }}>
      {dot && <span style={{ width: 5, height: 5, borderRadius: "50%", background: color }} />}
      {children}
    </span>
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
  const [selectedId, setSelectedId] = useState(null);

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
      if (term && !(`${c.name} ${c.preview} ${c.botName}`.toLowerCase().includes(term))) return false;
      return true;
    });
  }, [conversations, tab, search]);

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
    markConversationViewed(selectedId)
      .then(() => notifyConversationViewed())
      .catch(() => {});
  }, [selectedId, preview]);

  // Patch a single conversation in place (after an action).
  const patchConv = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      conversations: s.conversations.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, [setState]);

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
            onPatch={patchConv}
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
        <div style={{ position: "absolute", right: -3, bottom: -3 }}><ChannelBadge size={15} /></div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ink-900)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
          {c.bucket === "needs" && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--amber)", flexShrink: 0 }} />}
          <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--ink-400)", flexShrink: 0 }}>{since(c.updatedAt)}</span>
        </div>
        <p style={{ margin: "2px 0 6px", fontSize: 12, color: "var(--ink-500)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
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

function Transcript({ c, onPatch, onDeleted, preview = false }) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(c.messages);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const isLiveChat = c.botMode === LIVE_CHAT_MODE;

  // Refresh the transcript from the server when the selected conversation
  // changes (the list payload may be slightly stale).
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
            modelUsed: m.model_used || null, modelTier: m.model_tier || null,
          }));
        if (arr.length) setMessages(arr);
      })
      .catch(() => {});
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id, preview]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true); setNotice(null);
    try {
      const res = await sendAgentReply(c.id, text);
      setMessages((m) => [...m, { id: res.id || `tmp-${Date.now()}`, role: "agent", text: res.content || text, time: fmtTime(res.created_at) }]);
      setDraft("");
      onPatch(c.id, { humanActive: true, tag: "You're live", tagTone: "blue", bucket: "needs", preview: text });
    } catch (err) {
      const status = err?.response?.status;
      setNotice(status === 403
        ? "Replies are only allowed on AI + Live chat bots. Switch this bot's mode in its settings."
        : "Couldn't send your reply. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const doTakeOver = async () => {
    setBusy(true); setNotice(null);
    try {
      const res = await takeOverConversation(c.id);
      onPatch(c.id, { humanActive: res.human_active ?? true, tag: "You're live", tagTone: "blue", bucket: "needs" });
    } catch (err) {
      setNotice(err?.response?.status === 403 ? "Take-over is only available on AI + Live chat bots." : "Couldn't take over.");
    } finally { setBusy(false); }
  };

  const doHandBack = async () => {
    setBusy(true); setNotice(null);
    try {
      const res = await handBackConversation(c.id);
      onPatch(c.id, { humanActive: res.human_active ?? false, tag: c.needsHuman ? "Needs you" : "AI handling", tagTone: c.needsHuman ? "amber" : "blue" });
    } catch {
      setNotice("Couldn't hand back to AI.");
    } finally { setBusy(false); }
  };

  const doDelete = async () => {
    if (!window.confirm("Delete this conversation and its messages? This can't be undone.")) return;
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
          <div style={{ position: "absolute", right: -3, bottom: -3 }}><ChannelBadge size={15} /></div>
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>{c.name}</span>
          </div>
          <span style={{ fontSize: 12, color: "var(--ink-500)" }}>{c.botName} · {c.tag}</span>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          {c.bucket === "needs" && !c.humanActive && <Pill bg="var(--amber-50)" color="var(--amber)" dot>Needs you</Pill>}
          {isLiveChat && c.isActive && (
            c.humanActive
              ? <button style={ghostBtn} onClick={doHandBack} disabled={busy}><RotateCcw size={14} /> Hand back to AI</button>
              : <button style={primaryBtn} onClick={doTakeOver} disabled={busy}><UserPlus size={14} /> Take over</button>
          )}
          <button style={iconBtn} onClick={doDelete} disabled={busy} title="Delete conversation"><Trash2 size={15} /></button>
        </div>
      </div>

      {/* messages */}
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
      </div>

      {/* composer */}
      <div style={{ padding: "12px 20px 16px", borderTop: "1px solid var(--hairline)", background: "var(--surface)", flexShrink: 0 }}>
        {notice && (
          <div style={{ marginBottom: 8, fontSize: 12, color: "var(--amber)", display: "flex", alignItems: "center", gap: 6 }}>
            <AlertTriangle size={13} /> {notice}
          </div>
        )}
        {!isLiveChat && (
          <div style={{ marginBottom: 8, fontSize: 12, color: "var(--ink-400)" }}>
            This bot runs in AI-only mode. Enable “AI + Live chat” in the bot's settings to reply as an agent.
          </div>
        )}
        <div style={{
          display: "flex", alignItems: "flex-end", gap: 10,
          border: "1px solid var(--hairline-2)", borderRadius: 14,
          background: "var(--surface-sunk)", padding: "8px 8px 8px 14px",
          opacity: isLiveChat ? 1 : 0.6,
        }}>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            rows={1}
            disabled={!isLiveChat || busy}
            placeholder={isLiveChat ? "Type a reply…  (this pauses the AI for this chat)" : "Live chat is disabled for this bot"}
            style={{
              flex: 1, resize: "none", border: "none", outline: "none", background: "transparent",
              fontSize: 13.5, lineHeight: 1.5, color: "var(--ink-800)", fontFamily: "inherit",
              padding: "6px 0", maxHeight: 120,
            }}
          />
          <button onClick={send} disabled={!isLiveChat || busy || !draft.trim()} style={{
            width: 38, height: 38, borderRadius: 11, border: "none",
            cursor: (!isLiveChat || busy || !draft.trim()) ? "default" : "pointer",
            background: (draft.trim() && isLiveChat && !busy) ? "var(--accent)" : "var(--ink-300)",
            display: "grid", placeItems: "center", flexShrink: 0,
          }}>
            <Send size={16} color="#fff" />
          </button>
        </div>
      </div>
    </>
  );
}

const TIER_LABELS = {
  nano: "Nano AI", standard: "Standard AI", advanced: "Advanced AI",
  premium: "Premium AI", flagship: "Flagship AI",
};

function MessageRow({ m }) {
  const isUser = m.role === "user";
  const isAgent = m.role === "agent";
  const label = isAgent ? "You" : !isUser ? "Kylo AI" : null;
  // AI turns only: show which model/tier produced the reply.
  const showModel = !isUser && !isAgent && m.modelUsed;
  const tierLabel = m.modelTier ? (TIER_LABELS[m.modelTier] || m.modelTier) : null;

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
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 4, marginRight: isUser ? 2 : 0, marginLeft: isUser ? 0 : 2 }}>
        <span style={{ fontSize: 10, color: "var(--ink-400)" }}>{m.time}</span>
        {m.rating === "up" && (
          <span title="Visitor rated this helpful" style={{ fontSize: 11, fontWeight: 700, color: "var(--green, #16a34a)" }}>👍</span>
        )}
        {m.rating === "down" && (
          <span title="Visitor rated this not helpful" style={{ fontSize: 11, fontWeight: 700, color: "var(--red, #dc2626)" }}>👎</span>
        )}
        {showModel && (
          <span
            title={`Model: ${m.modelUsed}${tierLabel ? ` · ${tierLabel}` : ""}`}
            style={{
              fontSize: 9.5, fontWeight: 600, color: "var(--ink-500)",
              background: "var(--surface-sunk)", border: "1px solid var(--hairline)",
              borderRadius: 5, padding: "1px 6px", display: "inline-flex", alignItems: "center", gap: 4,
            }}
          >
            <Sparkles size={9} />
            {m.modelUsed}{tierLabel ? ` · ${tierLabel}` : ""}
          </span>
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
    { icon: Bot, label: "Chatbot", value: c.botName, accent: true },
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
            When your chatbot starts chatting with visitors on your website, every conversation lands here — with full transcripts and one-tap human handoff.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <a href="/chatbots/new" style={{ ...primaryBtn, padding: "10px 16px", fontSize: 13, textDecoration: "none" }}><Plus size={15} /> Create a chatbot</a>
            <a href="/chatbots" style={{ ...ghostBtn, padding: "10px 16px", fontSize: 13, textDecoration: "none" }}><Code2 size={15} /> Get embed code</a>
          </div>
        </div>
      </div>
    </div>
  );
}
