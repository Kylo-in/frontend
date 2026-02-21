// src/pages/dashboard/profile/components/ToggleRow.jsx
import React, { useState } from "react";

export default function ToggleRow({ label, description, enabled, onChange, saving = false }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-gray-50 last:border-0">
      <div className="flex-1 pr-6">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        {description && (
          <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{description}</p>
        )}
      </div>
      <button
        onClick={() => !saving && onChange(!enabled)}
        disabled={saving}
        aria-checked={enabled}
        role="switch"
        className={`relative w-11 h-6 rounded-full transition-colors duration-300 focus:outline-none flex-shrink-0
          ${enabled ? "bg-[#0D7FFF]" : "bg-gray-200"}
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