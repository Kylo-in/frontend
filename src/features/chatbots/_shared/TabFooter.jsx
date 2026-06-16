// src/features/chatbots/_shared/TabFooter.jsx
//
// Sticky-bottom action bar that mirrors TabHeader.
// Pairs with TabHeader to give every editable tab the same app-shell
// shape: header pinned to top, footer pinned to bottom, body scrolls
// between. Renders nothing if no children are provided.
//
//   <TabFooter>
//     <button>Cancel</button>
//     <button>Save changes</button>
//   </TabFooter>
//
// `leftActions` lets you put secondary content (e.g. a hint, a delete
// link) on the left, with primary actions still right-aligned:
//
//   <TabFooter leftActions={<small>Saving applies to this bot only.</small>}>
//     <button>Save changes</button>
//   </TabFooter>

import React from "react";

export default function TabFooter({
  children,
  leftActions,
  sticky = true,
}) {
  if (!children && !leftActions) return null;

  return (
    <div
      style={{
        position: sticky ? "sticky" : "static",
        bottom: sticky ? 0 : undefined,
        zIndex: sticky ? 5 : undefined,
        background: "var(--bg)",
        borderTop: "1px solid var(--hairline)",
        marginTop: 28,
        padding: "14px 0 18px",
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}
    >
      {leftActions && (
        <div style={{ flex: 1, fontSize: 12.5, color: "var(--ink-500)" }}>
          {leftActions}
        </div>
      )}
      <div
        style={{
          marginLeft: leftActions ? 0 : "auto",
          display: "flex",
          alignItems: "center",
          gap: 8,
          flexShrink: 0,
        }}
      >
        {children}
      </div>
    </div>
  );
}
