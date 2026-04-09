// ==========================================================
// File: src/pages/dashboard/components/UpgradeModal.jsx
// ==========================================================
import React from "react";
import { Crown, X } from "lucide-react";

export default function UpgradeModal({ tokens, limit, onClose, onUpgrade }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      background: "rgba(17,24,39,0.5)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: "white", borderRadius: 20,
        padding: 40, maxWidth: 440, width: "90%",
        boxShadow: tokens.shadow["2xl"],
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div style={{
            width: 48, height: 48, borderRadius: "50%",
            background: `linear-gradient(135deg,${tokens.primary[500]},${tokens.primary[600]})`,
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: tokens.shadow.md,
          }}>
            <Crown size={22} color="white" />
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: tokens.neutral[400], padding: 4 }}>
            <X size={20} />
          </button>
        </div>
        <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: tokens.neutral[900], margin: "0 0 8px" }}>
          Chatbot Limit Reached
        </h2>
        <p style={{ fontSize: "0.9375rem", color: tokens.neutral[500], lineHeight: 1.6, margin: "0 0 28px" }}>
          You've used all {limit} chatbots on the Free plan. Upgrade to Pro for unlimited
          chatbots and advanced features.
        </p>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onUpgrade} style={{
            flex: 1, padding: "12px 0", borderRadius: 12, border: "none",
            background: `linear-gradient(135deg,${tokens.primary[500]},${tokens.primary[600]})`,
            color: "white", fontSize: "0.9375rem", fontWeight: 700,
            cursor: "pointer", boxShadow: tokens.shadow.md,
          }}>
            Upgrade to Pro
          </button>
          <button onClick={onClose} style={{
            flex: 1, padding: "12px 0", borderRadius: 12,
            border: `1.5px solid ${tokens.neutral[200]}`,
            background: "white", color: tokens.neutral[700],
            fontSize: "0.9375rem", fontWeight: 600, cursor: "pointer",
          }}>
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}