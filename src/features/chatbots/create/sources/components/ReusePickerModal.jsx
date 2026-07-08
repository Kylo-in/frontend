// src/features/chatbots/create/sources/components/ReusePickerModal.jsx
//
// "Reuse from Library" — multi-select picker over the account's trained
// sources that are NOT yet attached to this bot. Attaching is instant
// (a link-row insert, no retraining), which is the entire point of the
// Library: train once, use everywhere.

import React, { useEffect, useMemo, useState } from "react";
import { Globe, FileText, Type, X, Loader2, LibraryBig, Check } from "lucide-react";

const TYPE_ICON = { website: Globe, document: FileText, text: Type };

const fmtSize = (s) => {
  if (s.pages != null) return `${s.pages} pages`;
  const n = s.characters;
  if (n == null) return "";
  if (n >= 1000) return `${Math.round(n / 1000)}K characters`;
  return `${n} characters`;
};

export default function ReusePickerModal({ fetchLibrary, onAttach, onClose, onAddNew }) {
  const [state, setState] = useState({ loading: true, sources: [] });
  const [picked, setPicked] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchLibrary()
      .then((rows) => { if (alive) setState({ loading: false, sources: rows || [] }); })
      .catch(() => { if (alive) setState({ loading: false, sources: [] }); });
    return () => { alive = false; };
  }, [fetchLibrary]);

  const candidates = useMemo(
    () => state.sources.filter((s) => !s.attached && s.is_indexed),
    [state.sources],
  );
  const pickedIds = Object.keys(picked).filter((id) => picked[id]);

  const attach = async () => {
    if (!pickedIds.length) return;
    setBusy(true);
    try { await onAttach(pickedIds); onClose(); }
    finally { setBusy(false); }
  };

  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 100, display: "grid", placeItems: "center",
        background: "rgba(15,23,42,0.45)",
      }}
    >
      <div role="dialog" aria-modal="true" style={{
        width: 520, maxWidth: "94vw", maxHeight: "84vh", display: "flex", flexDirection: "column",
        background: "var(--surface)", borderRadius: 18, border: "1px solid var(--hairline)",
        boxShadow: "0 24px 60px rgba(0,0,0,0.25)", overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "18px 20px 14px" }}>
          <div style={{
            width: 38, height: 38, borderRadius: 11, flexShrink: 0,
            background: "var(--accent-50)", display: "grid", placeItems: "center",
          }}>
            <LibraryBig size={18} style={{ color: "var(--accent)" }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)" }}>Reuse from Library</div>
            <div style={{ fontSize: 12.5, color: "var(--ink-500)", marginTop: 2 }}>
              Already trained — attaching is instant, no re-crawling or re-indexing.
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--ink-400)", padding: 4 }}>
            <X size={16} />
          </button>
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 12px" }}>
          {state.loading ? (
            <div style={{ display: "grid", placeItems: "center", padding: 40 }}>
              <Loader2 size={20} style={{ color: "var(--ink-400)", animation: "src-spin 1.2s linear infinite" }} />
            </div>
          ) : candidates.length === 0 ? (
            <div style={{ textAlign: "center", padding: "36px 20px" }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-800)", marginBottom: 4 }}>
                {state.sources.length === 0
                  ? "Your Library is empty"
                  : "All library sources are attached to this agent."}
              </div>
              <div style={{ fontSize: 12.5, color: "var(--ink-500)", marginBottom: 16 }}>
                Train something new — it lands in the Library for every agent.
              </div>
              {onAddNew && (
                <button type="button" onClick={() => { onClose(); onAddNew(); }} style={{
                  border: "1px solid var(--hairline)", background: "var(--surface)",
                  borderRadius: 10, padding: "8px 16px", fontSize: 13, fontWeight: 700,
                  fontFamily: "inherit", cursor: "pointer", color: "var(--accent)",
                }}>Add new source</button>
              )}
            </div>
          ) : (
            candidates.map((s) => {
              const Icon = TYPE_ICON[s.source_type] || Type;
              const on = !!picked[s.id];
              return (
                <button
                  key={s.id} type="button" aria-pressed={on}
                  onClick={() => setPicked((p) => ({ ...p, [s.id]: !p[s.id] }))}
                  style={{
                    display: "flex", alignItems: "center", gap: 12, width: "100%",
                    padding: "11px 10px", margin: "4px 0", borderRadius: 12, cursor: "pointer",
                    border: `1.5px solid ${on ? "var(--accent)" : "var(--hairline)"}`,
                    background: on ? "var(--accent-50)" : "var(--surface)",
                    fontFamily: "inherit", textAlign: "left",
                  }}
                >
                  <span style={{
                    width: 20, height: 20, borderRadius: 6, flexShrink: 0,
                    display: "grid", placeItems: "center",
                    border: `1.5px solid ${on ? "var(--accent)" : "var(--hairline-2)"}`,
                    background: on ? "var(--accent)" : "transparent",
                  }}>
                    {on && <Check size={13} style={{ color: "#fff" }} />}
                  </span>
                  <Icon size={16} style={{ color: "var(--ink-500)", flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{
                      display: "block", fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)",
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {s.title}
                    </span>
                    <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-500)" }}>
                      {[s.url, fmtSize(s)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {(s.used_by || []).length > 0 && (
                    <span style={{
                      flexShrink: 0, fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 99,
                      background: "var(--surface-sunk)", color: "var(--ink-500)",
                    }}>
                      Used by {s.used_by.length}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        {candidates.length > 0 && (
          <div style={{ display: "flex", gap: 8, padding: "14px 20px", borderTop: "1px solid var(--hairline)" }}>
            <button type="button" onClick={onClose} style={{
              flex: 1, padding: "10px 0", borderRadius: 11, cursor: "pointer",
              border: "1px solid var(--hairline)", background: "var(--surface)",
              fontSize: 13.5, fontWeight: 700, fontFamily: "inherit", color: "var(--ink-800)",
            }}>Cancel</button>
            <button
              type="button" disabled={!pickedIds.length || busy} onClick={attach}
              style={{
                flex: 2, padding: "10px 0", borderRadius: 11, border: "none",
                background: "var(--accent)", color: "#fff", fontSize: 13.5, fontWeight: 700,
                fontFamily: "inherit",
                cursor: !pickedIds.length || busy ? "not-allowed" : "pointer",
                opacity: !pickedIds.length || busy ? 0.55 : 1,
              }}
            >
              {busy
                ? "Attaching…"
                : pickedIds.length
                  ? `Attach ${pickedIds.length} source${pickedIds.length === 1 ? "" : "s"}`
                  : "Attach"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
