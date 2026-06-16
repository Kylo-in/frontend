// src/components/common/ErrorMessage.jsx
// Shared page-level error state (style guide §6, §7).
//
// Usage:
//   if (error) return <ErrorMessage message={error} onRetry={load} />;

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorMessage({
  message  = "Something went wrong.",
  onRetry,
  title    = "Failed to load",
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center text-center px-6 py-16"
    >
      <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
        <AlertCircle className="w-6 h-6" aria-hidden="true" />
      </div>

      <h3 className="text-[15px] font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-[13px] text-gray-600 max-w-sm mb-4">{message}</p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}
