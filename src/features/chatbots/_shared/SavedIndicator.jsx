// src/features/chatbots/_shared/SavedIndicator.jsx
//
// Tiny pill that reports the last-known save state. Designed to live next
// to a tab subtitle (see TabHeader) so it's always in the user's eye line
// without dominating the layout.
//
//   <SavedIndicator saving={true} />               → "Saving…"
//   <SavedIndicator savedAt="2026-06-09T10:00:00Z"/>→ "Saved 5s ago"
//   <SavedIndicator error="Network error"/>        → "Save failed"
//   <SavedIndicator />                              → renders nothing

import React, { useEffect, useState } from "react";
import { Check, AlertCircle, Loader2, Pencil } from "lucide-react";

function timeAgo(iso) {
  if (!iso) return "";
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 5)        return "just now";
  if (sec < 60)       return `${sec}s ago`;
  if (sec < 3600)     return `${Math.floor(sec / 60)}m ago`;
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function SavedIndicator({ saving, savedAt, error, unsaved }) {
  // Re-render once a second while the savedAt is recent so "just now → 3s
  // ago → 1m ago" ticks live without the parent having to manage it.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!savedAt || saving || error || unsaved) return;
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [savedAt, saving, error, unsaved]);

  if (saving) {
    return (
      <span style={pillStyle("var(--accent-50)", "var(--accent)")}>
        <Loader2 size={11} style={{ animation: "savedind-spin 0.9s linear infinite" }} />
        Saving…
        <style>{`@keyframes savedind-spin { to { transform: rotate(360deg); } }`}</style>
      </span>
    );
  }

  if (error) {
    return (
      <span style={pillStyle("var(--red-50, #FEE2E2)", "var(--red)")}
            title={typeof error === "string" ? error : undefined}>
        <AlertCircle size={11} /> Save failed
      </span>
    );
  }

  // Unsaved edits take priority over a stale "Saved" pill so the user always
  // sees that there's work to persist.
  if (unsaved) {
    return (
      <span style={pillStyle("var(--amber-50, #FEF3C7)", "var(--amber, #B45309)")}>
        <Pencil size={11} /> Unsaved changes
      </span>
    );
  }

  if (savedAt) {
    return (
      <span style={pillStyle("var(--green-50)", "var(--green)")}>
        <Check size={11} /> Saved {timeAgo(savedAt)}
      </span>
    );
  }

  return null;
}

function pillStyle(bg, fg) {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    padding: "2px 8px",
    borderRadius: 100,
    background: bg,
    color: fg,
    fontSize: 11.5,
    fontWeight: 600,
    lineHeight: 1.4,
    whiteSpace: "nowrap",
  };
}
