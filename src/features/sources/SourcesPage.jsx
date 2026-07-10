// src/features/sources/SourcesPage.jsx
//
// Bot-scoped Knowledge sources page. Mounted at /chatbots/:chatbotId/sources
// inside CreateChatbotLayout, which provides `ChatbotContext` with the
// current bot id + name. Every operation here is scoped to that bot —
// listing, uploading documents, kicking off a website crawl, pausing /
// resuming a source, and deleting.

import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Globe, FileText, Type, Plus, Trash2,
  RefreshCw, AlertCircle, CheckCircle2,
  Clock, ChevronDown, X, ExternalLink,
  UploadCloud, File as FileIcon, Pause, Play, Info,
  Search, Database, Loader2, Pencil, Lock, Sparkles, ArrowRight,
  LibraryBig, Unlink,
} from "lucide-react";

import {
  listKnowledgeSources,
  deleteKnowledgeSource,
  getKnowledgeSource,
  createWebsiteCrawl,
  recrawlKnowledgeSource,
  uploadDocumentSource,
  updateKnowledgeSource,
  createTextSource,
  updateTextSource,
  detachSource,
  attachSource,
  setAttachmentActive,
  listLibrary,
} from "../../services/sourcesService";
import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";
import UsageLimitCallout from "@/components/ui/UsageLimitCallout";
import { useSubscription } from "@/context/SubscriptionContext";
import UpgradeModal from "../chatbots/list/components/UpgradeModal";
import { tokens as kyloTokens } from "@/tokens";
import { ChatbotContext } from "../layout/CreateChatbotLayout";
import ReusePickerModal from "../chatbots/create/sources/components/ReusePickerModal";
import { TabHeader, TabBody } from "../chatbots/_shared";
import { Button } from "../chatbots/_shared/forms";
import useChatbotBuild from "../chatbots/create/step2/hooks/useChatbotBuild";
import { tokens } from "@/tokens";

// Theme-aware "soft tint" — same plumbing as the Behaviour tab. `--accent-50`
// flips to color-accent-950 in dark mode so the tinted plate stays the
// design's saturated blue instead of pale near-white. `--accent` keeps
// text + border readable in both themes.
const TINT_BG     = "var(--accent-50, " + tokens.primary[50]  + ")";
const TINT_TEXT   = "var(--accent, "    + tokens.primary[800] + ")";
const TINT_BORDER = "var(--accent, "    + tokens.primary[500] + ")";

// ── Status / type config ──────────────────────────────────────────────────────

const STATUS = {
  ready:      { icon: CheckCircle2, color: "var(--green)",   bg: "var(--green-50)",     label: "Ready"      },
  processing: { icon: Clock,        color: "var(--amber)",   bg: "var(--amber-50)",     label: "Processing" },
  empty:      { icon: AlertCircle,  color: "var(--ink-500)", bg: "var(--surface-sunk)", label: "Empty"      },
  paused:     { icon: Pause,        color: "var(--ink-500)", bg: "var(--surface-sunk)", label: "Paused"     },
  error:      { icon: AlertCircle,  color: "var(--red)",     bg: "var(--red-50)",       label: "Error"      },
};

const TYPE_META = {
  website:  { icon: Globe,     color: "var(--accent)", bg: "var(--accent-50)", label: "Website"  },
  document: { icon: FileText,  color: "#8B5CF6",       bg: "#EDE9FE",          label: "Document" },
  text:     { icon: Type,      color: "var(--amber)",  bg: "var(--amber-50)",  label: "Text"     },
};

const ALLOWED_EXTS = ["pdf", "docx", "txt"];
const ACCEPT_ATTR  = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";
const MAX_UPLOAD_MB = 25;

// ── Helpers ───────────────────────────────────────────────────────────────────

function deriveStatus(ks) {
  if (ks.error_message)        return "error";
  if (ks.is_active === false)  return "paused";
  if (ks.is_processing)        return "processing";
  if (ks.is_indexed)           return "ready";
  // No error, not paused, not processing, not indexed → exists with no content.
  return "empty";
}

function timeAgo(iso) {
  if (!iso) return "—";
  const ms = Date.now() - new Date(iso).getTime();
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr  = Math.floor(min / 60);
  if (hr  < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7)  return `${day}d ago`;
  return new Date(iso).toLocaleDateString();
}

function tokensLabel(words) {
  if (!words || words <= 0) return "—";
  if (words >= 1000) return `${(words / 1000).toFixed(1)}k`;
  return String(words);
}

// Characters are the unit the plan limit is denominated in, so the source
// rows + header show characters (not words). Mirrors the "50K characters"
// framing on the plan cards.
function charsLabel(chars) {
  if (!chars || chars <= 0) return "—";
  if (chars >= 1000) return `${(chars / 1000).toFixed(1)}k`;
  return String(chars);
}

function bytesLabel(n) {
  if (n == null) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function fileExt(name) {
  const m = (name || "").toLowerCase().match(/\.([^.]+)$/);
  return m ? m[1] : "";
}

function mapSource(ks) {
  const type = ks.source_type === "website" ? "website"
             : ks.source_type === "document" ? "document"
             : "text";
  const doc = ks.document || null;
  const text = ks.text_snippet || null;
  const effectiveTokens = ks.total_content_size || (doc?.word_count ?? text?.word_count ?? 0);

  return {
    id:          ks.id,
    type,
    name:        ks.title || doc?.file_name || "Untitled source",
    url:         ks.website_crawl?.base_url || null,
    status:      deriveStatus(ks),
    // Library refactor: the pause that matters on this tab is THIS bot's
    // attachment (attachment_active), not the source-global flag.
    isActive:    ks.attachment_active != null ? !!ks.attachment_active : ks.is_active !== false,
    pages:       ks.website_crawl?.pages_count ?? ks.website_crawl?.pages_crawled ?? doc?.page_count ?? 0,
    tokens:      tokensLabel(effectiveTokens),
    tokensRaw:   effectiveTokens,
    characters:    charsLabel(ks.total_characters ?? 0),
    charactersRaw: ks.total_characters ?? 0,
    fileType:    doc?.file_type || null,
    fileSize:    doc?.file_size ?? null,
    textContent: text?.content ?? null,
    updatedAt:   timeAgo(ks.updated_at),
    progress:    ks.latest_job?.progress_percentage ?? null,
    progressMsg: ks.latest_job?.progress_message    ?? null,
  };
}

// ── Shared KB character-budget gauge ──────────────────────────────────────────
// The character cap is the REAL knowledge-base limit (plan cards say "50K
// characters"), so every add-source path shows the same used/remaining bar —
// not just the website tab. Read once from the subscription usage snapshot.
//
// `over` (caller-computed: would-this-action exceed headroom) flips the bar +
// border red. `children` is an optional caption the caller composes (e.g. the
// live "uses ~N chars, ~M free" line). Renders nothing on unlimited plans.

export function useCharBudget() {
  const { getUsage } = useSubscription();
  const b = getUsage?.("characters");
  if (!b || b.unlimited || !(b.max > 0)) {
    return { tracked: false, used: 0, max: 0, headroom: null, full: false };
  }
  const headroom = Math.max(0, b.max - b.used);
  return { tracked: true, used: b.used, max: b.max, headroom, full: b.used >= b.max };
}

function KbBudgetGauge({ over = false, children }) {
  const { tracked, used, max, full } = useCharBudget();
  if (!tracked) return null;
  const danger = over || full;
  const pct = Math.min(100, (used / max) * 100);
  return (
    <div style={{
      border: `1px solid ${danger ? "var(--red)" : "var(--hairline)"}`,
      borderRadius: 10, padding: "10px 14px",
      background: danger ? "var(--red-50)" : "var(--surface-sunk)",
    }}>
      <div style={{
        display: "flex", justifyContent: "space-between",
        fontSize: 12, fontWeight: 600,
        color: danger ? "var(--red)" : "var(--ink-700)", marginBottom: 6,
      }}>
        <span>Knowledge base</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {used.toLocaleString()} / {max.toLocaleString()} characters
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: "var(--ink-100, #E2E8F0)", overflow: "hidden" }}>
        <div style={{
          width: `${pct}%`, height: "100%",
          background: danger ? "var(--red)" : "var(--accent)",
          transition: "width 200ms ease",
        }} />
      </div>
      {children}
    </div>
  );
}

// Hard-stop banner shown when the KB is already at the character cap. Mirrors
// the server's fail-fast 402 — the add buttons are disabled alongside it so the
// user can't kick off a doomed ingest.
function KbFullBanner() {
  const navigate = useNavigate();
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "10px 12px", borderRadius: 10,
      background: "var(--red-50)", border: "1px solid var(--red)",
      fontSize: 12.5, color: "var(--red)",
    }}>
      <AlertCircle size={15} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>
        Your knowledge base is full. Delete a source to free characters, or
        upgrade for a higher limit.
      </span>
      <button
        onClick={() => navigate("/profile?tab=subscription&view=plans")}
        style={{
          flexShrink: 0, padding: "6px 12px", borderRadius: 7, border: "none",
          background: "var(--red)", color: "#fff", fontSize: 12, fontWeight: 700,
          cursor: "pointer",
        }}
      >
        Upgrade
      </button>
    </div>
  );
}

// Actionable recovery panel shown after a website build stops on the character
// limit. Uses the REAL measured numbers from the failed build (not an estimate)
// to tell the user exactly how far over they are and how many pages will fit,
// so they can deselect and rebuild in place — or upgrade.
function LimitRecoveryBanner({ info, selectedCount }) {
  const navigate = useNavigate();
  const { over, fits } = info;
  const stillOver = selectedCount > fits;
  return (
    <div style={{
      border: "1px solid var(--red)", borderRadius: 10,
      background: "var(--red-50)", padding: "10px 14px",
      display: "flex", alignItems: "center", gap: 12,
    }}>
      <AlertCircle size={16} color="var(--red)" style={{ flexShrink: 0 }} />
      <p style={{ margin: 0, flex: 1, fontSize: 12.5, color: "var(--red)", lineHeight: 1.45 }}>
        <b>~{over.toLocaleString()} characters over.</b>{" "}
        {stillOver ? `Keep about ${fits} pages (deselect ${selectedCount - fits}).` : "Fits now — Build again."}
      </p>
      <button
        onClick={() => navigate("/profile?tab=subscription&view=plans")}
        style={{
          flexShrink: 0, padding: "6px 12px", borderRadius: 7, border: "none",
          background: "var(--red)", color: "#fff", fontSize: 12, fontWeight: 700,
          cursor: "pointer",
        }}
      >
        Upgrade
      </button>
    </div>
  );
}

// ── Add Source Modal — tabs (Website / Document) ──────────────────────────────

function AddSourceModal({ onClose, onCreated, chatbotId, defaultTab = "website", docsLocked = false, onUpgrade }) {
  // Never open straight into a locked tab.
  const safeDefault = docsLocked && (defaultTab === "document" || defaultTab === "text")
    ? "website" : defaultTab;
  const [tab, setTab] = useState(safeDefault);

  // Track in-flight work in each tab so backdrop / Escape close don't
  // yank the modal out from under a running operation. Children call
  // these setters from a useEffect tied to their internal phase.
  const [websiteBusy,  setWebsiteBusy]  = useState(false);
  const [documentBusy, setDocumentBusy] = useState(false);
  const [textBusy,     setTextBusy]     = useState(false);
  const anyBusy = websiteBusy || documentBusy || textBusy;

  // Close on Escape — but only when nothing is actively building or
  // uploading. Builds continue server-side, but the UX guard helps avoid
  // accidental dismissal mid-action; users can still click the explicit
  // close button (× / Cancel) which always works.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !anyBusy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [anyBusy, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-source-title"
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
      onClick={e => {
        // Backdrop close — also guarded against accidental dismissal
        // when a build / upload is running.
        if (e.target === e.currentTarget && !anyBusy) onClose();
      }}
    >
      {/* Modal width is fixed at the wider value the Website discovery
          list needs. Holding it constant means the modal doesn't visibly
          jump when the user switches tabs — the prior dynamic max-width
          was a visible layout shift. */}
      <div style={{
        background: "var(--surface)", borderRadius: 16,
        width: "100%", maxWidth: 720,
        boxShadow: "var(--shadow-lg)",
      }}>

        <div style={{ padding: "20px 24px 0", borderBottom: "1px solid var(--hairline)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h3 id="add-source-title" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>Add Knowledge Source</h3>
            <button
              onClick={onClose}
              aria-label="Close dialog"
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)", padding: 4 }}
            >
              <X size={18} />
            </button>
          </div>

          <div role="tablist" aria-label="Source type" style={{ display: "flex", gap: 6 }}>
            <ModalTab
              id="tab-website" panelId="panel-website"
              active={tab === "website"}
              onClick={() => setTab("website")}
            >
              <Globe size={13} /> Website
            </ModalTab>
            <ModalTab
              id="tab-document" panelId="panel-document"
              active={tab === "document"}
              onClick={() => setTab("document")}
              locked={docsLocked}
            >
              <FileText size={13} /> Document
            </ModalTab>
            <ModalTab
              id="tab-text" panelId="panel-text"
              active={tab === "text"}
              onClick={() => setTab("text")}
              locked={docsLocked}
            >
              <Type size={13} /> Paste text
            </ModalTab>
          </div>
        </div>

        {/* Both tabs stay MOUNTED. We toggle visibility instead of
            unmounting so URL input, file picker, discovery list, polling
            timers, and the useChatbotBuild hook's resume state all
            survive tab switches. Before this, switching to Document and
            back wiped the Website tab's URL input and forced a fresh
            re-discovery. */}
        <div
          role="tabpanel" id="panel-website" aria-labelledby="tab-website"
          hidden={tab !== "website"}
        >
          <WebsiteTab
            chatbotId={chatbotId}
            onCreated={onCreated}
            onClose={onClose}
            onBusyChange={setWebsiteBusy}
          />
        </div>
        <div
          role="tabpanel" id="panel-document" aria-labelledby="tab-document"
          hidden={tab !== "document"}
        >
          {docsLocked ? (
            <LockedFeaturePanel
              title="Document uploads are a paid feature"
              blurb="Upgrade to feed your agent PDFs, Word docs, and text files — indexed automatically for instant, grounded answers."
              onUpgrade={onUpgrade}
              onClose={onClose}
            />
          ) : (
            <DocumentTab
              chatbotId={chatbotId}
              onCreated={onCreated}
              onClose={onClose}
              onBusyChange={setDocumentBusy}
            />
          )}
        </div>
        <div
          role="tabpanel" id="panel-text" aria-labelledby="tab-text"
          hidden={tab !== "text"}
        >
          {docsLocked ? (
            <LockedFeaturePanel
              title="Pasting text is a paid feature"
              blurb="Upgrade to paste FAQs, policies, and notes straight into your agent's knowledge base — no file needed."
              onUpgrade={onUpgrade}
              onClose={onClose}
            />
          ) : (
            <TextTab
              chatbotId={chatbotId}
              onCreated={onCreated}
              onClose={onClose}
              onBusyChange={setTextBusy}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ModalTab({ active, onClick, children, id, panelId, locked = false }) {
  // Tabs share the same theme-aware soft-tint treatment as the rest of
  // the redesigned UI (Behaviour tab, filter pills, etc.) — `--accent-50`
  // for the active background, `--accent` for text/border. Replaces the
  // earlier underline-on-text treatment which didn't match the broader
  // design language.
  return (
    <button
      role="tab"
      id={id}
      type="button"
      onClick={onClick}
      aria-selected={active}
      aria-controls={panelId}
      tabIndex={active ? 0 : -1}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "8px 14px",
        borderRadius: 8,
        border: `1px solid ${active ? TINT_BORDER : "transparent"}`,
        background: active ? TINT_BG : "transparent",
        color: active ? TINT_TEXT : "var(--ink-500)",
        fontSize: 12.5, fontWeight: active ? 700 : 600,
        cursor: "pointer",
        outline: "none",
        marginBottom: -1,
        transition: "background 120ms ease, border-color 120ms ease, color 120ms ease",
      }}
    >
      {children}
      {locked && <Lock size={11} style={{ marginLeft: 2, opacity: 0.7 }} />}
    </button>
  );
}

// Industry-standard "premium feature" panel — lock mark, benefit copy, and a
// single prominent upgrade CTA. Used inside the Add-source modal when the
// document / paste-text tabs are gated on the free plan.
function LockedFeaturePanel({ title, blurb, onUpgrade, onClose }) {
  return (
    <>
      <div style={{
        padding: "32px 28px 28px",
        display: "flex", flexDirection: "column", alignItems: "center",
        textAlign: "center", gap: 12,
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: 14,
          background: "linear-gradient(135deg, #6366f1, #4f46e5)",
          display: "grid", placeItems: "center",
          boxShadow: "0 8px 20px -6px rgba(79,70,229,0.55)",
        }}>
          <Lock size={22} color="#fff" />
        </div>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 5,
          padding: "3px 10px", borderRadius: 999,
          background: "var(--accent-50)", color: "var(--accent)",
          fontSize: 11, fontWeight: 800, letterSpacing: "0.04em", textTransform: "uppercase",
        }}>
          <Sparkles size={11} /> Paid plan
        </div>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>{title}</h3>
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-500)", lineHeight: 1.55, maxWidth: 420 }}>
          {blurb}
        </p>
      </div>
      <ModalFooter>
        <ModalCancelButton onClick={onClose}>Maybe later</ModalCancelButton>
        <button
          onClick={onUpgrade}
          style={{
            display: "inline-flex", alignItems: "center", gap: 7,
            padding: "8px 18px", borderRadius: 8, fontSize: 13, fontWeight: 700,
            color: "#fff", border: "none", cursor: "pointer",
            background: "linear-gradient(135deg, #6366f1, #4f46e5)",
          }}
        >
          Upgrade to unlock <ArrowRight size={15} />
        </button>
      </ModalFooter>
    </>
  );
}

// ── Website tab ───────────────────────────────────────────────────────────────

// Website tab — Scan → Select → Build → Done. Uses the same
// useChatbotBuild hook that powers the create-wizard's Step2Website so the
// two flows stay behaviourally identical (server-side resume, junk-URL
// pre-deselection, progress polling, etc.).
function WebsiteTab({ chatbotId, onCreated, onClose, onBusyChange }) {
  const build = useChatbotBuild(chatbotId, () => {
    // When the build finishes, refresh the source list and auto-close after
    // a short delay so the user gets to see the "Done" state.
    onCreated?.(null);
    setTimeout(onClose, 1200);
  });

  const {
    state, STATES,
    url, setUrl,
    discovered, selected,
    progress, message, error,
    knowledgeSourceId, limitInfo,
    discover, build: startBuild, reset,
    toggleUrl, selectAll, selectNone, selectNonJunk,
  } = build;

  const isIdle        = state === STATES.IDLE;
  const isDiscovering = state === STATES.DISCOVERING;
  const isSelecting   = state === STATES.SELECTING;
  const isBuilding    = state === STATES.BUILDING;
  const isDone        = state === STATES.DONE;
  const isFailed      = state === STATES.FAILED;

  // ── Character budget (the real KB limit) ─────────────────────────────────
  // Show REAL used/free up front. We deliberately do NOT pre-estimate the cost
  // of the selection: page sizes vary hugely and the old per-page guess
  // (~2,000 chars/page) was misleading — it made the gauge tick up 2k per
  // selected page even though full pages are scraped and indexed. The exact
  // character count is measured after scraping; if it doesn't fit, the build
  // stops and brings the user back here to deselect.
  const { getUsage } = useSubscription();
  const charBudget = getUsage?.("characters");
  const charsHeadroom = (charBudget && !charBudget.unlimited && charBudget.max > 0)
    ? Math.max(0, charBudget.max - charBudget.used)
    : null;

  // Surface "busy" up to the modal so backdrop / Escape close are
  // guarded while a discovery or build is running. Re-runs whenever the
  // hook's phase moves.
  useEffect(() => {
    onBusyChange?.(isDiscovering || isBuilding);
    return () => onBusyChange?.(false);
  }, [isDiscovering, isBuilding, onBusyChange]);

  // Surface scan/build errors through the app-wide toast — EXCEPT the
  // over-the-character-limit stop, which we render as an actionable inline
  // panel (deselect / upgrade) instead of a transient red toast.
  useEffect(() => {
    if (error && !limitInfo) toast.error(error);
  }, [error, limitInfo]);

  // Auto-clean an abandoned dud: if the user closes the modal after a build
  // that stopped on the character limit and the source never indexed anything,
  // delete the empty shell so it doesn't linger as a "failed" row. SAFE: we
  // re-check total_characters first and only delete when it's 0 — a source
  // with any real content (e.g. a re-crawl that kept its prior index) is never
  // touched. Refs so the unmount cleanup reads the latest values.
  const ksIdRef     = useRef(knowledgeSourceId);
  const limitRef    = useRef(limitInfo);
  const doneRef     = useRef(isDone);
  useEffect(() => { ksIdRef.current = knowledgeSourceId; }, [knowledgeSourceId]);
  useEffect(() => { limitRef.current = limitInfo; }, [limitInfo]);
  useEffect(() => { doneRef.current = isDone; }, [isDone]);
  useEffect(() => () => {
    if (!ksIdRef.current || !limitRef.current || doneRef.current) return;
    getKnowledgeSource(ksIdRef.current)
      .then((s) => {
        if ((s?.total_characters ?? 0) === 0 && !s?.is_processing) {
          deleteKnowledgeSource(ksIdRef.current).catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const urlValid = (() => {
    try {
      const u = url.startsWith("http") ? url : `https://${url}`;
      return new URL(u).hostname.includes(".");
    } catch { return false; }
  })();

  const scanDisabled  = isDiscovering || isBuilding || !urlValid;
  const buildDisabled = isBuilding || selected.size === 0;
  const inputDisabled = isDiscovering || isBuilding;

  return (
    <>
      <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* URL row */}
        <ModalField label="Website URL">
          <div style={{ display: "flex", gap: 8 }}>
            <input
              autoFocus
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://yoursite.com/docs"
              disabled={inputDisabled}
              onKeyDown={e => { if (e.key === "Enter" && !scanDisabled) discover(); }}
              style={{ ...inputStyle, flex: 1 }}
            />
            <button
              onClick={discover}
              disabled={scanDisabled}
              style={{
                padding: "9px 18px", borderRadius: 9, border: "none",
                background: scanDisabled ? "var(--ink-100, #E2E8F0)" : "var(--accent)",
                color: scanDisabled ? "var(--ink-400)" : "#fff",
                fontSize: 13, fontWeight: 700,
                cursor: scanDisabled ? "not-allowed" : "pointer",
                display: "inline-flex", alignItems: "center", gap: 6,
                whiteSpace: "nowrap",
              }}
            >
              {isDiscovering ? <Spinner size={12} /> : <Search size={13} />}
              {isDiscovering ? "Scanning…" : "Scan"}
            </button>
          </div>
        </ModalField>

        {/* Helper line — visible only before scan */}
        {isIdle && (
          <p style={{ margin: 0, fontSize: 12, color: "var(--ink-500)" }}>
            We'll look for a sitemap or shallow-crawl the URL, then let you
            choose which pages to index.
          </p>
        )}

        {/* Over-the-limit recovery — actionable, not a bare error. Shows the
            REAL measured cost from the failed build and how many pages fit. */}
        {isSelecting && limitInfo && (
          <LimitRecoveryBanner info={limitInfo} selectedCount={selected.size} />
        )}

        {/* Character budget gauge — the real KB limit, shown up front. */}
        {charBudget && !charBudget.unlimited && charBudget.max > 0 && (
          <div style={{
            border: "1px solid var(--hairline)", borderRadius: 10,
            padding: "10px 14px", background: "var(--surface-sunk)",
          }}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              fontSize: 12, fontWeight: 600, color: "var(--ink-700)", marginBottom: 6,
            }}>
              <span>Knowledge base</span>
              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                {charBudget.used.toLocaleString()} / {charBudget.max.toLocaleString()} characters
              </span>
            </div>
            <div style={{
              height: 6, borderRadius: 99,
              background: "var(--ink-100, #E2E8F0)", overflow: "hidden",
            }}>
              <div style={{
                width: `${Math.min(100, (charBudget.used / charBudget.max) * 100)}%`,
                height: "100%",
                background: "var(--accent)",
                transition: "width 200ms ease",
              }} />
            </div>
            {isSelecting && selected.size > 0 && (
              <p style={{ margin: "8px 0 0", fontSize: 11.5, color: "var(--ink-500)" }}>
                {selected.size} selected
                {charsHeadroom != null ? ` · ~${charsHeadroom.toLocaleString()} characters free` : ""}
                . Exact size measured after scraping.
              </p>
            )}
          </div>
        )}

        {/* Discovered list */}
        {isSelecting && discovered.length > 0 && (
          <DiscoveryPanel
            discovered={discovered}
            selected={selected}
            toggle={toggleUrl}
            selectAll={selectAll}
            selectNone={selectNone}
            selectNonJunk={selectNonJunk}
            message={message}
          />
        )}

        {/* Discovering placeholder */}
        {isDiscovering && (
          <div style={{
            border: "1px dashed var(--hairline-2, #CBD5E1)", borderRadius: 10,
            padding: "20px 16px", textAlign: "center",
          }}>
            <Spinner size={18} color="var(--accent)" border="var(--accent-100, #BFDBFE)" />
            <p style={{ margin: "10px 0 2px", fontSize: 13, fontWeight: 600, color: "var(--ink-700)" }}>
              Discovering pages…
            </p>
            <p style={{ margin: 0, fontSize: 12, color: "var(--ink-400)" }}>
              {message || "Usually takes a few seconds."}
            </p>
          </div>
        )}

        {/* Building progress */}
        {isBuilding && (
          <>
            <BuildProgress progress={progress} message={message} />
            {/* Escape hatch — the hook is bot-scoped (resumes whatever
                build is in flight for this chatbot), so when a user
                opens this modal via "Crawl a website" while a previous
                build is still running, they'd be stuck looking at the
                old URL with no way to start a new one. This button
                clears the modal's LOCAL state (URL, discovered list,
                polling) so the user can enter a different URL. The
                in-flight build is unaffected and keeps running
                server-side — it stays visible in the source list. */}
            <button
              type="button"
              onClick={() => { reset(); setUrl(""); }}
              style={{
                alignSelf: "flex-start",
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 12px", borderRadius: 8,
                border: `1px solid ${TINT_BORDER}`,
                background: TINT_BG, color: TINT_TEXT,
                fontSize: 12.5, fontWeight: 600,
                cursor: "pointer",
              }}
            >
              + Add another website
            </button>
            <p style={{ margin: "-4px 0 0", fontSize: 11.5, color: "var(--ink-500)" }}>
              The current build keeps running in the background.
            </p>
          </>
        )}

        {/* Done */}
        {isDone && (
          <div style={{
            border: "1px solid #A7F3D0", borderRadius: 10,
            background: "#F0FDF4", padding: "14px 16px",
            display: "flex", alignItems: "center", gap: 10,
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              background: "#10B981", display: "grid", placeItems: "center",
              boxShadow: "0 2px 6px rgba(16,185,129,0.3)",
            }}>
              <CheckCircle2 size={15} color="#fff" strokeWidth={2.5} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: "#065F46" }}>
                Knowledge base built.
              </p>
              <p style={{ margin: 0, fontSize: 12, color: "#047857" }}>
                {selected.size} {selected.size === 1 ? "page" : "pages"} indexed and ready.
              </p>
            </div>
          </div>
        )}

        {/* Errors are shown via the app-wide toast (see effect above), not an
            inline red box. The FAILED state still offers "Start over" below. */}
      </div>

      <ModalFooter>
        {isFailed && (
          <button
            onClick={reset}
            style={{
              padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: "var(--surface)", color: "var(--ink-700)",
              border: "1px solid var(--hairline-2)", cursor: "pointer",
              marginRight: "auto",
            }}
          >
            ↻ Start over
          </button>
        )}
        {(isSelecting || isDone) && (
          <button
            onClick={reset}
            disabled={isBuilding}
            style={{
              padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600,
              background: "transparent", color: "var(--ink-500)",
              border: "1px solid transparent", cursor: "pointer",
              marginRight: "auto",
            }}
          >
            ← Re-scan
          </button>
        )}
        <ModalCancelButton onClick={onClose} disabled={isBuilding}>
          {isBuilding ? "Hide" : isDone ? "Close" : "Cancel"}
        </ModalCancelButton>
        {isSelecting && (
          <ModalPrimaryButton onClick={startBuild} disabled={buildDisabled}>
            Build ({selected.size} {selected.size === 1 ? "page" : "pages"})
          </ModalPrimaryButton>
        )}
        {isDone && (
          <ModalPrimaryButton onClick={onClose}>Done</ModalPrimaryButton>
        )}
      </ModalFooter>
    </>
  );
}

// Discovered URL list with select / smart-pick controls.
function DiscoveryPanel({ discovered, selected, toggle, selectAll, selectNone, selectNonJunk, message }) {
  return (
    <div style={{
      border: "1px solid var(--hairline)", borderRadius: 10, overflow: "hidden",
    }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "10px 14px", borderBottom: "1px solid var(--hairline)",
        background: "var(--surface-sunk)", gap: 8, flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-800)" }}>
            Discovered pages
          </span>
          <span style={{
            fontSize: 10.5, fontWeight: 700, color: "var(--accent)",
            background: "var(--accent-50)", border: "1px solid var(--accent-100, #BFDBFE)",
            borderRadius: 20, padding: "1px 8px",
          }}>
            {selected.size} / {discovered.length} selected
          </span>
        </div>
        <div style={{ display: "flex", gap: 5 }}>
          <button onClick={selectNonJunk} style={miniBtn}>Smart pick</button>
          <button onClick={selectAll} style={miniBtn}>All</button>
          <button onClick={selectNone} style={miniBtn}>None</button>
        </div>
      </div>
      {message && (
        <p style={{
          margin: 0, padding: "8px 14px", fontSize: 11.5, color: "var(--ink-500)",
          background: "var(--surface)", borderBottom: "1px solid var(--hairline)",
        }}>{message}</p>
      )}
      <div style={{ maxHeight: 320, overflowY: "auto" }}>
        {discovered.map((d) => {
          const path = d.url.replace(/^https?:\/\/[^/]+/, "") || "/";
          const isSelected = selected.has(d.url);
          return (
            <label
              key={d.url}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "9px 14px", borderBottom: "1px solid var(--hairline)",
                cursor: "pointer",
                background: isSelected ? "var(--accent-50)" : "transparent",
                transition: "background 100ms ease",
              }}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => toggle(d.url)}
                style={{ width: 14, height: 14, accentColor: "var(--accent)" }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  margin: 0, fontSize: 13, fontWeight: 600, color: "var(--ink-800)",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }} title={d.url}>
                  {path}
                </p>
                {d.is_junk && (
                  <p style={{
                    margin: "2px 0 0", fontSize: 10.5, fontWeight: 600,
                    color: "#B45309",
                  }}>
                    ⚠ Likely low-value: {d.reason}
                  </p>
                )}
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}

// Smart-pick / All / None mini buttons. Previously used a hardcoded
// `background: "#fff"`, which in dark mode rendered a white pill with
// white text (because `--ink-700` flips to near-white). Routed through
// the theme-aware `--surface` token so the pill stays readable in both
// themes.
const miniBtn = {
  padding: "4px 9px", borderRadius: 6,
  border: "1px solid var(--hairline-2, #CBD5E1)",
  background: "var(--surface)",
  color: "var(--ink-700)",
  fontSize: 10.5, fontWeight: 600, cursor: "pointer",
};

// Build progress — shows the crawl→embed job's percentage live.
function BuildProgress({ progress, message }) {
  return (
    <div style={{
      border: "1px solid var(--hairline)", borderRadius: 10,
      padding: "14px 16px", background: "var(--surface)",
    }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        marginBottom: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            width: 8, height: 8, borderRadius: 4,
            background: "var(--accent)", animation: "src-pulse 1.4s ease-in-out infinite",
          }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-700)" }}>
            {message || "Building knowledge base…"}
          </span>
        </div>
        <span style={{
          fontSize: 13, fontWeight: 800, color: "var(--accent)",
          fontVariantNumeric: "tabular-nums",
        }}>
          {Math.round(progress || 0)}%
        </span>
      </div>
      <div style={{
        height: 6, borderRadius: 99, background: "var(--ink-100, #F1F5F9)", overflow: "hidden",
      }}>
        <div style={{
          width: `${Math.min(progress || 0, 100)}%`, height: "100%",
          background: "linear-gradient(90deg, var(--accent-300, #93C5FD), var(--accent))",
          borderRadius: 99, transition: "width 500ms ease",
        }} />
      </div>
      <p style={{ margin: "8px 0 0", fontSize: 11, color: "var(--ink-400)" }}>
        You can close this — the build keeps running in the background.
      </p>
      <style>{`@keyframes src-pulse { 0%,100%{opacity:1} 50%{opacity:0.45} }`}</style>
    </div>
  );
}

function Spinner({ size = 13, color = "#fff", border = "rgba(255,255,255,0.35)" }) {
  return (
    <div style={{
      width: size, height: size,
      border: `2px solid ${border}`,
      borderTopColor: color,
      borderRadius: "50%",
      animation: "src-spin 0.7s linear infinite",
      display: "inline-block",
    }}>
      <style>{`@keyframes src-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Document tab — upload + live ingest ───────────────────────────────────────
//
// Flow (this is the new "stays open through indexing" version):
//   1. Pick file → click Upload
//   2. Network upload progress 0–100%
//   3. Server returns the new KS + a queued Job → switch to "indexing" panel
//   4. Poll the KS every 2s; render the live progress_percentage
//   5. On indexed=true OR error_message → final state + auto-dismiss after 1s
// User can close any time; the ingest keeps running in the backend regardless.

function DocumentTab({ chatbotId, onCreated, onClose, onBusyChange }) {
  const [file,         setFile]         = useState(null);
  const [title,        setTitle]        = useState("");
  const [dragging,     setDragging]     = useState(false);
  // phase: "pick" → "uploading" → "indexing" → "done" | "failed"
  const [phase,        setPhase]        = useState("pick");
  const [netProgress,  setNetProgress]  = useState(0);
  const [indexProgress,setIndexProgress]= useState(0);
  const [indexMsg,     setIndexMsg]     = useState("");
  const [err,          setErr]          = useState(null);
  const [createdKsId,  setCreatedKsId]  = useState(null);
  const inputRef = useRef(null);

  // Character budget — the real KB cap. When it's full we hard-block the
  // upload (the server now returns 402 immediately too); otherwise we show
  // the gauge so the user sees the wall before they hit it.
  const { tracked: charTracked, full: kbFull } = useCharBudget();

  // Surface "busy" up to the modal — uploading + indexing both count
  // as in-flight work that should block accidental backdrop / Escape close.
  useEffect(() => {
    const busy = phase === "uploading" || phase === "indexing";
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [phase, onBusyChange]);

  const validate = (f) => {
    const ext = fileExt(f.name);
    if (!ALLOWED_EXTS.includes(ext)) {
      return `Unsupported file type ".${ext || "?"}". Allowed: PDF, DOCX, TXT.`;
    }
    if (f.size > MAX_UPLOAD_MB * 1024 * 1024) {
      return `File is too large. Max ${MAX_UPLOAD_MB} MB.`;
    }
    return null;
  };

  const pick = (f) => {
    setErr(null);
    if (!f) return;
    const msg = validate(f);
    if (msg) { setErr(msg); return; }
    setFile(f);
    if (!title) {
      const base = f.name.replace(/\.[^.]+$/, "");
      setTitle(base.slice(0, 80));
    }
  };

  const onInputChange = (e) => { pick(e.target.files?.[0]); e.target.value = ""; };
  const onDrop = (e) => {
    e.preventDefault(); setDragging(false);
    if (phase !== "pick") return;
    pick(e.dataTransfer.files?.[0]);
  };

  // Poll the new KS until indexed (or error).
  useEffect(() => {
    if (phase !== "indexing" || !createdKsId) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const ks = await getKnowledgeSource(createdKsId);
        if (cancelled) return;
        const job = ks.latest_job || {};
        setIndexProgress(job.progress_percentage ?? indexProgress);
        setIndexMsg(job.progress_message || "");
        if (ks.error_message) {
          setErr(ks.error_message);
          setPhase("failed");
          return;
        }
        if (ks.is_indexed) {
          setIndexProgress(100);
          setPhase("done");
          // Hand the freshly-indexed source back to the list and auto-close.
          onCreated?.(ks);
          setTimeout(() => { if (!cancelled) onClose(); }, 900);
          return;
        }
      } catch {
        // Transient — keep polling.
      }
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => { cancelled = true; clearInterval(id); };
  }, [phase, createdKsId]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!file || phase !== "pick" || kbFull) return;
    setErr(null);
    setPhase("uploading");
    setNetProgress(0);
    try {
      const res = await uploadDocumentSource(file, {
        chatbot: chatbotId,
        title:   title.trim() || undefined,
        onUploadProgress: (e) => {
          if (!e.total) return;
          setNetProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
        },
      });
      const created = res?.knowledge_source || res;
      setNetProgress(100);
      setCreatedKsId(created.id);
      // Inject the row into the list immediately so the user sees it appear,
      // then keep this modal open with the live indexing bar.
      onCreated?.(created);
      setPhase("indexing");
    } catch (e) {
      const data = e?.response?.data;
      const msg = data?.file?.[0] || data?.chatbot?.[0]
        || data?.detail || data?.message
        || (typeof data === "string" ? data : null)
        || "Upload failed.";
      setErr(msg);
      setPhase("pick");
    }
  };

  const busy = phase !== "pick";

  return (
    <>
      <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 14 }}>

        {/* KB character budget — always visible so the user knows where they
            stand before uploading. Hard-block banner when it's full. */}
        {phase === "pick" && charTracked && (kbFull ? <KbFullBanner /> : <KbBudgetGauge />)}

        {!file ? (
          <div
            onClick={() => !busy && inputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); if (!busy) setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              padding: "32px 20px", borderRadius: 12,
              border: `2px dashed ${dragging ? "var(--accent)" : "var(--hairline-2)"}`,
              background: dragging ? "var(--accent-50)" : "var(--surface-sunk)",
              cursor: busy ? "not-allowed" : "pointer",
              transition: "background 120ms, border-color 120ms",
              textAlign: "center",
            }}
          >
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: "var(--accent-50)", color: "var(--accent)",
              display: "grid", placeItems: "center", marginBottom: 10,
            }}>
              <UploadCloud size={20} />
            </div>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "var(--ink-800)" }}>
              {dragging ? "Drop the file to upload" : "Drag & drop a file here"}
            </p>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--ink-500)" }}>
              or <span style={{ color: "var(--accent)", fontWeight: 600 }}>click to browse</span>
              {" "}— PDF, DOCX, TXT · up to {MAX_UPLOAD_MB} MB
            </p>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT_ATTR}
              style={{ display: "none" }}
              onChange={onInputChange}
            />
          </div>
        ) : (
          <div style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "12px 14px",
            border: "1px solid var(--hairline-2)",
            borderRadius: 10,
            background: "var(--surface-sunk)",
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 9,
              background: "#EDE9FE", color: "#8B5CF6",
              display: "grid", placeItems: "center", flexShrink: 0,
            }}>
              <FileIcon size={16} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "var(--ink-900)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {file.name}
              </p>
              <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--ink-500)" }}>
                {fileExt(file.name).toUpperCase()} · {bytesLabel(file.size)}
              </p>
            </div>
            {phase === "pick" && (
              <button
                onClick={() => { setFile(null); setNetProgress(0); }}
                title="Remove"
                style={{
                  width: 28, height: 28, borderRadius: 7, border: "none",
                  background: "transparent", color: "var(--ink-500)", cursor: "pointer",
                  display: "grid", placeItems: "center",
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {phase === "pick" && (
          <ModalField label="Title (optional)">
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Refund policy v3"
              style={inputStyle}
              // 80 matches the auto-derived truncation above so the cap is
              // consistent whether the user types the title or accepts the
              // filename-derived default. Previous 500 produced rows whose
              // titles overflowed the chat-bubble UI downstream.
              maxLength={80}
            />
          </ModalField>
        )}

        {/* Network upload progress (small file → instant) */}
        {phase === "uploading" && (
          <ProgressRow
            label="Uploading file"
            pct={netProgress}
            hint={netProgress < 100 ? "Sending to the server…" : "Almost there…"}
          />
        )}

        {/* Live ingest progress (extracting → chunking → embedding) */}
        {phase === "indexing" && (
          <ProgressRow
            label="Indexing for this agent"
            pct={indexProgress}
            hint={indexMsg || "Extracting text, chunking, and embedding…"}
          />
        )}

        {phase === "done" && (
          <div style={{
            padding: "10px 12px", borderRadius: 10,
            background: "var(--green-50)", color: "var(--green)",
            fontSize: 12.5, display: "flex", alignItems: "center", gap: 8,
          }}>
            <CheckCircle2 size={14} /> Indexed. Your agent can answer from this document now.
          </div>
        )}

        {phase === "pick" && (
          <p style={{ margin: 0, fontSize: 12, color: "var(--ink-500)", lineHeight: 1.5 }}>
            We'll extract text from the file, split it into chunks, and embed them so your bot can answer from it.
          </p>
        )}

        {phase !== "done" && (
          <p style={{ margin: 0, fontSize: 11.5, color: "var(--ink-500)" }}>
            You can close this dialog at any time — indexing keeps running in the background.
          </p>
        )}

        {err && <ModalError>{err}</ModalError>}
      </div>

      <ModalFooter>
        {phase === "pick" ? (
          <>
            <ModalCancelButton onClick={onClose}>Cancel</ModalCancelButton>
            <ModalPrimaryButton onClick={submit} disabled={!file || kbFull}>
              Upload &amp; Index
            </ModalPrimaryButton>
          </>
        ) : (
          <ModalCancelButton onClick={onClose}>Close</ModalCancelButton>
        )}
      </ModalFooter>
    </>
  );
}

// ── Paste-text tab ─────────────────────────────────────────────────────────────
// Mirrors DocumentTab's "stays open through indexing" flow, minus the upload:
//   1. Type/paste text → Add & Index
//   2. POST creates the source + queued job → switch to "indexing"
//   3. Poll the KS every 2s; render live progress
//   4. On indexed / error → final state + auto-dismiss
const TEXT_MIN_CHARS = 20;
const TEXT_MAX_CHARS = 100_000;

function TextTab({ chatbotId, onCreated, onClose, onBusyChange }) {
  const [title,   setTitle]   = useState("");
  const [content, setContent] = useState("");
  // phase: "edit" → "indexing" → "done" | "failed"
  const [phase,        setPhase]        = useState("edit");
  const [indexProgress,setIndexProgress]= useState(0);
  const [indexMsg,     setIndexMsg]     = useState("");
  const [err,          setErr]          = useState(null);
  const [createdKsId,  setCreatedKsId]  = useState(null);

  useEffect(() => {
    const busy = phase === "indexing";
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [phase, onBusyChange]);

  // Poll the new KS until indexed (or error).
  useEffect(() => {
    if (phase !== "indexing" || !createdKsId) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const ks = await getKnowledgeSource(createdKsId);
        if (cancelled) return;
        const job = ks.latest_job || {};
        setIndexProgress(job.progress_percentage ?? indexProgress);
        setIndexMsg(job.progress_message || "");
        if (ks.error_message) { setErr(ks.error_message); setPhase("failed"); return; }
        if (ks.is_indexed) {
          setIndexProgress(100);
          setPhase("done");
          onCreated?.(ks);
          setTimeout(() => { if (!cancelled) onClose(); }, 900);
        }
      } catch { /* transient — keep polling */ }
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => { cancelled = true; clearInterval(id); };
  }, [phase, createdKsId]); // eslint-disable-line react-hooks/exhaustive-deps

  const trimmed = content.trim();
  const tooShort = trimmed.length > 0 && trimmed.length < TEXT_MIN_CHARS;
  const tooLong  = trimmed.length > TEXT_MAX_CHARS;

  // Character-cap awareness. Pasted text is ingested ~1:1, so trimmed.length
  // is a close estimate of what this will add. Block submit when it would
  // exceed remaining headroom (the text pipeline rejects an over-cap snippet
  // wholesale, so catching it here saves a doomed job) or when the KB is full.
  const { tracked: charTracked, headroom, full: kbFull } = useCharBudget();
  const estChars   = trimmed.length;
  const overBudget = charTracked && headroom != null && estChars > headroom;
  const canSubmit  = trimmed.length >= TEXT_MIN_CHARS && !tooLong
    && phase === "edit" && !kbFull && !overBudget;

  const submit = async () => {
    if (!canSubmit) return;
    setErr(null);
    setPhase("indexing");
    try {
      const res = await createTextSource({
        chatbot: chatbotId,
        content: trimmed,
        title:   title.trim() || undefined,
      });
      const created = res?.knowledge_source || res;
      setCreatedKsId(created.id);
      onCreated?.(created);
    } catch (e) {
      const data = e?.response?.data;
      const msg = data?.content?.[0] || data?.chatbot?.[0]
        || data?.detail || data?.message
        || (typeof data === "string" ? data : null)
        || "Could not add text.";
      setErr(msg);
      setPhase("edit");
    }
  };

  return (
    <>
      <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
        {phase === "edit" && (
          <>
            {charTracked && (kbFull ? <KbFullBanner /> : (
              <KbBudgetGauge over={overBudget}>
                {estChars > 0 && headroom != null && (
                  <p style={{
                    margin: "8px 0 0", fontSize: 11.5,
                    color: overBudget ? "var(--red)" : "var(--ink-500)",
                  }}>
                    {overBudget
                      ? `This text (~${estChars.toLocaleString()} characters) is more than your ~${headroom.toLocaleString()} free. Trim it or upgrade to add more.`
                      : `This text uses ~${estChars.toLocaleString()} characters (you have ~${headroom.toLocaleString()} free).`}
                  </p>
                )}
              </KbBudgetGauge>
            ))}
            <ModalField label="Title (optional)">
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Shipping FAQ"
                style={inputStyle}
                maxLength={80}
              />
            </ModalField>
            <ModalField label="Text">
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="Paste or type the content your agent should know — an FAQ, a policy, product notes…"
                rows={10}
                style={{ ...inputStyle, resize: "vertical", minHeight: 160, lineHeight: 1.5, fontFamily: "inherit" }}
              />
            </ModalField>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: tooLong ? "var(--red)" : "var(--ink-500)" }}>
              <span>{tooShort ? `At least ${TEXT_MIN_CHARS} characters.` : "Split very long content into multiple text sources."}</span>
              <span style={{ fontVariantNumeric: "tabular-nums" }}>{trimmed.length.toLocaleString()} / {TEXT_MAX_CHARS.toLocaleString()}</span>
            </div>
          </>
        )}

        {phase === "indexing" && (
          <ProgressRow
            label="Indexing for this agent"
            pct={indexProgress}
            hint={indexMsg || "Chunking and embedding your text…"}
          />
        )}

        {phase === "done" && (
          <div style={{
            padding: "10px 12px", borderRadius: 10,
            background: "var(--green-50)", color: "var(--green)",
            fontSize: 12.5, display: "flex", alignItems: "center", gap: 8,
          }}>
            <CheckCircle2 size={14} /> Indexed. Your agent can answer from this text now.
          </div>
        )}

        {phase !== "done" && phase !== "edit" && (
          <p style={{ margin: 0, fontSize: 11.5, color: "var(--ink-500)" }}>
            You can close this dialog at any time — indexing keeps running in the background.
          </p>
        )}

        {err && <ModalError>{err}</ModalError>}
      </div>

      <ModalFooter>
        {phase === "edit" ? (
          <>
            <ModalCancelButton onClick={onClose}>Cancel</ModalCancelButton>
            <ModalPrimaryButton onClick={submit} disabled={!canSubmit}>Add &amp; Index</ModalPrimaryButton>
          </>
        ) : (
          <ModalCancelButton onClick={onClose}>Close</ModalCancelButton>
        )}
      </ModalFooter>
    </>
  );
}

// Edit an existing text source — title + content, with re-index on content change.
function EditTextModal({ source, onClose, onSaved }) {
  const [title,   setTitle]   = useState(source.name || "");
  const [content, setContent] = useState(source.textContent || "");
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !saving) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const trimmed = content.trim();
  const tooLong = trimmed.length > TEXT_MAX_CHARS;
  const canSave = trimmed.length >= TEXT_MIN_CHARS && !tooLong && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true); setErr(null);
    try {
      const res = await updateTextSource(source.id, {
        title:   title.trim() || undefined,
        content: trimmed,
      });
      toast.success(res?.reindexed ? "Text updated. Re-indexing…" : "Text source updated.");
      onSaved?.(res?.knowledge_source || null);
      onClose();
    } catch (e) {
      const data = e?.response?.data;
      const msg = data?.content?.[0] || data?.detail
        || (e?.response?.status === 409 ? "Still indexing — try again in a moment." : "Could not save.");
      setErr(msg);
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog" aria-modal="true"
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
      onClick={e => { if (e.target === e.currentTarget && !saving) onClose(); }}
    >
      <div style={{ background: "var(--surface)", borderRadius: 16, width: "100%", maxWidth: 720, boxShadow: "var(--shadow-lg)" }}>
        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid var(--hairline)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>Edit text source</h3>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)", padding: 4 }}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
          <ModalField label="Title">
            <input value={title} onChange={e => setTitle(e.target.value)} style={inputStyle} maxLength={80} />
          </ModalField>
          <ModalField label="Text">
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={12}
              style={{ ...inputStyle, resize: "vertical", minHeight: 200, lineHeight: 1.5, fontFamily: "inherit" }}
            />
          </ModalField>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: tooLong ? "var(--red)" : "var(--ink-500)" }}>
            <span>Editing the text re-indexes this source.</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{trimmed.length.toLocaleString()} / {TEXT_MAX_CHARS.toLocaleString()}</span>
          </div>
          {err && <ModalError>{err}</ModalError>}
        </div>
        <ModalFooter>
          <ModalCancelButton onClick={onClose} disabled={saving}>Cancel</ModalCancelButton>
          <ModalPrimaryButton onClick={save} disabled={!canSave}>{saving ? "Saving…" : "Save changes"}</ModalPrimaryButton>
        </ModalFooter>
      </div>
    </div>
  );
}

function ProgressRow({ label, pct, hint }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--ink-700)", marginBottom: 4, fontWeight: 600 }}>
        <span>{label}</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{pct ?? 0}%</span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: "var(--surface-sunk)", overflow: "hidden" }}>
        <div style={{
          width: `${Math.max(2, pct || 0)}%`, height: "100%",
          background: "var(--accent)",
          transition: "width 200ms ease-out",
        }} />
      </div>
      {hint && (
        <p style={{ margin: "6px 0 0", fontSize: 11.5, color: "var(--ink-500)" }}>{hint}</p>
      )}
    </div>
  );
}

// ── Modal building blocks ─────────────────────────────────────────────────────

const inputStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 8,
  border: "1px solid var(--hairline-2)", fontSize: 13,
  background: "var(--surface)", outline: "none", color: "var(--ink-800)",
  boxSizing: "border-box",
};

function ModalField({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-700)" }}>{label}</label>
      {children}
    </div>
  );
}

function ModalError({ children }) {
  return (
    <div style={{ padding: "8px 10px", borderRadius: 8, background: "var(--red-50)", color: "var(--red)", fontSize: 12 }}>
      {children}
    </div>
  );
}

function ModalFooter({ children }) {
  return (
    <div style={{ padding: "0 24px 20px", display: "flex", gap: 8, justifyContent: "flex-end" }}>
      {children}
    </div>
  );
}

function ModalCancelButton({ children, onClick, disabled }) {
  return (
    <button
      onClick={onClick} disabled={disabled}
      style={{
        padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600,
        background: "var(--surface)", border: "1px solid var(--hairline-2)",
        color: "var(--ink-700)", cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      {children}
    </button>
  );
}

function ModalPrimaryButton({ children, onClick, disabled }) {
  return (
    <button
      onClick={onClick} disabled={disabled}
      style={{
        padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600,
        background: "var(--accent)", color: "#fff",
        border: "none", cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.7 : 1,
      }}
    >
      {children}
    </button>
  );
}

// ── Source row ────────────────────────────────────────────────────────────────

function SourceRow({ source, onDelete, onRecrawl, onTogglePause, onAddPages, onEdit, busy }) {
  const [hovered, setHovered] = useState(false);
  const type   = TYPE_META[source.type]  || TYPE_META.text;
  const status = STATUS[source.status]   || STATUS.ready;
  const TypeIcon = type.icon;
  const canRecrawl = source.type === "website" && source.status !== "processing" && source.isActive;
  const canEdit    = source.type === "text" && source.status !== "processing";
  const isEmpty    = source.status === "empty";
  // Muted-look styling when paused so paused rows visually drop back from
  // the active ones — they're excluded from answers.
  const muted      = !source.isActive;

  // Build a compact meta line: pages · words · updated. Drop the inline
  // type pill (the row icon already encodes type) and the separate ext
  // chip (it's already in the filename). Less noise, same info.
  const metaParts = [];
  if (source.pages > 0)        metaParts.push(`${source.pages} page${source.pages === 1 ? "" : "s"}`);
  if (source.characters !== "—") metaParts.push(`${source.characters} characters`);
  if (source.fileSize != null) metaParts.push(bytesLabel(source.fileSize));
  metaParts.push(`updated ${source.updatedAt}`);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto",
        gap: 14, alignItems: "center",
        padding: "14px 20px",
        borderTop: "1px solid var(--hairline)",
        background: hovered ? "var(--surface-sunk)" : "transparent",
        opacity: muted ? 0.6 : 1,
        transition: "background 120ms ease",
      }}
    >
      {/* Left column: icon + name + meta. The row collapses to two columns
          (content | status+actions) so light/dark themes don't drift. */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9, flexShrink: 0,
          background: TINT_BG, display: "grid", placeItems: "center",
        }}>
          <TypeIcon size={16} color={tokens.primary[500]} strokeWidth={2} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span style={{
              fontSize: 13.5, fontWeight: 600, color: "var(--ink-900)",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {source.name}
            </span>
            {source.url && (
              <a href={source.url} target="_blank" rel="noopener noreferrer"
                style={{ color: "var(--ink-400)", display: "flex" }}
                aria-label="Open source URL"
              >
                <ExternalLink size={11} />
              </a>
            )}
          </div>
          <div style={{
            marginTop: 2, fontSize: 11.5, color: "var(--ink-500, #64748B)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {metaParts.join(" · ")}
          </div>

          {/* Inline progress bar — only while crawling/indexing. */}
          {source.status === "processing" && typeof source.progress === "number" && (
            <div style={{ marginTop: 8, maxWidth: 360 }}>
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                marginBottom: 4,
              }}>
                <span style={{
                  fontSize: 10.5, fontWeight: 700, color: "var(--accent)",
                  textTransform: "uppercase", letterSpacing: "0.05em",
                }}>
                  {source.progressMsg
                    ? source.progressMsg
                    : (source.type === "website" ? "Crawling & indexing…" : "Indexing…")}
                </span>
                <span style={{
                  fontSize: 11, fontWeight: 700, color: "var(--accent)",
                  fontVariantNumeric: "tabular-nums",
                }}>
                  {Math.round(source.progress)}%
                </span>
              </div>
              <div style={{
                height: 6, borderRadius: 99,
                background: "var(--surface-sunk)", overflow: "hidden",
              }}>
                <div style={{
                  width: `${Math.max(2, source.progress)}%`, height: "100%",
                  background: "linear-gradient(90deg, var(--accent-300, #93C5FD), var(--accent))",
                  borderRadius: 99,
                  position: "relative", overflow: "hidden",
                  transition: "width 300ms ease-out",
                }}>
                  <div style={{
                    position: "absolute", inset: 0,
                    background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)",
                    animation: "src-row-shimmer 1.6s linear infinite",
                  }} />
                </div>
              </div>
              <style>{`@keyframes src-row-shimmer { 0%{transform:translateX(-100%)} 100%{transform:translateX(100%)} }`}</style>
            </div>
          )}
        </div>
      </div>

      {/* Right column: hover-revealed actions + status pill. */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {/* Empty-row "Add pages/content" CTA stays always-visible — it's
            the only action that meaningfully moves the user forward on an
            empty source, so hiding it on hover would defeat the purpose. */}
        {isEmpty && (
          <button
            onClick={() => onAddPages?.(source)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              padding: "5px 10px", borderRadius: 7,
              border: `1px solid ${TINT_BORDER}`,
              background: TINT_BG, color: TINT_TEXT,
              fontSize: 11.5, fontWeight: 700, cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <Plus size={12} /> {source.type === "website" ? "Add pages" : "Add content"}
          </button>
        )}

        <div style={{
          display: "flex", gap: 4,
          opacity: hovered ? 1 : 0,
          pointerEvents: hovered ? "auto" : "none",
          transition: "opacity 120ms ease",
        }}>
          <ActionBtn
            onClick={() => onTogglePause(source)}
            title={source.isActive ? "Pause this source (exclude from answers)" : "Resume this source"}
          >
            {source.isActive ? <Pause size={13} /> : <Play size={13} />}
          </ActionBtn>
          {canRecrawl && (
            <ActionBtn
              onClick={() => onRecrawl(source.id)}
              title="Re-crawl this source"
              disabled={busy}
            >
              <RefreshCw size={13} style={busy ? { animation: "spin 1s linear infinite" } : undefined} />
            </ActionBtn>
          )}
          {canEdit && (
            <ActionBtn onClick={() => onEdit?.(source)} title="Edit text">
              <Pencil size={13} />
            </ActionBtn>
          )}
          <ActionBtn onClick={() => onDelete(source)} title="Remove or delete…" danger>
            <Trash2 size={13} />
          </ActionBtn>
        </div>

        {/* Dot-or-spinner status pill — matches the design language. */}
        <StatusPill source={source} />
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// Remove-or-delete chooser. Opened from a source row's trash action. Presents
// the two distinct outcomes explicitly instead of silently doing one:
//   • Remove from this agent → detach (source stays in the Library)
//   • Delete permanently     → deleteKnowledgeSource (gone for every agent)
const rodOptionCard = (danger) => ({
  display: "flex", alignItems: "center", gap: 11, width: "100%",
  padding: "12px 14px", borderRadius: 12, textAlign: "left",
  border: `1px solid ${danger ? "#FECDCA" : "var(--hairline-2, #E5E7EB)"}`,
  background: danger ? "#FFFBFA" : "var(--surface, #fff)",
  cursor: "pointer",
});

function RemoveOrDeleteModal({ source, busy, onRemove, onDelete, onClose }) {
  if (!source) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        zIndex: 60, display: "flex", alignItems: "center",
        justifyContent: "center", padding: 24,
      }}
    >
      <div style={{
        background: "var(--surface, #fff)", borderRadius: 16, width: "100%",
        maxWidth: 460, boxShadow: "var(--shadow-lg, 0 20px 50px rgba(0,0,0,0.25))",
        overflow: "hidden",
      }}>
        <div style={{ padding: "20px 22px 6px" }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900, #111827)" }}>
            Remove “{source.name}”?
          </h3>
          <p style={{ margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "var(--ink-600, #4B5563)" }}>
            Pick how far this goes.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "12px 22px 18px" }}>
          <button type="button" disabled={busy} onClick={() => onRemove(source.id)} style={rodOptionCard(false)}>
            <Unlink size={17} color="var(--ink-500, #6B7280)" style={{ flexShrink: 0 }} />
            <span>
              <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "var(--ink-900, #111827)" }}>
                Remove from this agent
              </span>
              <span style={{ display: "block", fontSize: 12, color: "var(--ink-500, #6B7280)" }}>
                Unlinks it here only. Stays in your Library and any other agents using it.
              </span>
            </span>
          </button>

          <button type="button" disabled={busy} onClick={() => onDelete(source.id)} style={rodOptionCard(true)}>
            <Trash2 size={17} color="#B42318" style={{ flexShrink: 0 }} />
            <span>
              <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "#B42318" }}>
                Delete permanently
              </span>
              <span style={{ display: "block", fontSize: 12, color: "var(--ink-500, #6B7280)" }}>
                Erases the trained content for every agent that uses it. Can’t be undone.
              </span>
            </span>
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", padding: "0 22px 18px" }}>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            style={{
              background: "none", border: "none", fontSize: 13, fontWeight: 600,
              color: "var(--ink-500, #6B7280)", cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            {busy ? "Working…" : "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Status pill — small dot + label for steady states, a spinner for
// processing. Labels branch on source type so a website "processes" as
// "Crawling" while a doc reads as "Indexing".
function StatusPill({ source }) {
  const status = STATUS[source.status] || STATUS.ready;
  const isProcessing = source.status === "processing";
  const label = isProcessing
    ? (source.type === "website" ? "Crawling" : "Indexing")
    : status.label;
  return (
    <span
      title={source.progressMsg || undefined}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "4px 10px 4px 8px", borderRadius: 100,
        fontSize: 12, fontWeight: 600,
        background: status.bg, color: status.color,
        whiteSpace: "nowrap",
      }}
    >
      {isProcessing ? (
        <Loader2 size={11} style={{ animation: "src-status-spin 1.2s linear infinite" }} />
      ) : (
        <span style={{
          width: 6, height: 6, borderRadius: "50%",
          background: status.color, display: "inline-block",
        }} />
      )}
      {label}
      {isProcessing && typeof source.progress === "number" && (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          · {Math.round(source.progress)}%
        </span>
      )}
      <style>{`@keyframes src-status-spin { to { transform: rotate(360deg); } }`}</style>
    </span>
  );
}

function ActionBtn({ children, onClick, title, danger, disabled }) {
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      style={{
        width: 30, height: 30, borderRadius: 7,
        display: "grid", placeItems: "center",
        background: "none", border: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        color: danger ? "var(--red)" : "var(--ink-500)",
        transition: "background 120ms",
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = danger ? "var(--red-50)" : "var(--surface-sunk)"; }}
      onMouseLeave={e => e.currentTarget.style.background = "none"}
    >
      {children}
    </button>
  );
}

// ── Main page (bot-scoped) ────────────────────────────────────────────────────

// Live-progress polling cadence + safety caps. 3s was aggressive and produced
// a request storm any time a stuck source was left in `is_processing=true`
// without an `error_message` (e.g. when a worker is hard-killed before the
// _handle_failure path runs). 5s smooths the request rate without making
// progress feel stale; the hard caps below stop a stuck source from polling
// the user's session to death.
const PROCESSING_POLL_MS  = 5000;
const PROCESSING_POLL_MAX_MS  = 10 * 60 * 1000;  // 10 minutes total
const PROCESSING_POLL_MAX_HITS = 200;            // 200 polls / ~17 min wall

export default function SourcesPage() {
  const ctx = useContext(ChatbotContext) || {};
  const chatbotId   = ctx.chatbotId;
  const chatbotName = ctx.chatbotName || "this agent";

  const [typeFilter, setTypeFilter] = useState("all");
  const [showModal,  setShowModal]  = useState(false);
  const [modalTab,   setModalTab]   = useState("website");
  const [sources,    setSources]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [recrawling, setRecrawling] = useState({});
  const [editSource, setEditSource] = useState(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [showReuse,  setShowReuse]  = useState(false);
  // Source pending a remove/delete decision (opens RemoveOrDeleteModal), plus
  // an in-flight flag so the modal buttons disable while the request runs.
  const [pendingRemove, setPendingRemove] = useState(null);
  const [removeBusy,     setRemoveBusy]     = useState(false);

  // Free tier ships max_documents=0 — document upload + paste text are both
  // gated behind the documents cap, so a 0 cap means "feature not in plan".
  const { getUsage } = useSubscription();
  const docsLocked = (getUsage("documents")?.max ?? 0) === 0;

  // `silent` refreshes the list without the full-page skeleton — used when we
  // just want the newest server state to appear (e.g. after the Add-source
  // modal closes mid-build, so the in-progress source shows up right away).
  const reload = async (silent = false) => {
    if (!chatbotId) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await listKnowledgeSources({ chatbot: chatbotId });
      const rows = Array.isArray(data) ? data : (data.results || []);
      setSources(rows.map(mapSource));
    } catch (err) {
      setError(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { reload(); }, [chatbotId]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Poll while any source is processing so progress ticks live.
  // SAFETY: capped on both wall-clock time AND poll count, so a backend row
  // stuck in `is_processing=true` (e.g. from a worker hard-kill that bypassed
  // the failure handler) can't trap the user in an infinite request storm.
  const hasProcessing = sources.some(s => s.status === "processing");
  useEffect(() => {
    if (!hasProcessing || !chatbotId) return;
    const startedAt = Date.now();
    let hits = 0;
    const id = setInterval(() => {
      hits += 1;
      if (hits > PROCESSING_POLL_MAX_HITS ||
          Date.now() - startedAt > PROCESSING_POLL_MAX_MS) {
        clearInterval(id);
        // One last refresh so the UI doesn't get stuck on stale data.
        listKnowledgeSources({ chatbot: chatbotId })
          .then(data => {
            const rows = Array.isArray(data) ? data : (data.results || []);
            setSources(rows.map(mapSource));
          })
          .catch(() => {});
        return;
      }
      listKnowledgeSources({ chatbot: chatbotId })
        .then(data => {
          const rows = Array.isArray(data) ? data : (data.results || []);
          setSources(rows.map(mapSource));
        })
        .catch(() => {});
    }, PROCESSING_POLL_MS);
    return () => clearInterval(id);
  }, [hasProcessing, chatbotId]);

  const filtered = useMemo(() =>
    typeFilter === "all" ? sources : sources.filter(s => s.type === typeFilter),
    [sources, typeFilter]
  );

  const totalChars = useMemo(() =>
    (filtered.filter(s => s.status === "ready" && s.isActive).reduce((sum, s) => sum + (s.charactersRaw || 0), 0) / 1000).toFixed(1),
    [filtered]
  );

  // REMOVE (detach) — unlinks this agent's connection only. The trained source
  // and its embeddings stay in the account Library for other agents.
  const handleDetach = async (id) => {
    setRemoveBusy(true);
    const prev = sources;
    setSources(prev.filter(s => s.id !== id));
    try {
      await detachSource(id, chatbotId);
      toast.success("Removed from this agent. Still in your Library.");
      setPendingRemove(null);
    } catch {
      setSources(prev);
      toast.error("Could not remove the source.");
    } finally {
      setRemoveBusy(false);
    }
  };

  // DELETE — permanent and account-wide. Erases the trained content for EVERY
  // agent that uses it. This is the destructive option, gated by the modal.
  const handleDeletePermanent = async (id) => {
    setRemoveBusy(true);
    const prev = sources;
    setSources(prev.filter(s => s.id !== id));
    try {
      await deleteKnowledgeSource(id);
      toast.success("Deleted permanently.");
      setPendingRemove(null);
    } catch (e) {
      setSources(prev);
      toast.error(e?.response?.data?.detail || "Couldn't delete the source.");
    } finally {
      setRemoveBusy(false);
    }
  };

  // Attach existing library sources — instant, no retraining.
  const handleAttach = async (sourceIds) => {
    try {
      await Promise.all(sourceIds.map((sid) => attachSource(sid, chatbotId)));
      toast.success("Attached — ready immediately, no retraining needed.");
      reload();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't attach the source.");
      throw e;
    }
  };

  const fetchLibrary = async () => listLibrary({ chatbot: chatbotId });

  const handleCreated = (created) => {
    if (created) {
      setSources(prev => [mapSource(created), ...prev.filter(s => s.id !== created.id)]);
    } else {
      reload();
    }
  };

  const handleRecrawl = async (id) => {
    setRecrawling(prev => ({ ...prev, [id]: true }));
    setSources(prev => prev.map(s => s.id === id ? { ...s, status: "processing" } : s));
    try {
      await recrawlKnowledgeSource(id);
      toast.success("Re-crawl queued.");
      setTimeout(reload, 800);
    } catch (e) {
      const msg = e?.response?.data?.detail
        || (e?.response?.status === 409 ? "A build is already running for this source." : "Could not start re-crawl.");
      toast.error(msg);
      reload();
    } finally {
      setRecrawling(prev => {
        const next = { ...prev }; delete next[id]; return next;
      });
    }
  };

  // Pause / resume — flip is_active server-side. Optimistic.
  const handleTogglePause = async (source) => {
    const wantActive = !source.isActive;
    const prev = sources;
    setSources(prev.map(s => s.id === source.id ? { ...s, isActive: wantActive, status: wantActive ? (s.status === "paused" ? "ready" : s.status) : "paused" } : s));
    try {
      // Per-attachment pause: silences this source for THIS agent only.
      await setAttachmentActive(source.id, chatbotId, wantActive);
      toast.success(wantActive ? "Source resumed." : "Source paused for this agent. Other agents using it are unaffected.");
    } catch {
      setSources(prev);
      toast.error("Could not update source.");
    }
  };

  const handleAddPages = (source) => {
    // Empty-row CTA — open the modal pre-targeted at the matching tab.
    setModalTab(
      source.type === "website" ? "website"
        : source.type === "text" ? "text"
        : "document"
    );
    setShowModal(true);
  };

  const handleEdit = (source) => setEditSource(source);

  const handleEdited = (updated) => {
    if (updated) {
      setSources(prev => prev.map(s => s.id === updated.id ? mapSource(updated) : s));
    } else {
      reload();
    }
  };

  const openModal = (tab) => {
    // Locked features short-circuit to the upgrade flow instead of the form.
    if (docsLocked && (tab === "document" || tab === "text")) {
      setUpgradeOpen(true);
      return;
    }
    setModalTab(tab || "website");
    setShowModal(true);
  };

  // Guardrail: this page is only meaningful inside a bot's edit flow.
  if (!chatbotId) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--ink-500)", fontSize: 13 }}>
        Open an agent to manage its knowledge sources.
      </div>
    );
  }

  const noSourcesAtAll = !loading && sources.length === 0;

  const totalSources = sources.length;
  const subtitle = noSourcesAtAll
    ? "Ground answers in your own content."
    : <>
        {totalSources} {totalSources === 1 ? "source" : "sources"} · {totalChars}k characters
        {error && <span style={{ color: "var(--red)", marginLeft: 8 }}>· failed to load</span>}
      </>;

  return (
    <>
      <TabHeader
        title="Knowledge"
        subtitle={subtitle}
        actions={
          // Filter tabs replace the dropdown + Add-source button. The
          // launchers below the header own the "add" affordance now —
          // duplicating it in the corner felt redundant once the cards
          // are always visible above the list.
          !noSourcesAtAll ? (
            <FilterTabs value={typeFilter} onChange={setTypeFilter} />
          ) : null
        }
      />

      <TabBody wide>
        {/* Limit callouts ride at the top regardless of empty state — if
            you're already over quota you need to see it before you reach
            for the launcher cards. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
          {/* Characters is the real KB cap — surface it first so a user at
              the wall sees it before reaching for a launcher card. */}
          <UsageLimitCallout
            metric="characters"
            warningCopy="You're close to your knowledge-base character limit. Delete a source to free room, or upgrade."
            blockedCopy="Your knowledge base is full. Delete a source below to free characters, or upgrade for a higher limit."
          />
          <UsageLimitCallout
            metric="documents"
            blockedCopy="Delete a document below to free room, or upgrade to add more."
          />
          <UsageLimitCallout
            metric="pages"
            blockedCopy="Delete a website source below to free room, or upgrade for more pages."
          />
        </div>

        {loading ? (
          <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--ink-400)", fontSize: 13 }}>
            Loading sources…
          </div>
        ) : noSourcesAtAll ? (
          <SourcesEmpty
            chatbotName={chatbotName}
            onAdd={openModal}
            onReuse={() => setShowReuse(true)}
            error={error}
            docsLocked={docsLocked}
          />
        ) : (
          <>
            <LauncherRow onAdd={openModal} onReuse={() => setShowReuse(true)} docsLocked={docsLocked} />

            <div style={{
              background: "var(--surface)",
              border: "1px solid var(--hairline)",
              borderRadius: 12, overflow: "hidden",
            }}>
              {/* Two-column SOURCE / STATUS header — no Type column, no
                  separate action column. Actions hover-reveal on rows. */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 14,
                padding: "10px 20px",
                background: "var(--surface-sunk)",
                fontSize: 10.5, fontWeight: 700, letterSpacing: "0.07em",
                color: "var(--ink-500)", textTransform: "uppercase",
              }}>
                <span>Source</span>
                <span>Status</span>
              </div>

              {filtered.length === 0 ? (
                <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--ink-500)", fontSize: 13 }}>
                  No {FILTERS.find(f => f.value === typeFilter)?.label.toLowerCase()} sources.
                  {" "}Use the launchers above to add one.
                </div>
              ) : (
                filtered.map(s => (
                  <SourceRow /* onDelete opens the remove-or-delete chooser */
                    key={s.id}
                    source={s}
                    onDelete={setPendingRemove}
                    onRecrawl={handleRecrawl}
                    onTogglePause={handleTogglePause}
                    onAddPages={handleAddPages}
                    onEdit={handleEdit}
                    busy={!!recrawling[s.id]}
                  />
                ))
              )}
            </div>
          </>
        )}
      </TabBody>

      {showModal && (
        <AddSourceModal
          onClose={() => {
            setShowModal(false);
            // A build may still be running server-side ("keeps running in the
            // background"). Silently refresh so the in-progress source appears
            // as a processing row instead of the empty state; the processing
            // poll then ticks it live to done.
            reload(true);
          }}
          onCreated={handleCreated}
          chatbotId={chatbotId}
          defaultTab={modalTab}
          docsLocked={docsLocked}
          onUpgrade={() => { setShowModal(false); setUpgradeOpen(true); }}
        />
      )}

      {showReuse && (
        <ReusePickerModal
          fetchLibrary={fetchLibrary}
          onAttach={handleAttach}
          onClose={() => setShowReuse(false)}
          onAddNew={() => { setModalTab("website"); setShowModal(true); }}
        />
      )}

      {editSource && (
        <EditTextModal
          source={editSource}
          onClose={() => setEditSource(null)}
          onSaved={handleEdited}
        />
      )}

      {upgradeOpen && (
        <UpgradeModal
          tokens={kyloTokens}
          reason="documents"
          onClose={() => setUpgradeOpen(false)}
        />
      )}
      {pendingRemove && (
        <RemoveOrDeleteModal
          source={pendingRemove}
          busy={removeBusy}
          onRemove={handleDetach}
          onDelete={handleDeletePermanent}
          onClose={() => { if (!removeBusy) setPendingRemove(null); }}
        />
      )}
    </>
  );
}

// ── New presentation components ──────────────────────────────────────────

// Header filter tabs. Mutually exclusive group with `radiogroup` semantics
// so the keyboard story (arrow keys move focus between options, space
// activates) is wired automatically.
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

// Source-type launcher card. Used both above the populated list (always
// visible) and inset inside the empty-state hero card.
function SourceTypeCard({ icon: Icon, title, sub, onClick, disabled, locked = false }) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={locked ? "Available on paid plans — click to upgrade" : undefined}
      style={{
        position: "relative",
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
      {/* Premium "PRO" pill — top-right, the conventional spot for a
          locked/upgrade affordance on a feature tile. */}
      {locked && (
        <span style={{
          position: "absolute", top: 10, right: 10,
          display: "inline-flex", alignItems: "center", gap: 4,
          padding: "2px 8px", borderRadius: 999,
          background: "linear-gradient(135deg, #6366f1, #4f46e5)",
          color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: "0.04em",
        }}>
          <Lock size={9} /> PRO
        </span>
      )}
      <div style={{
        width: 38, height: 38, borderRadius: 10,
        background: TINT_BG, display: "grid", placeItems: "center",
      }}>
        <Icon size={18} color={tokens.primary[500]} strokeWidth={2} />
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--ink-900)" }}>
          {title}
        </p>
        <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--ink-500)", lineHeight: 1.5 }}>
          {locked ? "Upgrade to unlock" : sub}
        </p>
      </div>
    </button>
  );
}

function LauncherRow({ onAdd, onReuse, docsLocked = false }) {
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
        locked={docsLocked}
      />
      <SourceTypeCard
        icon={Type}
        title="Paste text"
        sub="Add a snippet or FAQ directly"
        onClick={() => onAdd("text")}
        locked={docsLocked}
      />
    </div>
  );
}

// Empty state — hero icon over ambient rings, then the same three
// launcher cards inset inside the card so users land on one obvious
// next action.
function SourcesEmpty({ chatbotName, onAdd, onReuse, error, docsLocked = false }) {
  return (
    <div style={{
      position: "relative",
      padding: "44px 28px 28px",
      border: "1px solid var(--hairline)", borderRadius: 16,
      background: "var(--surface)",
      overflow: "hidden",
    }}>
      {/* Ambient concentric rings — centred on the hero icon at
          (200, 72) in SVG coords (the icon plate is 56px tall, sitting
          on top of the card's 44px padding). Rings ripple symmetrically
          outward; the card's overflow:hidden clips whatever the top of
          the SVG extends past the card edge for the layered effect. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 220"
        style={{
          position: "absolute",
          top: 0, left: "50%", transform: "translateX(-50%)",
          width: 560, height: 280,
          pointerEvents: "none",
        }}
      >
        <defs>
          <radialGradient id="src-ring-fade" cx="50%" cy="32%" r="50%">
            <stop offset="0%"   stopColor={tokens.primary[500]} stopOpacity="0.35" />
            <stop offset="60%"  stopColor={tokens.primary[500]} stopOpacity="0.18" />
            <stop offset="100%" stopColor={tokens.primary[500]} stopOpacity="0" />
          </radialGradient>
        </defs>
        {[40, 65, 95, 130, 170, 215].map((r) => (
          <circle key={r} cx="200" cy="72" r={r}
            fill="none" stroke="url(#src-ring-fade)" strokeWidth="1" />
        ))}
      </svg>

      <div style={{ textAlign: "center", position: "relative" }}>
        <div style={{
          width: 56, height: 56, borderRadius: 14, margin: "0 auto 16px",
          background: TINT_BG, display: "grid", placeItems: "center",
          boxShadow: "0 0 0 6px var(--surface)",
        }}>
          <Database size={26} color={tokens.primary[500]} strokeWidth={2} />
        </div>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>
          No knowledge yet
        </p>
        <p style={{
          margin: "8px auto 24px", maxWidth: 480,
          fontSize: 13.5, color: "var(--ink-500)", lineHeight: 1.55,
        }}>
          Without a source, <strong style={{ color: "var(--ink-700)", fontWeight: 700 }}>{chatbotName}</strong>{" "}
          answers only from the model's general knowledge. Add a website to
          crawl or upload a document to ground its answers.
        </p>
        {error && (
          <p style={{ margin: "0 0 16px", fontSize: 12, color: "var(--red)" }}>
            Couldn't load existing sources — please refresh the page.
          </p>
        )}
      </div>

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
          locked={docsLocked}
        />
        <SourceTypeCard
          icon={Type}
          title="Paste text"
          sub="Add a snippet or FAQ directly"
          onClick={() => onAdd("text")}
          locked={docsLocked}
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
