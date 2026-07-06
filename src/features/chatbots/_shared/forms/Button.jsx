// src/features/chatbots/_shared/forms/Button.jsx
//
// Three button flavours used across the chatbot edit tabs:
//   <Button variant="primary">   filled brand-blue CTA
//   <Button variant="secondary"> outlined neutral
//   <Button variant="ghost">     bare text button (destructive uses variant="danger")
//
// Stateful props:
//   loading  — replaces the icon with a spinner; disables clicks
//   disabled — same visual treatment as loading but no spinner
//   size     — "sm" | "md" (default md)

import React from "react";
import { Loader2 } from "lucide-react";

// Theme-aware brand colors — resolve to the dark palette automatically
// under [data-theme="dark"] / .dark (see styles/kylo.css).
const PRIMARY      = "var(--accent)";
const PRIMARY_HOV  = "var(--accent-600)";
const PRIMARY_RING = "var(--accent-100)";

const sizes = {
  sm: { pad: "7px 12px", font: 12, gap: 6, icon: 13 },
  md: { pad: "10px 18px", font: 13, gap: 7, icon: 15 },
};

function variantStyle(variant, disabled) {
  if (disabled) {
    return {
      background: "var(--surface-sunk)",
      color: "var(--ink-400)",
      border: "1px solid transparent",
      cursor: "not-allowed",
      boxShadow: "none",
    };
  }
  switch (variant) {
    case "secondary":
      return {
        background: "var(--surface)",
        color: "var(--ink-700)",
        border: "1px solid var(--hairline-2)",
        cursor: "pointer",
        boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
      };
    case "ghost":
      return {
        background: "transparent",
        color: "var(--ink-700)",
        border: "1px solid transparent",
        cursor: "pointer",
        boxShadow: "none",
      };
    case "danger":
      return {
        background: "var(--red)",
        color: "#fff",
        border: "1px solid transparent",
        cursor: "pointer",
        boxShadow: "0 2px 6px rgba(220,38,38,0.2)",
      };
    case "primary":
    default:
      return {
        background: PRIMARY,
        color: "#fff",
        border: "1px solid transparent",
        cursor: "pointer",
        boxShadow: `0 2px 8px ${PRIMARY_RING}`,
      };
  }
}

export default function Button({
  children,
  variant = "primary",
  size    = "md",
  loading = false,
  disabled = false,
  type    = "button",
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  style,
  onClick,
  ...rest
}) {
  const isOff   = disabled || loading;
  const s       = sizes[size] || sizes.md;
  const vstyle  = variantStyle(variant, isOff);

  return (
    <button
      type={type}
      disabled={isOff}
      onClick={isOff ? undefined : onClick}
      onMouseEnter={(e) => {
        if (isOff || variant !== "primary") return;
        e.currentTarget.style.background = PRIMARY_HOV;
      }}
      onMouseLeave={(e) => {
        if (isOff || variant !== "primary") return;
        e.currentTarget.style.background = PRIMARY;
      }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: s.gap,
        padding: s.pad,
        borderRadius: 10,
        fontSize: s.font,
        fontWeight: 700,
        lineHeight: 1.2,
        transition: "background-color 150ms ease, box-shadow 150ms ease, transform 150ms ease",
        ...vstyle,
        ...style,
      }}
      {...rest}
    >
      {loading ? (
        <Loader2 size={s.icon} style={{ animation: "btn-spin 0.85s linear infinite" }} />
      ) : LeftIcon ? <LeftIcon size={s.icon} strokeWidth={2.4} /> : null}
      {children}
      {!loading && RightIcon ? <RightIcon size={s.icon} strokeWidth={2.4} /> : null}
      <style>{`@keyframes btn-spin { to { transform: rotate(360deg); } }`}</style>
    </button>
  );
}
