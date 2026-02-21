// src/pages/dashboard/profile/components/NavItem.jsx
import React from "react";

export default function NavItem({ icon: Icon, label, active, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left
        ${danger
          ? "text-red-500 hover:bg-red-50"
          : active
            ? "bg-indigo-50 text-indigo-700"
            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
          ${danger ? "bg-red-50" : active ? "bg-indigo-100" : "bg-gray-100"}`}
      >
        <Icon className="w-4 h-4" />
      </div>
      <span className="flex-1">{label}</span>
      {active && !danger && (
        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
      )}
    </button>
  );
}