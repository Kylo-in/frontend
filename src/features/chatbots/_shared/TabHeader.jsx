// src/features/chatbots/_shared/TabHeader.jsx
//
// Shared header used by every tab inside the chatbot edit flow.
// Standardises title + subtitle typography, right-side actions, and save
// state, so users get consistent feedback no matter which tab they're on.
//
//   <TabHeader
//     title="Knowledge"
//     subtitle="What Astha-Bot answers from · 2 sources · 3.2k words"
//     savedAt={lastSavedIso}
//     saving={isSaving}
//     actions={<button>Add source</button>}
//   />
//
// The header is intentionally NOT sticky by default — pages opt in with
// `sticky` so their own scrollable region can pin it cleanly.

import React from "react";
import SavedIndicator from "./SavedIndicator";

export default function TabHeader({
  title,
  subtitle,
  actions,
  savedAt,
  saving,
  saveError,
  unsaved,
  // Sticky by default so every tab shares the app-shell shape:
  // header pinned to top, footer pinned to bottom, body scrolls between.
  // Pass `sticky={false}` only if a parent layout already pins the header
  // for you.
  sticky = true,
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 16,
        // Top padding doubles as the breathing room between the dashboard
        // topbar and the H1 once the header pins. Keep it generous — too
        // little and the title looks crammed against the chrome above.
        padding: "22px 0 16px",
        marginBottom: 20,
        borderBottom: "1px solid var(--hairline)",
        position: sticky ? "sticky" : "static",
        top: sticky ? 0 : undefined,
        // Solid bg so the page content scrolling underneath doesn't bleed
        // through the sticky strip. var(--bg) falls back to the dashboard
        // page color if defined; #F8F9FB matches .wizard-shell otherwise.
        background: sticky ? "var(--bg, #F8F9FB)" : "transparent",
        zIndex: sticky ? 5 : undefined,
      }}
    >
      <div style={{ minWidth: 0, flex: 1 }}>
        <h1
          style={{
            margin: 0,
            fontSize: 22,
            fontWeight: 800,
            color: "var(--ink-900)",
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
          }}
        >
          {title}
        </h1>
        {(subtitle || saving || savedAt || saveError || unsaved) && (
          <div
            style={{
              marginTop: 6,
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
              fontSize: 13,
              color: "var(--ink-500)",
              lineHeight: 1.5,
            }}
          >
            {subtitle && <span>{subtitle}</span>}
            <SavedIndicator
              saving={saving}
              savedAt={savedAt}
              error={saveError}
              unsaved={unsaved}
            />
          </div>
        )}
      </div>
      {actions && (
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {actions}
        </div>
      )}
    </div>
  );
}
