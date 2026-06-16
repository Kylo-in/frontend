// src/features/chatbots/_shared/EmptyState.jsx
//
// Friendly "nothing here yet" panel with a primary CTA. Used by tabs that
// need to invite a first action (no skills enabled, no flows defined,
// no sources attached, etc.).
//
//   <EmptyState
//     icon={Layers}
//     title="No knowledge yet"
//     description="Add a source so your bot can ground its answers."
//     primaryAction={{ label: "Add a website", onClick: openModal, icon: Globe }}
//     secondaryAction={{ label: "Upload a document", onClick: openModalDoc, icon: UploadCloud }}
//   />

import React from "react";

export default function EmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  tone = "accent",   // accent | neutral
  compact = false,
}) {
  const accent = tone === "accent";
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        padding: compact ? "28px 22px" : "44px 24px",
        borderRadius: 14,
        border: `1px dashed ${accent ? "var(--accent)" : "var(--hairline-2)"}`,
        background: accent ? "var(--accent-50)" : "var(--surface-sunk)",
      }}
    >
      {Icon && (
        <div
          style={{
            width: 52, height: 52, borderRadius: 14,
            background: accent ? "var(--surface)" : "var(--hairline)",
            color: accent ? "var(--accent)" : "var(--ink-500)",
            display: "grid", placeItems: "center",
            marginBottom: 14,
            boxShadow: accent ? "0 1px 3px rgba(0,0,0,0.04)" : "none",
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <h3 style={{
        margin: 0,
        fontSize: 15,
        fontWeight: 700,
        color: "var(--ink-900)",
      }}>
        {title}
      </h3>
      {description && (
        <p style={{
          margin: "6px 0 0",
          fontSize: 13,
          color: "var(--ink-500)",
          maxWidth: 420,
          lineHeight: 1.55,
        }}>
          {description}
        </p>
      )}
      {(primaryAction || secondaryAction) && (
        <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {primaryAction && (
            <ActionButton variant="primary" {...primaryAction} />
          )}
          {secondaryAction && (
            <ActionButton variant="secondary" {...secondaryAction} />
          )}
        </div>
      )}
    </div>
  );
}

function ActionButton({ variant, label, onClick, icon: Icon }) {
  const isPrimary = variant === "primary";
  return (
    <button
      onClick={onClick}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "8px 14px",
        borderRadius: 8,
        border: isPrimary ? "none" : "1px solid var(--hairline-2)",
        background: isPrimary ? "var(--accent)" : "var(--surface)",
        color: isPrimary ? "#fff" : "var(--ink-800)",
        fontSize: 13, fontWeight: 700,
        cursor: "pointer",
      }}
    >
      {Icon && <Icon size={13} />} {label}
    </button>
  );
}
