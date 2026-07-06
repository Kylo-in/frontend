// src/features/chatbots/_shared/forms/Toggle.jsx
//
// Binary on/off switch with focus ring + disabled state. Used for embed
// enable/disable on Deploy, individual tool toggles on Skills, and any
// other boolean setting that doesn't justify a full radio card.
//
//   <Toggle checked={enabled} onChange={setEnabled} />
//   <Toggle checked={enabled} onChange={setEnabled} disabled busy />

import React from "react";

// Theme-aware brand colors (dark palette applies automatically).
const PRIMARY      = "var(--accent)";
const PRIMARY_RING = "var(--accent-100)";

export default function Toggle({
  checked,
  onChange,
  disabled,
  busy,
  size = "md",  // sm | md
  label,        // optional inline label rendered to the left
  "aria-label": ariaLabel,
}) {
  const dims = size === "sm"
    ? { w: 30, h: 18, knob: 14, pad: 2 }
    : { w: 38, h: 22, knob: 18, pad: 2 };

  const off = disabled || busy;
  const handleClick = () => { if (!off) onChange?.(!checked); };

  const switchEl = (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={ariaLabel || label || (checked ? "Disable" : "Enable")}
      onClick={handleClick}
      disabled={off}
      style={{
        position: "relative",
        width: dims.w,
        height: dims.h,
        borderRadius: 999,
        border: "none",
        cursor: off ? "not-allowed" : "pointer",
        background: checked ? PRIMARY : "var(--hairline-2)",
        opacity: off ? 0.55 : 1,
        transition: "background 160ms ease",
        padding: 0,
        flexShrink: 0,
      }}
      onFocus={(e) => { e.currentTarget.style.boxShadow = `0 0 0 3px ${PRIMARY_RING}`; }}
      onBlur={(e)  => { e.currentTarget.style.boxShadow = "none"; }}
    >
      <span style={{
        position: "absolute",
        top: dims.pad,
        left: checked ? dims.w - dims.knob - dims.pad : dims.pad,
        width: dims.knob,
        height: dims.knob,
        borderRadius: "50%",
        background: "#fff",
        boxShadow: "0 1px 3px rgba(15,23,42,0.25)",
        transition: "left 160ms ease",
      }} />
    </button>
  );

  if (!label) return switchEl;

  return (
    <label style={{
      display: "inline-flex", alignItems: "center", gap: 10,
      cursor: off ? "not-allowed" : "pointer",
      userSelect: "none",
    }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-700)" }}>
        {label}
      </span>
      {switchEl}
    </label>
  );
}
