// ==========================================================
// File: src/pages/dashboard/create-chatbot/step1/components/TrainingProgress.jsx
// Design system: Kylo UI v1.0
// ==========================================================
import React from "react";
import { Sparkles } from "lucide-react";
import { tokens } from "../../../../../tokens";

export default function TrainingProgress({ progress = 0, message = "", pagesCount = 0 }) {
  return (
    <div style={{ width: "100%", marginTop: 16 }}>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
        @keyframes pulse   { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
      `}</style>

      {/* Label row */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 8,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Sparkles
            size={16}
            color={tokens.success.DEFAULT}
            style={{ animation: "pulse 2s ease-in-out infinite" }}
          />
          {/* Body Small / Medium weight */}
          <span style={{ fontSize: "0.875rem", fontWeight: 500, color: tokens.neutral[700] }}>
            {message || "Training in progress..."}
          </span>
        </div>
        {/* Semibold success colour */}
        <span style={{ fontSize: "0.875rem", fontWeight: 600, color: tokens.success.DEFAULT }}>
          {Math.round(progress)}%
        </span>
      </div>

      {/* Progress track */}
      <div style={{
        width: "100%", height: 10,
        backgroundColor: tokens.neutral[200],
        borderRadius: 999, overflow: "hidden",
      }}>
        <div style={{
          height: "100%",
          width: `${progress}%`,
          borderRadius: 999,
          background: `linear-gradient(to right, ${tokens.success.DEFAULT}, #059669)`,
          transition: "width 500ms ease-out",
          position: "relative", overflow: "hidden",
        }}>
          {/* Shimmer sweep */}
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to right, transparent, rgba(255,255,255,0.3), transparent)",
            animation: "shimmer 2s infinite",
          }} />
        </div>
      </div>

      {/* Caption with spinner */}
      <p style={{
        fontSize: "0.75rem",
        color: tokens.neutral[400],
        marginTop: 8,
        display: "flex",
        alignItems: "center",
        gap: 6,
        letterSpacing: "0.02em",
      }}>
        <span style={{
          display: "inline-block",
          width: 12, height: 12,
          borderRadius: "50%",
          border: `2px solid ${tokens.neutral[400]}`,
          borderTopColor: "transparent",
          animation: "spin 0.8s linear infinite",
        }} />
        Processing {pagesCount} pages — this may take a few minutes
      </p>
    </div>
  );
}