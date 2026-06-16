// src/features/profile/components/NavItem.jsx
import React from "react";
import { ChevronRight } from "lucide-react";

export default function NavItem({ icon: Icon, label, active, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-[10px] text-[13.5px] font-medium transition-all duration-150 text-left
        ${danger
          ? "text-[var(--red)] hover:bg-[var(--red)]/10"
          : active
            ? "bg-[var(--accent-50)] text-[var(--accent)]"
            : "text-[var(--ink-700)] hover:bg-[var(--surface-sunk)] hover:text-[var(--ink-900)]"
        }`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span className="flex-1">{label}</span>
      {active && !danger && (
        <ChevronRight className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
      )}
    </button>
  );
}
