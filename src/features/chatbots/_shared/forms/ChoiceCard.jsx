// src/features/chatbots/_shared/forms/ChoiceCard.jsx
//
// Selectable tile for radio-style choices (personality, plan, etc.).
// Used inside a wrapping <ChoiceGrid> so the gap + columns stay consistent.
//
//   <ChoiceGrid columns={2}>
//     {options.map(o => (
//       <ChoiceCard
//         key={o.value}
//         icon={o.icon}
//         label={o.label}
//         description={o.description}
//         selected={form.personality === o.value}
//         onSelect={() => set("personality", o.value)}
//       />
//     ))}
//   </ChoiceGrid>

import React from "react";
import { Check } from "lucide-react";

// Theme-aware brand colors (dark palette applies automatically).
const PRIMARY     = "var(--accent)";
const PRIMARY_BG  = "var(--accent-50)";

export function ChoiceGrid({ columns = 2, gap = 10, children }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: typeof columns === "number"
          ? `repeat(${columns}, minmax(0, 1fr))`
          : columns,
        gap,
      }}
    >
      {children}
    </div>
  );
}

export default function ChoiceCard({
  icon: Icon,
  label,
  description,
  selected,
  onSelect,
  disabled,
  badge,
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onSelect}
      aria-pressed={!!selected}
      style={{
        position: "relative",
        textAlign: "left",
        padding: "14px 14px 14px 16px",
        borderRadius: 12,
        border: `1.5px solid ${selected ? PRIMARY : "var(--hairline-2)"}`,
        background: selected ? PRIMARY_BG : "var(--surface)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        transition: "border-color 120ms ease, background 120ms ease, box-shadow 120ms ease",
        boxShadow: selected
          ? `0 1px 2px rgba(0,0,0,0.04), 0 0 0 4px ${PRIMARY_BG}`
          : "0 1px 2px rgba(0,0,0,0.04)",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        minHeight: 70,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {Icon && (
          <Icon size={16} color={selected ? PRIMARY : "var(--ink-600, #475569)"} strokeWidth={2} />
        )}
        <span style={{
          fontSize: 13.5, fontWeight: 700,
          color: selected ? "var(--ink-900)" : "var(--ink-800)",
        }}>
          {label}
        </span>
        {selected && (
          <span style={{
            marginLeft: "auto",
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: 10, fontWeight: 700, letterSpacing: "0.05em",
            padding: "2px 7px", borderRadius: 99,
            background: PRIMARY, color: "#fff",
            textTransform: "uppercase",
          }}>
            <Check size={9} strokeWidth={3.5} /> Selected
          </span>
        )}
        {!selected && badge && (
          <span style={{
            marginLeft: "auto",
            fontSize: 10, fontWeight: 700, letterSpacing: "0.05em",
            padding: "2px 7px", borderRadius: 99,
            background: "var(--ink-100, #F1F5F9)",
            color: "var(--ink-500, #64748B)",
            textTransform: "uppercase",
          }}>{badge}</span>
        )}
      </div>
      {description && (
        <p style={{
          margin: 0, fontSize: 12, color: "var(--ink-500)",
          lineHeight: 1.5,
        }}>
          {description}
        </p>
      )}
    </button>
  );
}
