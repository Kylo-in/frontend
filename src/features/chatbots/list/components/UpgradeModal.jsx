// src/features/chatbots/list/components/UpgradeModal.jsx
import React from "react";
import { Crown, X, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function UpgradeModal({ tokens, limit, reason = "chatbot", onClose }) {
  const navigate = useNavigate();

  const messages = {
    chatbot: {
      title: "Chatbot Limit Reached",
      body: limit
        ? `You've used all ${limit} chatbots on your current plan.`
        : "You've reached your chatbot limit on your current plan.",
    },
    trial_expired: {
      title: "Trial Ended",
      body: "Your 7-day trial has ended. Choose a plan to continue creating and editing chatbots.",
    },
    messages: {
      title: "Message Limit Reached",
      body: "You've used all your messages for this period. Upgrade your plan to continue.",
    },
    documents: {
      title: "Unlock document & text sources",
      body: "Uploading documents and pasting text aren't included on the free plan. Upgrade to feed your bot files, FAQs, and custom knowledge.",
    },
  };

  const content = messages[reason] || messages.chatbot;

  const handleUpgrade = () => {
    onClose();
    navigate("/profile?tab=subscription&view=plans");
  };

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(17,24,39,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        style={{
          background: "white",
          borderRadius: 20,
          padding: 36,
          maxWidth: 420,
          width: "100%",
          boxShadow: tokens?.shadow?.["2xl"] || "0 25px 50px -12px rgba(0,0,0,0.25)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div
            style={{
              width: 48, height: 48, borderRadius: "50%",
              background: "linear-gradient(135deg, #6366f1, #4f46e5)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: tokens?.shadow?.md || "0 4px 6px -1px rgba(0,0,0,0.1)",
            }}
          >
            <Crown size={22} color="white" />
          </div>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <h2 style={{ fontSize: "1.375rem", fontWeight: 700, color: "#111827", margin: "0 0 8px" }}>
          {content.title}
        </h2>
        <p style={{ fontSize: "0.9375rem", color: "#6b7280", lineHeight: 1.6, margin: "0 0 28px" }}>
          {content.body}
        </p>

        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={handleUpgrade}
            style={{
              flex: 1,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              padding: "12px 0",
              borderRadius: 12,
              border: "none",
              background: "linear-gradient(135deg, #6366f1, #4f46e5)",
              color: "white",
              fontSize: "0.9375rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            View Plans
            <ArrowRight size={16} />
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1, padding: "12px 0",
              borderRadius: 12,
              border: "1.5px solid #e5e7eb",
              background: "white",
              color: "#374151",
              fontSize: "0.9375rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
