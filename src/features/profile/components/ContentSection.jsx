// src/features/profile/components/ContentSection.jsx
import React from "react";

/**
 * Theme-aware card wrapper used across all profile sections.
 * tone="danger" tints the header / border red for the Delete-account block.
 * When `title` is falsy the header row is omitted entirely.
 */
export default function ContentSection({ title, subtitle, tone, children }) {
  const isDanger = tone === "danger";
  return (
    <div
      className={`rounded-2xl overflow-hidden mb-5 ${
        isDanger
          ? "bg-[var(--surface)] border border-[var(--red)]/30"
          : "bg-[var(--surface)] border border-[var(--hairline)]"
      }`}
      style={{ boxShadow: "var(--shadow-sm)" }}
    >
      {title && (
        <div
          className={`px-6 py-5 ${
            isDanger
              ? "border-b border-[var(--red)]/20"
              : "border-b border-[var(--hairline)]"
          }`}
        >
          <h3
            className={`text-[15px] font-semibold ${
              isDanger ? "text-[var(--red)]" : "text-[var(--ink-900)]"
            }`}
          >
            {title}
          </h3>
          {subtitle && (
            <p className="text-[13px] text-[var(--ink-500)] mt-1">{subtitle}</p>
          )}
        </div>
      )}
      <div className="px-6 py-2">{children}</div>
    </div>
  );
}
