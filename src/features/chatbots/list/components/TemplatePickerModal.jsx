// src/features/chatbots/list/components/TemplatePickerModal.jsx
//
// Step 1 ("Identity") of the New-chatbot wizard: name the bot + describe what
// it should do. Instead of opaque industry cards, we show an EDITABLE
// instructions box seeded by a few intent presets (Chatbase-style). Picking a
// preset fills in the instructions text + tone + which skills to enable, all of
// which the user can see and tweak before creating. Knowledge (step 2) and
// Deploy (step 3) happen in the editor the user lands on right after creation.

import React, { useState } from "react";
import { X, Sparkles, Headphones, TrendingUp, ShoppingCart, Bot, ArrowRight } from "lucide-react";

// Friendly labels for the skills a preset turns on (knowledge search is always
// on, so it's shown separately and never listed here).
const TOOL_LABELS = {
  capture_lead: "capture leads",
};

// Intent presets. Each seeds the editable instructions (system_instructions),
// the tone (personality), the greeting, a suggested name, and which optional
// skills to enable (enabled_tools — keys from apps.chatbots.tools registry).
const PRESETS = [
  {
    key: "support", label: "Customer support", icon: Headphones, color: "#0EA5E9", bg: "#E0F2FE",
    name: "Support Assistant", personality: "professional",
    greeting: "Hi! How can I help you today?",
    enabledTools: ["capture_lead"],
    instructions:
      "Answer customer questions clearly and concisely from the knowledge base. " +
      "Stay polite and professional. Capture the visitor's details when useful, and " +
      "hand off to a human for billing, account, or anything you're unsure about.",
  },
  {
    key: "sales", label: "Sales agent", icon: TrendingUp, color: "#22C55E", bg: "#DCFCE7",
    name: "Sales Assistant", personality: "friendly",
    greeting: "Hey! Tell me what you're after and I'll point you to the right option.",
    enabledTools: ["capture_lead"],
    instructions:
      "Engage visitors, understand their needs, and recommend the right product or plan " +
      "from the knowledge base. Ask a couple of qualifying questions and capture contact " +
      "details for follow-up. Be confident and consultative — never pushy.",
  },
  {
    key: "shopping", label: "Shopping assistant", icon: ShoppingCart, color: "#0D7FFF", bg: "#E6F4FF",
    name: "Shopping Assistant", personality: "friendly",
    greeting: "Hi! What are you shopping for today?",
    enabledTools: ["capture_lead"],
    instructions:
      "Help shoppers find products that fit their needs and budget, answer product questions " +
      "from the knowledge base, and look up order status when asked. Suggest relevant items " +
      "and keep it warm and helpful.",
  },
  {
    key: "custom", label: "Custom", icon: Bot, color: "#6366F1", bg: "#E0E7FF",
    name: "AI Assistant", personality: "professional",
    greeting: "",
    enabledTools: [],
    instructions: "",
  },
];

const STEPS = [
  { n: 1, label: "Identity" },
  { n: 2, label: "Knowledge" },
  { n: 3, label: "Deploy" },
];

function Stepper({ active = 0 }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, padding: "14px 24px", borderBottom: "1px solid var(--hairline)" }}>
      {STEPS.map((s, i) => {
        const done = i < active;
        const cur = i === active;
        const on = done || cur;
        return (
          <React.Fragment key={s.n}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{
                width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center",
                fontSize: 12, fontWeight: 700,
                background: on ? "var(--accent)" : "var(--surface-sunk)",
                color: on ? "#fff" : "var(--ink-400)",
                border: on ? "none" : "1px solid var(--hairline-2)",
              }}>{s.n}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: cur ? "var(--ink-900)" : "var(--ink-400)" }}>{s.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <span style={{ flex: 1, height: 2, margin: "0 12px", borderRadius: 2, background: i < active ? "var(--accent)" : "var(--hairline)" }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function TemplatePickerModal({ onClose, onCreate, existingNames = [] }) {
  const [selectedKey, setSelectedKey] = useState(PRESETS[0].key);
  const [instructions, setInstructions] = useState(PRESETS[0].instructions);
  const [name, setName] = useState(PRESETS[0].name);
  const [nameTouched, setNameTouched] = useState(false);

  const preset = PRESETS.find((p) => p.key === selectedKey) || PRESETS[0];

  // Case-insensitive, trimmed set of names already in use so we can flag a
  // collision inline (the backend enforces the same rule authoritatively).
  const takenSet = React.useMemo(
    () => new Set(existingNames.map((n) => (n || "").trim().toLowerCase())),
    [existingNames],
  );
  const finalName = name.trim() || preset.name;
  const nameTaken = takenSet.has(finalName.toLowerCase());

  const pickPreset = (p) => {
    setSelectedKey(p.key);
    setInstructions(p.instructions);            // load the preset's instructions
    if (!nameTouched) setName(p.name);          // autofill name until user edits it
  };

  const handleContinue = () => {
    if (nameTaken) return;                       // guard: block known collisions
    const instr = instructions.trim();
    const payload = {
      name: finalName,
      personality: preset.personality,
      enabled_tools: preset.enabledTools,
    };
    if (instr) payload.system_instructions = instr;
    if (preset.greeting) payload.initial_greeting = preset.greeting;
    onCreate(payload);
    onClose();
  };

  const canContinue = !!(name.trim() || instructions.trim()) && !nameTaken;

  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: "var(--surface)", borderRadius: 18, width: "100%", maxWidth: 620, maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-lg)", overflow: "hidden" }}>

        {/* Header */}
        <div style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: "var(--accent-50)", display: "grid", placeItems: "center" }}>
            <Sparkles size={17} color="var(--accent)" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>New agent</h3>
            <p style={{ margin: 0, fontSize: 12, color: "var(--ink-500)" }}>Step 1 of 3 · Identity</p>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)", padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Stepper */}
        <Stepper active={0} />

        {/* Body */}
        <div style={{ padding: "20px 24px", overflowY: "auto", flex: 1 }}>
          {/* Name */}
          <label htmlFor="bot-name" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--ink-900)", marginBottom: 8 }}>
            What should we call this agent?
          </label>
          <div style={{ display: "flex", alignItems: "center", background: "var(--surface)", border: `1px solid ${nameTaken ? "var(--danger, #DC2626)" : "var(--hairline-2)"}`, borderRadius: 11, marginBottom: nameTaken ? 6 : 22 }}>
            <Bot size={15} style={{ marginLeft: 13, color: nameTaken ? "var(--danger, #DC2626)" : "var(--ink-400)" }} />
            <input
              id="bot-name"
              value={name}
              onChange={(e) => { setName(e.target.value); setNameTouched(true); }}
              placeholder="e.g. Support Assistant"
              aria-invalid={nameTaken}
              style={{ flex: 1, padding: "11px 12px", fontSize: 14, background: "transparent", border: "none", outline: "none", color: "var(--ink-900)" }}
            />
          </div>
          {nameTaken && (
            <p role="alert" style={{ margin: "0 0 18px", fontSize: 12.5, fontWeight: 500, color: "var(--danger, #DC2626)" }}>
              You already have an agent named “{finalName}”. Pick a different name.
            </p>
          )}

          {/* Intent presets */}
          <p style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 600, color: "var(--ink-900)" }}>What should this agent do?</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            {PRESETS.map((p) => {
              const Icon = p.icon;
              const on = selectedKey === p.key;
              return (
                <button
                  key={p.key}
                  onClick={() => pickPreset(p)}
                  style={{
                    display: "flex", alignItems: "center", gap: 8, padding: "8px 13px",
                    borderRadius: 999, cursor: "pointer", fontSize: 13, fontWeight: 600,
                    border: `1.5px solid ${on ? "var(--accent)" : "var(--hairline-2)"}`,
                    background: on ? "var(--accent-50)" : "var(--surface)",
                    color: on ? "var(--accent)" : "var(--ink-700)",
                    transition: "border-color 120ms, background 120ms",
                  }}
                >
                  <span style={{ width: 22, height: 22, borderRadius: 7, background: p.bg, display: "grid", placeItems: "center", flexShrink: 0 }}>
                    <Icon size={13} color={p.color} />
                  </span>
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Editable instructions */}
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Describe what this agent should do, its tone, and when to escalate to a human…"
            rows={6}
            style={{
              width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 13.5, lineHeight: 1.55,
              background: "var(--surface)", color: "var(--ink-900)", resize: "vertical",
              border: "1px solid var(--hairline-2)", borderRadius: 11, outline: "none", fontFamily: "inherit",
            }}
          />

          {/* Skills the preset enables — so it's clear what the choice configures */}
          <p style={{ margin: "10px 2px 0", fontSize: 12, color: "var(--ink-500)", lineHeight: 1.5 }}>
            <Sparkles size={12} style={{ verticalAlign: "-2px", marginRight: 4, color: "var(--accent)" }} />
            Always answers from your knowledge.
            {preset.enabledTools.length > 0 && (
              <> Also enables{" "}
                <strong style={{ color: "var(--ink-700)", fontWeight: 600 }}>
                  {preset.enabledTools.map((k) => TOOL_LABELS[k] || k).join(", ")}
                </strong>. You can change skills anytime.
              </>
            )}
          </p>
        </div>

        {/* Footer */}
        <div style={{ padding: "14px 24px", borderTop: "1px solid var(--hairline)", display: "flex", alignItems: "center", flexShrink: 0 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 13, fontWeight: 600, color: "var(--ink-500)", cursor: "pointer", padding: "8px 4px" }}>
            Cancel
          </button>
          <button
            onClick={handleContinue}
            disabled={!canContinue}
            style={{
              marginLeft: "auto", display: "flex", alignItems: "center", gap: 6,
              padding: "9px 20px", borderRadius: 10, fontSize: 13.5, fontWeight: 700,
              background: canContinue ? "var(--accent)" : "var(--surface-sunk)",
              color: canContinue ? "#fff" : "var(--ink-400)",
              border: "none", cursor: canContinue ? "pointer" : "not-allowed",
              transition: "background 120ms",
            }}
          >
            Continue <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
