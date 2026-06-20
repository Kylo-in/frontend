// src/components/common/Tooltip.jsx
//
// Lightweight, theme-aware tooltip for explaining WHY an action is disabled
// (e.g. "You've reached your plan's limit"). Wrap any element; pass `content`
// (string or node — supports an inline Upgrade link). When `content` is falsy
// the wrapper is transparent and renders children as-is.
//
// Works on disabled buttons: the hover/focus listeners live on the wrapper
// span, so they fire even though the inner <button disabled> swallows its own
// pointer events.

import React, { useState } from "react";

export default function Tooltip({ content, children, side = "top", width = 260, align = "right" }) {
  const [show, setShow] = useState(false);
  if (!content) return children;

  const isTop = side === "top";
  const bubble = {
    position: "absolute",
    [isTop ? "bottom" : "top"]: "calc(100% + 8px)",
    [align === "right" ? "right" : "left"]: 0,
    width,
    background: "var(--ink-900)",
    color: "var(--surface)",
    fontSize: 12,
    fontWeight: 500,
    lineHeight: 1.45,
    textAlign: "left",
    padding: "8px 11px",
    borderRadius: 8,
    boxShadow: "0 8px 24px rgba(15,23,42,0.22)",
    zIndex: 400,
    pointerEvents: "auto",
  };
  const arrow = {
    position: "absolute",
    [isTop ? "top" : "bottom"]: "100%",
    [align === "right" ? "right" : "left"]: 22,
    width: 0,
    height: 0,
    borderLeft: "6px solid transparent",
    borderRight: "6px solid transparent",
    [isTop ? "borderTop" : "borderBottom"]: "6px solid var(--ink-900)",
  };

  return (
    <span
      style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
    >
      {children}
      {show && (
        <span role="tooltip" style={bubble}>
          {content}
          <span style={arrow} />
        </span>
      )}
    </span>
  );
}

// Inline "Upgrade your plan" link styled for use inside a tooltip.
export function UpgradeLink({ onClick, children = "Upgrade your plan" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: "none",
        border: "none",
        padding: 0,
        margin: 0,
        font: "inherit",
        color: "inherit",
        fontWeight: 700,
        textDecoration: "underline",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}
