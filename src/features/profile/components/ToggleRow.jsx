// src/features/profile/components/ToggleRow.jsx
import React from "react";

export default function ToggleRow({ label, description, enabled, onChange, saving = false }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-[var(--hairline)] last:border-0">
      <div className="flex-1 pr-6">
        <p className="text-[14px] font-semibold text-[var(--ink-900)] leading-tight">{label}</p>
        {description && (
          <p className="text-[12.5px] text-[var(--ink-500)] mt-1 leading-relaxed">{description}</p>
        )}
      </div>
      <button
        onClick={() => !saving && onChange(!enabled)}
        disabled={saving}
        aria-checked={enabled}
        role="switch"
        className={`relative w-11 h-6 rounded-full transition-colors duration-300 focus:outline-none flex-shrink-0
          ${enabled ? "bg-[var(--accent)]" : "bg-[var(--hairline-2)]"}
          ${saving ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
        `}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300
            ${enabled ? "translate-x-5" : "translate-x-0"}`}
        />
      </button>
    </div>
  );
}
