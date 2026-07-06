// src/features/chatbots/_shared/forms/Textarea.jsx
//
// Multi-line variant of <Input> with the same focus ring + invalid state.
// `minHeight` defaults to ~3 rows so the visual rhythm matches the
// surrounding cards even before the user types anything.

import React, { forwardRef } from "react";

// Theme-aware brand colors (dark palette applies automatically).
const PRIMARY = "var(--accent)";
const PRIMARY_RING = "var(--accent-100)";

const base = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid var(--hairline-2, #CBD5E1)",
  borderRadius: 9,
  fontSize: 14,
  color: "var(--ink-800)",
  background: "var(--surface)",
  outline: "none",
  resize: "vertical",
  minHeight: 84,
  fontFamily: "inherit",
  lineHeight: 1.55,
  transition: "border-color 140ms ease, box-shadow 140ms ease",
};

function applyFocus(e, invalid) {
  e.target.style.borderColor = invalid ? "var(--red, #DC2626)" : PRIMARY;
  e.target.style.boxShadow   = invalid
    ? `0 0 0 3px rgba(220,38,38,0.12)`
    : `0 0 0 3px ${PRIMARY_RING}`;
}
function applyBlur(e, invalid) {
  e.target.style.borderColor = invalid ? "var(--red, #DC2626)" : "var(--hairline-2, #CBD5E1)";
  e.target.style.boxShadow   = "none";
}

const Textarea = forwardRef(function Textarea({
  invalid,
  style,
  onFocus,
  onBlur,
  ...rest
}, ref) {
  return (
    <textarea
      ref={ref}
      style={{
        ...base,
        borderColor: invalid ? "var(--red, #DC2626)" : base.border,
        ...style,
      }}
      onFocus={(e) => { applyFocus(e, invalid); onFocus?.(e); }}
      onBlur={(e)  => { applyBlur(e, invalid);  onBlur?.(e);  }}
      {...rest}
    />
  );
});

export default Textarea;
