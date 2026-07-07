// src/features/chatbots/create/overview/Overview.jsx
//
// Live-mode landing screen. Replaces the wizard CTA when the bot is trained
// and serving. Shows status, quick stats, a test widget, recent conversations,
// quick actions, and a danger zone.

import React, { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity, Copy, Check, ExternalLink, RefreshCw, Power, KeyRound,
  Trash2, Layers, AlertTriangle,
} from "lucide-react";
import { ChatbotContext } from "@/features/layout/CreateChatbotLayout";
import {
  getChatbotById, getChatbotWebsite, getEmbedConfig,
  toggleEmbed, regenerateEmbedToken, retrainChatbot,
  listConversations, deleteChatbot,
} from "@/services/chatbotService";
import { tokens } from "@/tokens";
import ErrorMessage from "@/components/common/ErrorMessage";
import { TabHeader } from "../../_shared";
import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";
import PreviewChat from "./PreviewChat";

const _primary = tokens.primary;

const formatRelative = (iso) => {
  if (!iso) return "—";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
  return `${Math.round(diff / 86400)}d ago`;
};

const Card = ({ children, style = {} }) => (
  <div style={{
    backgroundColor: "#fff", border: "1px solid #EAECF0", borderRadius: 14,
    boxShadow: "0 1px 3px rgba(0,0,0,0.04)", ...style,
  }}>{children}</div>
);

const StatCard = ({ icon: Icon, label, value, sub }) => (
  <Card style={{ padding: 16 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#64748B", marginBottom: 8 }}>
      <Icon size={14} />
      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</span>
    </div>
    <div style={{ fontSize: 24, fontWeight: 800, color: "#0F172A", lineHeight: 1.1 }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 6 }}>{sub}</div>}
  </Card>
);

export default function Overview() {
  const navigate = useNavigate();
  const ctx = useContext(ChatbotContext) || {};
  const { chatbotId, mode, meta, refreshMode } = ctx;

  const [chatbot, setChatbot] = useState(null);
  const [website, setWebsite] = useState(null);
  const [embed, setEmbed] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [_copiedToken, setCopiedToken] = useState(false);
  const [busy, setBusy] = useState({ toggle: false, regen: false, retrain: false, delete: false });
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Page-level fetch states (style guide §6, §7)
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetchAll = useCallback(async () => {
    if (!chatbotId) return;
    setLoading(true);
    setError(null);

    try {
      // Critical: chatbot record must load — anything else is optional widget data
      const c = await getChatbotById(chatbotId);
      const [w, e, cv] = await Promise.all([
        getChatbotWebsite(chatbotId).catch(() => []),
        getEmbedConfig(chatbotId).catch(() => null),
        listConversations(chatbotId).catch(() => []),
      ]);
      setChatbot(c);
      setWebsite(Array.isArray(w) && w.length > 0 ? w[0] : null);
      setEmbed(e);
      const list = Array.isArray(cv) ? cv : (cv?.results || []);
      setConversations(list.slice(0, 5));
    } catch {
      setError("Failed to load chatbot overview. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [chatbotId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const embedToken = embed?.chatbot?.embed_token;
  const isEnabled  = embed?.chatbot?.is_embed_enabled ?? meta?.isEmbedEnabled ?? false;
  const pages      = website?.embedded_pages_count ?? website?.progress_total ?? 0;
  const baseUrl    = website?.base_url;

  const _handleCopyToken = () => {
    if (!embedToken) return;
    navigator.clipboard.writeText(embedToken);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 1500);
  };

  const handleToggleEnabled = async () => {
    if (!chatbotId) return;
    setBusy(b => ({ ...b, toggle: true }));
    try {
      await toggleEmbed(chatbotId, !isEnabled);
      await Promise.all([fetchAll(), refreshMode?.()]);
    } finally { setBusy(b => ({ ...b, toggle: false })); }
  };

  const handleRegenerate = async () => {
    if (!chatbotId) return;
    if (!(await confirm({
      title: "Regenerate token?",
      message: "Existing widget installs will stop working until you update the embed code.",
      confirmLabel: "Regenerate",
    }))) return;
    setBusy(b => ({ ...b, regen: true }));
    try {
      await regenerateEmbedToken(chatbotId);
      await fetchAll();
    } finally { setBusy(b => ({ ...b, regen: false })); }
  };

  const handleRetrain = async () => {
    if (!chatbotId) return;
    setBusy(b => ({ ...b, retrain: true }));
    try {
      await retrainChatbot(chatbotId);
      toast.success("Re-training started.");
      await Promise.all([fetchAll(), refreshMode?.()]);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to start re-training.");
    } finally { setBusy(b => ({ ...b, retrain: false })); }
  };

  const handleDelete = async () => {
    if (!chatbotId) return;
    setBusy(b => ({ ...b, delete: true }));
    try {
      await deleteChatbot(chatbotId);
      toast.success("Chatbot deleted.");
      navigate("/chatbots");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to delete chatbot.");
      setBusy(b => ({ ...b, delete: false }));
    }
  };

  const isTraining = !!meta?.isTrainingNow;

  if (error) return <ErrorMessage message={error} onRetry={fetchAll} />;
  if (loading && !chatbot) {
    return (
      <div style={{ padding: 24, color: "#64748B", fontSize: 14 }}>
        Loading overview…
      </div>
    );
  }

  return (
    <div>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>

      {/* Shared header — keeps Overview in the same visual frame as
          every other tab. Pinned via TabHeader's `sticky` prop so it
          stays visible while the dashboard below scrolls. */}
      <TabHeader
        title={chatbot?.display_name || chatbot?.name || "Overview"}
        subtitle={
          mode === "disabled"
            ? "Currently disabled — re-enable it below."
            : isTraining
              ? "Live · re-training in the background."
              : "Live and answering visitors."
        }
        sticky
      />


      {/* ── Publish status bar ─────────────────────────────────────────── */}
      {(() => {
        // Derive visual state
        const isDraft    = mode === "draft";
        const isLive     = mode === "live";
        const isPaused   = mode === "disabled";

        const statusCfg = isDraft
          ? { dot: "#94A3B8", bg: "#F8FAFC", border: "#E2E8F0", badge: "#F1F5F9", badgeText: "#475569", badgeLabel: "Draft",  desc: "Not published yet. Finish setup and publish to make your agent accessible." }
          : isLive
            ? { dot: "#10B981", bg: "#F0FDF4", border: "#BBF7D0", badge: "#ECFDF5", badgeText: "#065F46", badgeLabel: "Live",   desc: isTraining ? "Re-training in the background — widget keeps answering with current data." : "Your agent is live and answering visitors." }
            : { dot: "#F59E0B", bg: "#FFFBEB", border: "#FDE68A", badge: "#FEF3C7", badgeText: "#92400E", badgeLabel: "Paused", desc: "Widget is paused. Visitors won't see the chat bubble until you republish." };

        const actionLabel = isDraft ? "Publish" : isLive ? "Unpublish" : "Republish";
        const actionStyle = {
          display: "inline-flex", alignItems: "center", gap: 7,
          padding: "9px 18px", borderRadius: 9, border: "none",
          fontSize: 13, fontWeight: 700, cursor: busy.toggle ? "not-allowed" : "pointer",
          transition: "opacity 150ms, transform 120ms",
          opacity: busy.toggle ? 0.6 : 1,
          ...(isDraft || isPaused
            ? { background: "linear-gradient(135deg, #6366F1, #4F46E5)", color: "#fff", boxShadow: "0 2px 8px rgba(99,102,241,0.30)" }
            : { background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }),
        };

        return (
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 16, flexWrap: "wrap",
            padding: "14px 20px", marginBottom: 16, borderRadius: 14,
            background: statusCfg.bg, border: `1.5px solid ${statusCfg.border}`,
            boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
          }}>
            {/* Left: badge + description */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
              <span style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "4px 12px", borderRadius: 99,
                background: statusCfg.badge, color: statusCfg.badgeText,
                fontSize: 11, fontWeight: 800, letterSpacing: "0.05em", flexShrink: 0,
              }}>
                <span style={{
                  width: 7, height: 7, borderRadius: "50%",
                  background: statusCfg.dot,
                  animation: isTraining ? "pulse 1.5s ease-in-out infinite" : undefined,
                }} />
                {statusCfg.badgeLabel}
              </span>
              <span style={{ fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
                {statusCfg.desc}
              </span>
            </div>

            {/* Right: action + embed code link */}
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
              {!isDraft && (
                <button onClick={() => navigate(`/chatbots/${chatbotId}/embed`)} style={btnSecondary}>
                  <ExternalLink size={13} /> Embed code
                </button>
              )}
              <button
                onClick={handleToggleEnabled}
                disabled={busy.toggle}
                style={actionStyle}
              >
                <Power size={14} />
                {busy.toggle ? "Saving…" : actionLabel}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Stats — only render metrics with real data. We used to render
          "Messages this month" and "Avg resolution" as `—` placeholders
          with "Wire up usage tracker" copy; on a fresh account that read
          as broken software. Wiring those is tracked separately;
          meanwhile we keep the real stats only and the grid auto-fills
          to fewer columns. */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 16 }}>
        <StatCard
          icon={Activity}
          label="Conversations (7d)"
          value={conversations.length || "—"}
          sub={conversations.length ? "Recent traffic" : "No conversations yet"}
        />
        <StatCard
          icon={Layers}
          label="Indexed pages"
          value={pages || "—"}
          sub={baseUrl || "No source"}
        />
      </div>

      {/* Test bot + Recent conversations */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 14, marginBottom: 16 }} className="overview-split">
        <Card style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Test your agent</h3>
              <p style={{ margin: 0, fontSize: 12, color: "#94A3B8" }}>Send a message to see how it responds.</p>
            </div>
          </div>
          <div style={{ height: 380 }}>
            <PreviewChat
              chatbotId={chatbotId}
              botName={chatbot?.display_name || chatbot?.name || "AI agent"}
            />
          </div>
        </Card>

        <Card style={{ padding: 0 }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Recent conversations</h3>
            <span style={{ fontSize: 11, color: "#94A3B8" }}>{conversations.length} shown</span>
          </div>
          <div>
            {conversations.length === 0 && (
              <div style={{ padding: 28, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>
                No conversations yet. Once visitors chat, you'll see them here.
              </div>
            )}
            {conversations.map((c) => (
              <div key={c.id} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "12px 18px", borderBottom: "1px solid #F1F5F9",
              }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#0F172A", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {c.title || c.last_message_preview || "Untitled conversation"}
                  </p>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "#94A3B8" }}>
                    {c.message_count ?? 0} message{(c.message_count ?? 0) === 1 ? "" : "s"} · {formatRelative(c.updated_at || c.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick actions */}
      <Card style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Quick actions</h3>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#94A3B8" }}>
              Re-training runs in the background — your widget keeps answering with the current data until the new index is ready.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={handleRetrain} disabled={busy.retrain || isTraining} style={btnSecondary}>
              <RefreshCw size={14} className={busy.retrain || isTraining ? "spin" : ""} /> {isTraining ? "Re-training…" : "Re-train"}
            </button>
            <button onClick={handleRegenerate} disabled={busy.regen} style={btnSecondary}>
              <KeyRound size={14} /> Regenerate token
            </button>
          </div>
        </div>
      </Card>

      {/* Danger zone */}
      <Card style={{ padding: 16, borderColor: "#FECACA", backgroundColor: "#FEF2F2" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AlertTriangle size={18} color="#DC2626" />
            <div>
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#7F1D1D" }}>Delete this agent</h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#991B1B" }}>
                Removes the assistant, its knowledge base, and all conversation history. This can't be undone.
              </p>
            </div>
          </div>
          {confirmDelete ? (
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setConfirmDelete(false)} style={btnSecondary}>Cancel</button>
              <button onClick={handleDelete} disabled={busy.delete} style={{
                ...btnSecondary,
                backgroundColor: "#DC2626", color: "#fff", border: "1px solid #DC2626",
              }}>
                <Trash2 size={14} /> {busy.delete ? "Deleting…" : "Delete forever"}
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmDelete(true)} style={{
              ...btnSecondary,
              backgroundColor: "#fff", color: "#DC2626", border: "1px solid #FECACA",
            }}>
              <Trash2 size={14} /> Delete chatbot
            </button>
          )}
        </div>
      </Card>

      <style>{`
        .spin { animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 900px) {
          .overview-split { grid-template-columns: minmax(0, 1fr) !important; }
        }
      `}</style>
    </div>
  );
}

const btnSecondary = {
  display: "inline-flex", alignItems: "center", gap: 6,
  padding: "8px 12px", borderRadius: 8,
  border: "1px solid #E2E8F0", backgroundColor: "#fff",
  fontSize: 13, fontWeight: 600, color: "#334155", cursor: "pointer",
  whiteSpace: "nowrap",
};
