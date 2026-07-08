// src/features/library/LibraryPage.jsx
//
// Workspace Library — every trained knowledge source in the account, with
// which agents use it. Sources are account-owned; agents ATTACH them
// ("train once, use everywhere"). Attaching/detaching happens in each bot's
// Knowledge tab; this page owns add / refresh / delete and the quota gauge.

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Globe, FileText, Type, MoreHorizontal, RefreshCw, Trash2, Plus,
  Loader2, LibraryBig, X, AlertTriangle,
} from "lucide-react";
import { toast } from "@/lib/toast";
import {
  listLibrary, deleteKnowledgeSource, recrawlKnowledgeSource,
} from "@/services/sourcesService";

const TYPE_META = {
  website:  { icon: Globe,    tint: "var(--accent-50)",  color: "var(--accent)",  label: "Website" },
  document: { icon: FileText, tint: "rgba(124,58,237,0.10)", color: "#7C3AED", label: "Document" },
  text:     { icon: Type,     tint: "rgba(217,119,6,0.12)",  color: "#B45309", label: "Text snippet" },
};

function statusOf(s) {
  if (s.is_processing) return { label: "Training…", color: "#0D7FFF", bg: "rgba(13,127,255,0.14)", spin: true };
  if (s.error_message && !s.is_indexed) return { label: "Failed", color: "#EF4444", bg: "rgba(239,68,68,0.14)" };
  if (s.error_message) return { label: "Failed", color: "#EF4444", bg: "rgba(239,68,68,0.14)" };
  if (s.is_indexed) return { label: "Trained", color: "#10B981", bg: "rgba(16,185,129,0.14)" };
  return { label: "Pending", color: "var(--ink-500)", bg: "var(--surface-sunk)" };
}

const fmtChars = (n) => {
  if (n == null) return null;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M characters`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K characters`;
  return `${n} characters`;
};

const since = (iso) => {
  if (!iso) return "—";
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 90) return "just now";
  if (d < 3600) return `${Math.round(d / 60)} min ago`;
  if (d < 86400 * 1.5) return `${Math.round(d / 3600)} hours ago`;
  return `${Math.round(d / 86400)} days ago`;
};

function QuotaGauge({ quota, count }) {
  if (!quota) return null;
  const { used, limit } = quota;
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div style={{
      border: "1px solid var(--hairline)", borderRadius: 14,
      background: "var(--surface)", padding: "14px 18px", marginBottom: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 13.5, fontWeight: 800, color: "var(--ink-900)" }}>Knowledge quota</span>
        <span style={{
          fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99,
          background: "var(--accent-50)", color: "var(--accent)",
        }}>Account-wide</span>
        <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--ink-500)" }}>
          {limit
            ? `${fmtChars(used)} / ${fmtChars(limit).replace(" characters", "")} characters · counted once, shared across all agents`
            : `${fmtChars(used)} · unlimited plan`}
        </span>
      </div>
      <div style={{ height: 7, borderRadius: 99, background: "var(--surface-sunk)", overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, background: "var(--accent)" }} />
      </div>
      <div style={{ fontSize: 11.5, color: "var(--ink-400)", marginTop: 6 }}>
        {limit ? `${pct}% used · ` : ""}{count} source{count === 1 ? "" : "s"} · characters deduplicated across all agents
      </div>
    </div>
  );
}

// "Add source" — training flows (crawl / upload / paste) live in each
// agent's Knowledge tab, and everything trained there lands in the Library
// automatically. This menu deep-links to the right tab instead of
// duplicating the whole discovery/upload pipeline here (v1 decision).
function AddSourceMenu({ navigate }) {
  const [open, setOpen] = useState(false);
  const [bots, setBots] = useState(null);

  useEffect(() => {
    if (!open || bots !== null) return;
    import("@/services/chatbotService")
      .then(({ fetchChatbots }) => fetchChatbots())
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.results || data?.chatbots || [];
        setBots(list);
      })
      .catch(() => setBots([]));
  }, [open, bots]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  return (
    <span style={{ position: "relative", flexShrink: 0 }}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        style={{
          display: "inline-flex", alignItems: "center", gap: 7,
          border: "none", background: "var(--accent)", color: "#fff",
          borderRadius: 11, padding: "10px 16px", fontSize: 13.5, fontWeight: 700,
          fontFamily: "inherit", cursor: "pointer",
        }}
      >
        <Plus size={15} /> Add source
      </button>
      {open && (
        <div style={{
          position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 30,
          width: 260, background: "var(--surface)", borderRadius: 12,
          border: "1px solid var(--hairline)", boxShadow: "0 12px 32px rgba(0,0,0,0.14)",
          padding: 6,
        }}>
          <div style={{ padding: "7px 10px 5px", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ink-400)" }}>
            Train via an agent's Knowledge tab
          </div>
          <div style={{ padding: "0 10px 7px", fontSize: 11.5, color: "var(--ink-500)", lineHeight: 1.45 }}>
            New sources land in the Library automatically and can be attached to every agent.
          </div>
          {bots === null ? (
            <div style={{ display: "grid", placeItems: "center", padding: 14 }}>
              <Loader2 size={15} style={{ color: "var(--ink-400)", animation: "lib-spin 1.2s linear infinite" }} />
            </div>
          ) : bots.length === 0 ? (
            <button type="button" onClick={() => navigate("/chatbots")} style={{
              display: "block", width: "100%", padding: "9px 10px", border: "none",
              borderRadius: 8, background: "transparent", cursor: "pointer", textAlign: "left",
              fontSize: 13, fontWeight: 700, fontFamily: "inherit", color: "var(--accent)",
            }}>Create your first agent →</button>
          ) : (
            bots.map((b) => (
              <button
                key={b.id} type="button"
                onClick={() => navigate(`/chatbots/${b.id}/sources`)}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-sunk)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                style={{
                  display: "block", width: "100%", padding: "9px 10px", border: "none",
                  borderRadius: 8, background: "transparent", cursor: "pointer", textAlign: "left",
                  fontSize: 13, fontWeight: 600, fontFamily: "inherit", color: "var(--ink-800)",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}
              >
                {b.name || b.display_name || "Untitled agent"}
              </button>
            ))
          )}
        </div>
      )}
    </span>
  );
}

function RowMenu({ canRefresh, onRefresh, onDelete }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);
  return (
    <span style={{ position: "relative" }}>
      <button
        type="button" aria-label="Source actions"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        style={{ border: "none", background: "transparent", cursor: "pointer", padding: 6, borderRadius: 7, color: "var(--ink-400)", lineHeight: 0 }}
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div style={{
          position: "absolute", right: 0, top: "calc(100% + 4px)", zIndex: 20,
          minWidth: 150, background: "var(--surface)", borderRadius: 10,
          border: "1px solid var(--hairline)", boxShadow: "0 10px 30px rgba(0,0,0,0.12)", overflow: "hidden",
        }}>
          {canRefresh && (
            <button type="button" onClick={onRefresh} style={menuItem(false)}>
              <RefreshCw size={13} /> Refresh
            </button>
          )}
          <button type="button" onClick={onDelete} style={menuItem(true)}>
            <Trash2 size={13} /> Delete
          </button>
        </div>
      )}
    </span>
  );
}

const menuItem = (danger) => ({
  display: "flex", alignItems: "center", gap: 8, width: "100%",
  padding: "8px 12px", border: "none", background: "transparent",
  fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer",
  color: danger ? "var(--red, #dc2626)" : "var(--ink-800)", textAlign: "left",
});

// Delete confirmation — the ATTACHED variant is blocking: it names the
// agents and requires an explicit checkbox, because deleting a shared
// source silently breaks every agent answering from it.
function DeleteModal({ source, onConfirm, onClose }) {
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const used = source.used_by || [];
  const attached = used.length > 0;
  const names = used.map((a) => a.name);
  const nameList = names.length <= 2
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 100, display: "grid", placeItems: "center",
        background: "rgba(15,23,42,0.45)",
      }}
    >
      <div role="dialog" aria-modal="true" style={{
        width: 440, maxWidth: "92vw", background: "var(--surface)", borderRadius: 18,
        border: "1px solid var(--hairline)", padding: 22, boxShadow: "0 24px 60px rgba(0,0,0,0.25)",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 11, flexShrink: 0,
            background: "rgba(239,68,68,0.12)", display: "grid", placeItems: "center",
          }}>
            <AlertTriangle size={18} style={{ color: "#EF4444" }} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)" }}>
              Delete “{source.title}”?
            </div>
            <div style={{ fontSize: 13, color: "var(--ink-600, var(--ink-500))", marginTop: 6, lineHeight: 1.55 }}>
              {attached ? (
                <>Used by <strong>{nameList}</strong> — {used.length === 1 ? "this agent" : "these agents"} will
                stop answering from this content. The trained data is removed for good.</>
              ) : (
                <>Its content is removed from your Library. This can’t be undone.</>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--ink-400)", padding: 4 }}>
            <X size={16} />
          </button>
        </div>

        {attached && (
          <label style={{
            display: "flex", alignItems: "center", gap: 9, marginTop: 14,
            padding: "10px 12px", borderRadius: 10, background: "var(--surface-sunk)",
            fontSize: 12.5, fontWeight: 600, color: "var(--ink-800)", cursor: "pointer",
          }}>
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
            I understand {used.length === 1 ? "this agent" : "these agents"} will lose this knowledge
          </label>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
          <button type="button" onClick={onClose} style={{
            flex: 1, padding: "10px 0", borderRadius: 11, cursor: "pointer",
            border: "1px solid var(--hairline)", background: "var(--surface)",
            fontSize: 13.5, fontWeight: 700, fontFamily: "inherit", color: "var(--ink-800)",
          }}>Cancel</button>
          <button
            type="button" disabled={(attached && !ack) || busy}
            onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}
            style={{
              flex: 1, padding: "10px 0", borderRadius: 11,
              border: "none", background: "#EF4444", color: "#fff",
              fontSize: 13.5, fontWeight: 700, fontFamily: "inherit",
              cursor: (attached && !ack) || busy ? "not-allowed" : "pointer",
              opacity: (attached && !ack) || busy ? 0.55 : 1,
            }}
          >{busy ? "Deleting…" : "Delete source"}</button>
        </div>
      </div>
    </div>
  );
}

function SourceRow({ s, onRefresh, onDelete }) {
  const meta = TYPE_META[s.source_type] || TYPE_META.text;
  const Icon = meta.icon;
  const st = statusOf(s);
  const used = s.used_by || [];
  const secondary = [
    s.url || (s.source_type === "text" ? "Pasted snippet" : null),
    s.pages != null ? `${s.pages} pages` : fmtChars(s.characters),
    `Refreshed ${since(s.updated_at)}`,
  ].filter(Boolean).join(" · ");

  return (
    <div style={{
      border: "1px solid var(--hairline)", borderRadius: 13,
      background: "var(--surface)", padding: "13px 16px",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 38, height: 38, borderRadius: 11, flexShrink: 0,
          background: meta.tint, display: "grid", placeItems: "center",
        }}>
          <Icon size={17} style={{ color: meta.color }} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 340 }}>
              {s.title}
            </span>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700,
              color: st.color, background: st.bg, borderRadius: 99, padding: "3px 9px",
            }}>
              {st.spin
                ? <Loader2 size={10} style={{ animation: "lib-spin 1.2s linear infinite" }} />
                : <span style={{ width: 5, height: 5, borderRadius: "50%", background: st.color }} />}
              {st.label}
            </span>
            {used.length > 0 ? (
              <span
                title={used.map((a) => a.name).join(", ")}
                style={{
                  fontSize: 11.5, fontWeight: 700, padding: "3px 9px", borderRadius: 99,
                  background: "var(--accent-50)", color: "var(--accent)",
                }}
              >
                Used by {used.length} agent{used.length === 1 ? "" : "s"}
              </span>
            ) : (
              <span style={{
                fontSize: 11.5, fontWeight: 600, padding: "3px 9px", borderRadius: 99,
                background: "var(--surface-sunk)", color: "var(--ink-400)",
              }}>Not attached</span>
            )}
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-500)", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {secondary}
          </div>
        </div>
        <RowMenu
          canRefresh={s.source_type === "website"}
          onRefresh={() => onRefresh(s)}
          onDelete={() => onDelete(s)}
        />
      </div>
      {st.label === "Failed" && s.error_message && (
        <div style={{
          marginTop: 10, marginLeft: 50, padding: "9px 12px", borderRadius: 10,
          background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.25)",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink-900)" }}>
              Refresh failed — previous content is still being served.
            </div>
            <div style={{ fontSize: 11.5, color: "var(--ink-500)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {s.error_message}
            </div>
          </div>
          {s.source_type === "website" && (
            <button type="button" onClick={() => onRefresh(s)} style={{
              display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0,
              border: "1px solid rgba(239,68,68,0.4)", background: "var(--surface)",
              color: "#EF4444", borderRadius: 9, padding: "6px 12px",
              fontSize: 12, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
            }}>
              <RefreshCw size={12} /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function LibraryPage() {
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, sources: [], quota: null });
  const [deleting, setDeleting] = useState(null);

  const load = async () => {
    try {
      const r = await import("@/services/apiClient").then(({ default: api }) =>
        api.get("/knowledgebase/knowledge-sources/library/"));
      setState({ loading: false, sources: r.data?.sources || [], quota: r.data?.quota || null });
    } catch {
      setState((s) => ({ ...s, loading: false }));
      toast.error("Couldn't load your Library.");
    }
  };

  useEffect(() => {
    load();
    // Poll while anything is training so status chips stay live.
    const t = setInterval(() => {
      setState((s) => {
        if (s.sources.some((x) => x.is_processing)) load();
        return s;
      });
    }, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = async (s) => {
    try {
      await recrawlKnowledgeSource(s.id);
      const n = (s.used_by || []).length;
      toast.success(n > 0 ? `Refresh started — ${n} agent${n === 1 ? "" : "s"} will update.` : "Refresh started.");
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't start the refresh.");
    }
  };

  const doDelete = async () => {
    try {
      await deleteKnowledgeSource(deleting.id);
      toast.success("Source deleted.");
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't delete the source.");
    }
  };

  const { loading, sources, quota } = state;

  return (
    <div style={{
      height: "100%", overflowY: "auto", background: "var(--bg)",
      color: "var(--ink-800)", fontFamily: "var(--font-sans, system-ui, sans-serif)",
    }}>
      <style>{`@keyframes lib-spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 28px 48px" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 18 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--ink-900)", margin: 0 }}>Library</h1>
            <p style={{ fontSize: 13, color: "var(--ink-500)", margin: "5px 0 0" }}>
              Sources your agents answer from — train once, use in every agent.
            </p>
          </div>
          <AddSourceMenu navigate={navigate} />
        </div>

        <QuotaGauge quota={quota} count={sources.length} />

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ height: 66, borderRadius: 13, background: "var(--surface-sunk)" }} />
            ))}
          </div>
        ) : sources.length === 0 ? (
          <div style={{
            border: "1px dashed var(--hairline-2)", borderRadius: 16, padding: "56px 24px",
            textAlign: "center", background: "var(--surface)",
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16, background: "var(--accent-50)",
              display: "grid", placeItems: "center", margin: "0 auto 14px",
            }}>
              <LibraryBig size={26} style={{ color: "var(--accent)" }} />
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)", marginBottom: 4 }}>
              Sources you train are reusable across every agent
            </div>
            <div style={{ fontSize: 13, color: "var(--ink-500)", marginBottom: 18 }}>
              Crawl your website once — every agent you create can answer from it.
              Add sources from any agent’s Knowledge tab; they land here automatically.
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {sources.map((s) => (
              <SourceRow key={s.id} s={s} onRefresh={refresh} onDelete={setDeleting} />
            ))}
          </div>
        )}
      </div>

      {deleting && (
        <DeleteModal source={deleting} onConfirm={doDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
