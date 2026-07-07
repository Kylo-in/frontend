// src/components/common/ConfirmDialog.jsx
//
// App-styled replacement for window.confirm — same design language as the
// rest of the modals (surface card, hairline borders, semantic buttons).
// Don't render this directly; call the promise wrapper instead:
//
//   import { confirm } from "@/lib/confirm";
//   if (!(await confirm({ title: "Delete source?", message: "…" }))) return;
//
// Props:
//   title         string — bold headline
//   message       string | node — body copy
//   confirmLabel  string — default "Confirm"
//   cancelLabel   string — default "Cancel"
//   danger        bool   — red confirm button (destructive actions). default true
//   onConfirm / onCancel

import React, { useEffect, useRef } from "react";
import { TriangleAlert } from "lucide-react";

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = true,
  onConfirm,
  onCancel,
}) {
  const confirmRef = useRef(null);

  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const btnBase = {
    padding: "9px 16px", borderRadius: 10, fontSize: 13, fontWeight: 700,
    fontFamily: "inherit", cursor: "pointer",
  };

  return (
    <div
      role="alertdialog" aria-modal="true" aria-label={title}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 9999, background: "rgba(17,24,39,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
      }}
    >
      <div style={{
        width: "100%", maxWidth: 440, background: "var(--surface)", borderRadius: 18,
        border: "1px solid var(--hairline)", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
        padding: 24,
      }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span style={{
            width: 38, height: 38, borderRadius: 12, flexShrink: 0,
            background: danger ? "var(--red-50, #fee2e2)" : "var(--amber-50, #fef3c7)",
            display: "grid", placeItems: "center",
          }}>
            <TriangleAlert size={18} style={{ color: danger ? "var(--red)" : "var(--amber, #b45309)" }} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 15.5, fontWeight: 800, color: "var(--ink-900)" }}>
              {title}
            </div>
            <div style={{ fontSize: 13, color: "var(--ink-500)", lineHeight: 1.55, marginTop: 4 }}>
              {message}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
          <button
            type="button" onClick={onCancel}
            style={{
              ...btnBase, background: "var(--surface)",
              border: "1px solid var(--hairline-2)", color: "var(--ink-700)",
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button" ref={confirmRef} onClick={onConfirm}
            style={{
              ...btnBase, border: "none", color: "#fff",
              background: danger ? "var(--red)" : "var(--accent)",
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
