// src/features/chatbots/_shared/TabBody.jsx
//
// Layout shell every chatbot edit tab wraps its content in. Solves the
// "tabs jump around when I switch between them" problem by anchoring
// every tab to the same left edge and the same form-column width.
//
//   <TabBody>                        — single-column form tab (760 wide)
//   <TabBody preview={<Preview/>}>   — sticky right rail (e.g. live preview)
//   <TabBody aside={<Sections/>}>    — non-sticky right rail (e.g. secondary
//                                      config sections that scroll with the
//                                      page)
//   <TabBody wide>                   — single column at the FULL wrapper
//                                      width (1100). Use for list / table
//                                      tabs where 760 is too narrow.
//
// `LAYOUT.formCol` and `LAYOUT.previewCol` are the only widths anyone
// should reach for. If you find yourself writing `maxWidth: 820` in a
// tab, you're re-introducing the mismatch this primitive exists to kill.

import React from "react";

export const LAYOUT = {
  formCol:    760,   // form column — matches Identity's left column
  previewCol: 320,   // sticky preview rail (only used when `preview` is set)
  gap:        20,
  // Distance from the sticky TabHeader bottom to the start of the
  // preview rail. Tuned to match the header's combined padding.
  previewTop: 120,
};

export default function TabBody({ children, preview, aside, wide, style }) {
  // `preview` (sticky) and `aside` (static) are mutually exclusive. If a
  // caller passes both, preview wins — that's almost certainly a mistake
  // worth flagging in dev rather than rendering an inconsistent layout.
  const right = preview || aside;
  const stickyRight = !!preview;

  if (!right) {
    return (
      <div style={{
        width: "100%",
        // Wide tabs (lists / tables) need the full wrapper width;
        // form tabs cap at the form-column token so they don't sprawl.
        maxWidth: wide ? "100%" : LAYOUT.formCol,
        // Anchor left — never `margin: 0 auto`. Centering breaks left-edge
        // alignment with sibling tabs that use the 2-column layout below.
        marginLeft: 0,
        paddingBottom: 64,
        ...style,
      }}>
        {children}
      </div>
    );
  }

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: `minmax(0, ${LAYOUT.formCol}px) ${LAYOUT.previewCol}px`,
      gap: LAYOUT.gap,
      alignItems: "start",
      paddingBottom: 64,
      ...style,
    }}>
      <div style={{ minWidth: 0 }}>{children}</div>
      <div style={stickyRight
        ? { position: "sticky", top: LAYOUT.previewTop, alignSelf: "start" }
        : { minWidth: 0 }
      }>
        {right}
      </div>
    </div>
  );
}
