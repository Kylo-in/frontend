// src/features/chatbots/create/sources/ChatbotSources.jsx
//
// Per-chatbot knowledge source manager. Lists every KnowledgeSource
// attached to the bot, polls in-flight ones, and lets the owner add a
// website crawl, upload a document, or paste a text snippet.
//
// Layout (matches the approved design):
//
//   ┌─────────────────────────────────────────────────────────────────┐
//   │ Knowledge                              [ All ][Sites][Docs][Txt]│
//   │ 4 sources · 5.7k active words                                   │
//   ├─────────────────────────────────────────────────────────────────┤
//   │ ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
//   │ │ 🌐 Crawl a   │  │ 📄 Upload    │  │ T  Paste     │            │
//   │ │   website    │  │   documents  │  │    text      │            │
//   │ └──────────────┘  └──────────────┘  └──────────────┘            │
//   │                                                                 │
//   │ ┌─ SOURCE ──────────────────────────────────── STATUS ────────┐│
//   │ │ 🌐 sunrisedental.in                          • Ready        ││
//   │ │ 📄 Treatment-price-list.pdf                  • Ready        ││
//   │ │ 🌐 sunrisedental.in/blog                     ⟳ Crawling     ││
//   │ │ T  Clinic timings & holidays                 • Ready        ││
//   │ └────────────────────────────────────────────────────────────────│
//   └─────────────────────────────────────────────────────────────────┘
//
// Empty state replaces the table with a centred hero card and the three
// launcher cards inset inside it.
//
// All active-state styling routes through the theme-aware `--accent-50` /
// `--accent` tokens so the tab looks right in both light and dark themes
// (same approach the Behaviour tab uses).

import React, { useContext, useMemo, useState } from "react";
import {
  Globe, FileText, RefreshCw, Trash2,
  CheckCircle2, Pause, Database,
  Type, Loader2, LibraryBig,
} from "lucide-react";

import { TabHeader, TabBody, SectionCard } from "../../_shared";
import { ChatbotContext } from "@/features/layout/CreateChatbotLayout";
import { tokens } from "@/tokens";

import useChatbotSources from "./hooks/useChatbotSources";
import AddSourceModal from "./components/AddSourceModal";
import ReusePickerModal from "./components/ReusePickerModal";
import { confirm } from "@/lib/confirm";
import { toast } from "@/lib/toast";

const primary = tokens.primary;

// Theme-aware tint vars — same plumbing as the Behaviour tab so every
// "selected" state across the chatbot edit flow uses one visual language.
const TINT_BG     = "var(--accent-50, " + primary[50]  + ")";
const TINT_TEXT   = "var(--accent, "    + primary[800] + ")";
const TINT_BORDER = "var(--accent, "    + primary[500] + ")";

// ── Visual maps ──────────────────────────────────────────────────────────

// `source_type` drives the row icon and the launcher card glyph. Text is
// a forward-looking entry: the backend doesn't return `text` sources yet
// but the design carves out a tab for them so users can see the slot.
const TYPE_META = {
  website:  { icon: Globe,    label: "Website"  },
  document: { icon: FileText, label: "Document" },
  text:     { icon: Type,     label: "Text"     },
};

function deriveStatus(source) {
  if (!source.is_active) return "paused";
  if (source.error_message) return "error";
  if (source.is_processing) return "processing";
  if (source.is_indexed) return "ready";
  return "pending";
}

// Status badge palette — uses semantic tokens where available so light /
// dark themes both render readable pills. Bg uses tinted variants so the
// pill reads as colour-tinted plate rather than a solid block of colour.
const STATUS_META = {
  ready: {
    label: "Ready",
    color: tokens.success?.DEFAULT || "#10B981",
    bg:    "rgba(16,185,129,0.14)",
    dot:   true,
  },
  processing: {
    label: "Processing",
    color: tokens.info?.DEFAULT || "#0D7FFF",
    bg:    "rgba(13,127,255,0.14)",
    spin:  true,
  },
  pending: {
    label: "Pending",
    color: "var(--ink-500, #6B7280)",
    bg:    "var(--surface-sunk, #F3F4F6)",
    dot:   true,
  },
  error: {
    label: "Error",
    color: tokens.error?.DEFAULT || "#EF4444",
    bg:    "rgba(239,68,68,0.14)",
    dot:   true,
  },
  paused: {
    label: "Paused",
    color: "var(--ink-500, #6B7280)",
    bg:    "var(--surface-sunk, #F3F4F6)",
    dot:   true,
  },
};

function StatusBadge({ source }) {
  const status = deriveStatus(source);
  const m = STATUS_META[status];
  // "Processing" reads differently depending on source type — websites
  // are *crawling*, docs are *indexing*. Same visual treatment, just a
  // friendlier verb on the label.
  const label = status === "processing"
    ? (source.source_type === "website" ? "Crawling" : "Indexing")
    : m.label;
  return (
    <span
      title={source.error_message || undefined}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        fontSize: 12, fontWeight: 600, color: m.color,
        background: m.bg, borderRadius: 99, padding: "4px 10px 4px 8px",
      }}
    >
      {m.spin ? (
        <Loader2 size={11} style={{ animation: "src-spin 1.2s linear infinite" }} />
      ) : (
        <span style={{
          width: 6, height: 6, borderRadius: "50%", background: m.color,
          display: "inline-block",
        }} />
      )}
      {label}
    </span>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────
function sourceDisplayName(s) {
  if (s.source_type === "website") {
    return s.title || s.website_crawl?.base_url || "Untitled website";
  }
  if (s.source_type === "text") {
    return s.title || "Untitled snippet";
  }
  return s.title || s.document?.file_name || "Untitled document";
}

function sourceDetailLine(s) {
  const updated = `updated ${timeAgo(s.updated_at)}`;
  if (s.source_type === "website") {
    const c = s.website_crawl;
    const pages = c?.pages_crawled ?? 0;
    const words = formatWordCount(s.total_content_size);
    return `${pages} page${pages === 1 ? "" : "s"} · ${words} words · ${updated}`;
  }
  if (s.source_type === "text") {
    const words = formatWordCount(s.total_content_size);
    return `Text snippet · ${words} words · ${updated}`;
  }
  const d = s.document;
  const ext = (d?.file_type || "").toUpperCase() || "FILE";
  const words = formatWordCount(s.total_content_size);
  return `${ext} · ${words} words · ${updated}`;
}

function timeAgo(iso) {
  if (!iso) return "—";
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60)   return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} min${Math.floor(sec / 60) === 1 ? "" : "s"} ago`;
  if (sec < 86400) {
    const h = Math.floor(sec / 3600);
    return `${h} hour${h === 1 ? "" : "s"} ago`;
  }
  const d = Math.floor(sec / 86400);
  if (d < 7)  return `${d} day${d === 1 ? "" : "s"} ago`;
  if (d < 30) return `${Math.floor(d / 7)} week${Math.floor(d / 7) === 1 ? "" : "s"} ago`;
  return `${Math.floor(d / 30)} month${Math.floor(d / 30) === 1 ? "" : "s"} ago`;
}

function formatWordCount(n) {
  const v = Number(n) || 0;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

// ── Filter pill group ────────────────────────────────────────────────────
const FILTERS = [
  { value: "all",      label: "All"   },
  { value: "website",  label: "Sites" },
  { value: "document", label: "Docs"  },
  { value: "text",     label: "Text"  },
];

function FilterTabs({ value, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label="Filter sources by type"
      style={{
        display: "inline-flex", gap: 4,
        padding: 4,
        borderRadius: 10,
        background: "var(--surface)",
        border: "1px solid var(--hairline)",
      }}
    >
      {FILTERS.map((f) => {
        const active = value === f.value;
        return (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(f.value)}
            style={{
              padding: "6px 14px",
              borderRadius: 7,
              border: `1px solid ${active ? TINT_BORDER : "transparent"}`,
              background: active ? TINT_BG : "transparent",
              color: active ? TINT_TEXT : "var(--ink-600, #475569)",
              fontSize: 13, fontWeight: active ? 700 : 500,
              cursor: "pointer",
              outline: "none",
              transition: "background 120ms ease, border-color 120ms ease, color 120ms ease",
            }}
          >
            {f.label}
          </button>
        );
      })}
    </div>
  );
}

// ── Launcher cards (used in both empty state and at the top of the list) ─
function SourceTypeCard({ icon: Icon, title, sub, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      style={{
        flex: 1, minWidth: 0,
        display: "flex", flexDirection: "column", alignItems: "flex-start",
        textAlign: "left", gap: 12,
        padding: "18px 20px",
        borderRadius: 12,
        border: "1px solid var(--hairline)",
        background: "var(--surface)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        outline: "none",
        transition: "border-color 140ms ease, background 140ms ease",
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        e.currentTarget.style.borderColor = TINT_BORDER;
        e.currentTarget.style.background  = TINT_BG;
      }}
      onMouseLeave={(e) => {
        if (disabled) return;
        e.currentTarget.style.borderColor = "var(--hairline)";
        e.currentTarget.style.background  = "var(--surface)";
      }}
    >
      <div style={{
        width: 38, height: 38, borderRadius: 10,
        background: TINT_BG, display: "grid", placeItems: "center",
      }}>
        <Icon size={18} color={primary[500]} strokeWidth={2} />
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--ink-900)" }}>
          {title}
        </p>
        <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--ink-500)", lineHeight: 1.5 }}>
          {sub}
        </p>
      </div>
    </button>
  );
}

function LauncherRow({ onAdd, onReuse }) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      gap: 14,
      marginBottom: 20,
    }}>
      <SourceTypeCard
        icon={LibraryBig}
        title="Reuse from Library"
        sub="Attach a trained source — instant"
        onClick={onReuse}
      />
      <SourceTypeCard
        icon={Globe}
        title="Crawl a website"
        sub="Index public pages from a URL"
        onClick={() => onAdd("website")}
      />
      <SourceTypeCard
        icon={FileText}
        title="Upload documents"
        sub="PDF, DOCX or TXT, up to 20 MB"
        onClick={() => onAdd("document")}
      />
      <SourceTypeCard
        icon={Type}
        title="Paste text"
        sub="Add a snippet or FAQ directly"
        disabled  /* Backend doesn't accept raw-text sources yet. */
      />
    </div>
  );
}

// ── Row ──────────────────────────────────────────────────────────────────
function SourceRow({ source, onRefresh, onDelete, onTogglePause, busy }) {
  const [hovered, setHovered] = useState(false);
  const meta = TYPE_META[source.source_type] || TYPE_META.document;
  const Icon = meta.icon;
  const status = deriveStatus(source);
  const isWebsite = source.source_type === "website";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto",
        gap: 12,
        alignItems: "center",
        padding: "14px 18px",
        background: hovered ? "var(--surface-sunk, #F8FAFC)" : "transparent",
        borderTop: "1px solid var(--hairline)",
        transition: "background 120ms ease",
      }}
    >
      {/* Left: icon + name + meta line */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
          background: TINT_BG, display: "grid", placeItems: "center",
        }}>
          <Icon size={15} color={primary[500]} strokeWidth={2} />
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{
            margin: 0, fontSize: 13.5, fontWeight: 600, color: "var(--ink-900)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {sourceDisplayName(source)}
          </p>
          <p style={{
            margin: "2px 0 0", fontSize: 11.5, color: "var(--ink-500, #64748B)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {sourceDetailLine(source)}
          </p>
        </div>
      </div>

      {/* Right: status badge with hover-revealed actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <div style={{
          display: "flex", gap: 4,
          opacity: hovered ? 1 : 0,
          pointerEvents: hovered ? "auto" : "none",
          transition: "opacity 120ms ease",
        }}>
          <RowAction
            label={source.is_active ? "Pause" : "Resume"}
            icon={source.is_active ? Pause : CheckCircle2}
            disabled={busy}
            onClick={() => onTogglePause(source)}
          />
          {isWebsite && (
            <RowAction
              label="Re-crawl"
              icon={RefreshCw}
              disabled={busy || status === "processing"}
              onClick={() => onRefresh(source)}
            />
          )}
          <RowAction
            label="Delete"
            icon={Trash2}
            disabled={busy}
            danger
            onClick={() => onDelete(source)}
          />
        </div>
        <StatusBadge source={source} />
      </div>
    </div>
  );
}

function RowAction({ label, icon: Icon, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      style={{
        width: 28, height: 28,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        border: "1px solid var(--hairline-2, #CBD5E1)",
        borderRadius: 7,
        background: "var(--surface)",
        color: danger ? (tokens.error?.DEFAULT || "#EF4444") : "var(--ink-600, #475569)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        transition: "background 120ms ease, border-color 120ms ease",
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        e.currentTarget.style.borderColor = danger
          ? (tokens.error?.DEFAULT || "#EF4444")
          : TINT_BORDER;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "var(--hairline-2, #CBD5E1)";
      }}
    >
      <Icon size={12} strokeWidth={2.25} />
    </button>
  );
}

// ── Empty state ──────────────────────────────────────────────────────────
function SourcesEmpty({ onAdd, onReuse }) {
  return (
    <div style={{
      position: "relative",
      padding: "44px 28px 28px",
      border: "1px solid var(--hairline)", borderRadius: 16,
      background: "var(--surface)",
      overflow: "hidden",
    }}>
      {/* Ambient concentric rings behind the hero icon — matches the
          subtle background decoration in the design. Rendered as SVG so
          it scales cleanly and inherits the tint colour. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 220"
        style={{
          position: "absolute",
          top: 8, left: "50%", transform: "translateX(-50%)",
          width: 460, height: 220,
          pointerEvents: "none",
          opacity: 0.7,
        }}
      >
        <defs>
          <radialGradient id="ring-fade" cx="50%" cy="50%" r="50%">
            <stop offset="60%" stopColor={primary[500]} stopOpacity="0" />
            <stop offset="100%" stopColor={primary[500]} stopOpacity="0.18" />
          </radialGradient>
        </defs>
        {[40, 70, 100, 130].map((r) => (
          <circle
            key={r}
            cx="200" cy="110" r={r}
            fill="none"
            stroke="url(#ring-fade)"
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Hero icon + headline */}
      <div style={{ textAlign: "center", position: "relative" }}>
        <div style={{
          width: 56, height: 56, borderRadius: 14, margin: "0 auto 16px",
          background: TINT_BG, display: "grid", placeItems: "center",
          boxShadow: "0 0 0 6px var(--surface)",
        }}>
          <Database size={26} color={primary[500]} strokeWidth={2} />
        </div>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>
          No knowledge yet
        </p>
        <p style={{
          margin: "8px auto 24px", maxWidth: 460,
          fontSize: 13.5, color: "var(--ink-500)", lineHeight: 1.55,
        }}>
          Without a source, this bot answers only from the model&apos;s general
          knowledge. Add a website to crawl or upload a document to ground its
          answers.
        </p>
      </div>

      {/* Source-type launcher row, inset inside the hero card. */}
      <div style={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: 14,
      }}>
        <SourceTypeCard
          icon={Globe}
          title="Crawl a website"
          sub="Index public pages from a URL"
          onClick={() => onAdd("website")}
        />
        <SourceTypeCard
          icon={FileText}
          title="Upload documents"
          sub="PDF, DOCX or TXT, up to 20 MB"
          onClick={() => onAdd("document")}
        />
        <SourceTypeCard
          icon={Type}
          title="Paste text"
          sub="Add a snippet or FAQ directly"
          disabled
        />
      </div>

      {/* Returning owners with a stocked Library skip training entirely. */}
      {onReuse && (
        <div style={{ textAlign: "center", marginTop: 16, position: "relative" }}>
          <button
            type="button"
            onClick={onReuse}
            style={{
              display: "inline-flex", alignItems: "center", gap: 7,
              border: "1px solid var(--hairline)", background: "var(--surface)",
              borderRadius: 10, padding: "9px 16px", cursor: "pointer",
              fontSize: 13, fontWeight: 700, fontFamily: "inherit", color: "var(--accent)",
            }}
          >
            <LibraryBig size={14} /> Reuse from Library — instant, no training
          </button>
        </div>
      )}
    </div>
  );
}

// ── Loading skeleton ─────────────────────────────────────────────────────
function SourcesSkeleton() {
  const block = (h, w = "100%") => (
    <div style={{
      height: h, width: w, borderRadius: 8,
      background: "linear-gradient(90deg,var(--surface-sunk,#F1F5F9) 0%,var(--hairline,#E2E8F0) 50%,var(--surface-sunk,#F1F5F9) 100%)",
      backgroundSize: "200% 100%",
      animation: "src-shimmer 1.4s ease-in-out infinite",
    }} />
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <style>{`@keyframes src-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
        {[0,1,2].map(i => <div key={i}>{block(86)}</div>)}
      </div>
      {block(56)}{block(56)}{block(56)}
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────
export default function ChatbotSources() {
  const ctx = useContext(ChatbotContext) || {};
  const { chatbotId, refreshMode } = ctx;

  const {
    sources, loading, error,
    addWebsite, addDocument,
    removeSource, recrawlSource, toggleActive,
    attachExisting, fetchLibrary,
  } = useChatbotSources(chatbotId);

  const [typeFilter, setTypeFilter] = useState("all");
  const [showModal, setShowModal]   = useState(false);
  const [showReuse, setShowReuse]   = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState("website");
  const [rowBusy, setRowBusy]       = useState(null);

  const openAddSource = (tab = "website") => {
    setModalInitialTab(tab);
    setShowModal(true);
  };

  const filtered = useMemo(() => {
    if (typeFilter === "all") return sources;
    return sources.filter((s) => s.source_type === typeFilter);
  }, [sources, typeFilter]);

  // Subtitle counts — total sources + summed word count. `total_content_size`
  // is stored per source by the indexer; treating it as a word count is the
  // closest analogue the current schema supports. If the field ever grows a
  // dedicated `word_count`, just swap it here.
  const counts = useMemo(() => {
    const totalWords = sources.reduce((sum, s) => sum + (Number(s.total_content_size) || 0), 0);
    return {
      n: sources.length,
      words: formatWordCount(totalWords),
    };
  }, [sources]);

  const subtitle = sources.length === 0
    ? "Ground answers in your own content."
    : `${counts.n} source${counts.n === 1 ? "" : "s"} · ${counts.words} active words`;

  // DETACH — removes this agent's link only; the trained source stays in
  // the account Library (deleting for good happens on the Library page).
  const handleDelete = async (source) => {
    setRowBusy(source.id);
    try {
      await removeSource(source.id);
      toast.success("Removed from this agent. Still in your Library.");
      refreshMode?.();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't detach the source.");
    } finally { setRowBusy(null); }
  };

  const handleAttach = async (sourceIds) => {
    try {
      await attachExisting(sourceIds);
      toast.success("Attached — ready immediately, no retraining needed.");
      refreshMode?.();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't attach the source.");
      throw e;
    }
  };

  // Duplicate-URL interception: if the account already trained this site,
  // offer the instant attach instead of a second crawl (which would burn
  // quota on identical content).
  const handleAddWebsite = async (args) => {
    try {
      const host = new URL(/^https?:\/\//i.test(args.url) ? args.url : `https://${args.url}`)
        .hostname.replace(/^www\./i, "").toLowerCase();
      const library = await fetchLibrary();
      const existing = library.find((s) => {
        if (s.source_type !== "website" || !s.url || !s.is_indexed) return false;
        try {
          return new URL(s.url).hostname.replace(/^www\./i, "").toLowerCase() === host;
        } catch { return false; }
      });
      if (existing && !existing.attached) {
        const attachInstead = await confirm({
          title: "This site is already in your Library",
          message: `"${existing.title}" is already trained${existing.pages ? ` (${existing.pages} pages)` : ""}. Attach it instantly instead of crawling again? You can refresh it from the Library if it's stale.`,
          confirmLabel: "Attach existing",
          cancelLabel: "Crawl anyway",
        });
        if (attachInstead) {
          await handleAttach([existing.id]);
          return;
        }
      } else if (existing && existing.attached) {
        toast.info?.("This site is already attached to this agent.") ||
          toast.success("This site is already attached to this agent.");
        return;
      }
    } catch {
      // Interception is best-effort — never block a legitimate crawl on it.
    }
    await addWebsite(args);
    refreshMode?.();
  };

  const handleRecrawl = async (source) => {
    setRowBusy(source.id);
    try { await recrawlSource(source.id); refreshMode?.(); }
    finally { setRowBusy(null); }
  };

  const handleTogglePause = async (source) => {
    setRowBusy(source.id);
    try { await toggleActive(source.id, !source.is_active); }
    finally { setRowBusy(null); }
  };

  return (
    <>
      <style>{`@keyframes src-spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }`}</style>

      <TabHeader
        title="Knowledge"
        subtitle={subtitle}
        saveError={error}
        actions={
          sources.length > 0 ? (
            <FilterTabs value={typeFilter} onChange={setTypeFilter} />
          ) : null
        }
      />

      <TabBody wide>
        {loading ? (
          <SourcesSkeleton />
        ) : sources.length === 0 ? (
          <SourcesEmpty onAdd={openAddSource} onReuse={() => setShowReuse(true)} />
        ) : (
          <>
            <LauncherRow onAdd={openAddSource} onReuse={() => setShowReuse(true)} />

            <SectionCard padding="0">
              {/* Column header strip — minimal two-column "SOURCE / STATUS"
                  treatment from the design. The row component below mirrors
                  the same grid template so the columns line up. */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 12,
                padding: "10px 18px",
                background: "var(--surface-sunk)",
                fontSize: 10.5, fontWeight: 700, letterSpacing: "0.07em",
                color: "var(--ink-500)", textTransform: "uppercase",
              }}>
                <span>Source</span>
                <span>Status</span>
              </div>

              {filtered.length === 0 ? (
                <div style={{ padding: "32px 24px", textAlign: "center" }}>
                  <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 600, color: "var(--ink-700)" }}>
                    No {FILTERS.find(f => f.value === typeFilter)?.label.toLowerCase()} sources
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: "var(--ink-500)" }}>
                    Try a different filter, or add one with the launchers above.
                  </p>
                </div>
              ) : (
                filtered.map((s) => (
                  <SourceRow
                    key={s.id}
                    source={s}
                    busy={rowBusy === s.id}
                    onRefresh={handleRecrawl}
                    onDelete={handleDelete}
                    onTogglePause={handleTogglePause}
                  />
                ))
              )}
            </SectionCard>
          </>
        )}
      </TabBody>

      {showModal && (
        <AddSourceModal
          initialTab={modalInitialTab}
          onClose={() => setShowModal(false)}
          onAddWebsite={handleAddWebsite}
          onAddDocument={async (file, opts) => { await addDocument(file, opts); refreshMode?.(); }}
        />
      )}

      {showReuse && (
        <ReusePickerModal
          fetchLibrary={fetchLibrary}
          onAttach={handleAttach}
          onClose={() => setShowReuse(false)}
          onAddNew={() => openAddSource("website")}
        />
      )}
    </>
  );
}
