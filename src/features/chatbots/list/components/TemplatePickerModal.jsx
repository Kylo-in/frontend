// src/features/chatbots/list/components/TemplatePickerModal.jsx
//
// Step 1 ("Identity") of the New-chatbot wizard: name the bot + pick a
// starting template. Knowledge (step 2) and Deploy (step 3) happen in the
// editor the user lands on right after creation — the stepper here just sets
// that expectation.

import React, { useState } from "react";
import {
  X, Sparkles, ShoppingCart, Home, Stethoscope,
  GraduationCap, Headphones, ArrowRight, Bot,
} from "lucide-react";

// Curated starting points. `blank` skips the prefill; the rest seed the
// greeting / system prompt / personality so the bot is useful immediately.
const CHOICES = [
  {
    key: "blank", label: "Blank assistant", sub: "Start from scratch",
    icon: Bot, color: "#6366F1", bg: "#E0E7FF", blank: true,
    suggested: "AI Assistant",
  },
  {
    key: "ecommerce", label: "E-commerce", sub: "Orders, returns, recommendations",
    icon: ShoppingCart, color: "#0D7FFF", bg: "#E6F4FF",
    suggested: "E-commerce Assistant", personality: "friendly",
    greeting: "Hi there! I'm here to help with your order, returns, or any product questions. How can I assist you today?",
    systemPrompt: "You are a helpful e-commerce support assistant. Help customers with order tracking, return policies, shipping information, and product recommendations. Be friendly and concise, and escalate complex issues to a human agent.",
  },
  {
    key: "real_estate", label: "Real estate", sub: "Listings, site visits, EMI",
    icon: Home, color: "#22C55E", bg: "#DCFCE7",
    suggested: "Real Estate Assistant", personality: "friendly",
    greeting: "Hi! Are you looking to buy, rent, or sell? I can help you find listings and book a site visit.",
    systemPrompt: "You are a real estate assistant. Identify whether the visitor is buying, renting, or selling. Capture budget, location, and timeline. Recommend matching listings, answer EMI/loan questions at a high level, and offer to schedule a site visit while collecting contact details.",
  },
  {
    key: "clinic", label: "Clinic", sub: "Appointments, timings, FAQs",
    icon: Stethoscope, color: "#06B6D4", bg: "#CFFAFE",
    suggested: "Clinic Assistant", personality: "professional",
    greeting: "Hello! I can help with clinic hours, services, or booking an appointment. For emergencies, please call your local emergency number.",
    systemPrompt: "You are a clinic front-desk assistant. Answer questions about hours, location, services, and insurance, and help book appointments. Never give medical diagnoses or advice. For urgent symptoms, direct the user to emergency services.",
  },
  {
    key: "edtech", label: "Edtech", sub: "Courses, batches, fees",
    icon: GraduationCap, color: "#F97316", bg: "#FFEDD5",
    suggested: "Edtech Assistant", personality: "friendly",
    greeting: "Hi! Curious about our courses, batch timings, or fees? Ask away — I'm happy to help you pick the right program.",
    systemPrompt: "You are an education assistant. Answer questions about courses, batches, schedules, fees, and admissions from the knowledge base. Capture interested students' contact details and route enrolment queries to the team.",
  },
  {
    key: "support", label: "Support desk", sub: "Tickets, troubleshooting",
    icon: Headphones, color: "#0EA5E9", bg: "#E0F2FE",
    suggested: "Support Assistant", personality: "professional",
    greeting: "Hi! Tell me what's going wrong and I'll help you troubleshoot or raise a ticket.",
    systemPrompt: "You are a customer support assistant. Diagnose issues step by step using the knowledge base, share fixes clearly, and create a support ticket with the user's details when an issue can't be resolved automatically.",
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

export default function TemplatePickerModal({ onClose, onCreate }) {
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);

  const pick = (c) => {
    setSelected(c);
    if (!nameTouched) setName(c.suggested);   // autofill until the user edits it
  };

  const handleContinue = () => {
    if (!selected) return;
    const finalName = name.trim() || selected.suggested;
    if (selected.blank) {
      onCreate({ name: finalName });
    } else {
      onCreate({
        name: finalName,
        temperature: 0.7,
        model: "gpt-4o-mini",
        personality: selected.personality,
        initial_greeting: selected.greeting,
        system_instructions: selected.systemPrompt,
      });
    }
    onClose();
  };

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
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink-900)" }}>New chatbot</h3>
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
          <label htmlFor="bot-name" style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--ink-900)", marginBottom: 8 }}>
            What should we call this bot?
          </label>
          <div style={{ display: "flex", alignItems: "center", background: "var(--surface)", border: "1px solid var(--hairline-2)", borderRadius: 11, marginBottom: 22 }}>
            <Bot size={15} style={{ marginLeft: 13, color: "var(--ink-400)" }} />
            <input
              id="bot-name"
              value={name}
              onChange={(e) => { setName(e.target.value); setNameTouched(true); }}
              placeholder="e.g. Support Assistant"
              style={{ flex: 1, padding: "11px 12px", fontSize: 14, background: "transparent", border: "none", outline: "none", color: "var(--ink-900)" }}
            />
          </div>

          <p style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 600, color: "var(--ink-900)" }}>Start from a template</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
            {CHOICES.map((c) => {
              const Icon = c.icon;
              const on = selected?.key === c.key;
              return (
                <button
                  key={c.key}
                  onClick={() => pick(c)}
                  style={{
                    position: "relative", textAlign: "left", display: "flex", alignItems: "center", gap: 12,
                    padding: "13px 14px", borderRadius: 12, cursor: "pointer",
                    border: `1.5px solid ${on ? "var(--accent)" : "var(--hairline)"}`,
                    background: on ? "var(--accent-50)" : "var(--surface)",
                    boxShadow: on ? "0 0 0 3px var(--accent-50)" : "none",
                    transition: "border-color 120ms, background 120ms",
                  }}
                >
                  <span style={{ width: 38, height: 38, borderRadius: 10, background: c.bg, display: "grid", placeItems: "center", flexShrink: 0 }}>
                    <Icon size={19} color={c.color} />
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>{c.label}</span>
                    <span style={{ display: "block", fontSize: 12, color: "var(--ink-500)", marginTop: 1 }}>{c.sub}</span>
                  </span>
                  {on && (
                    <span style={{ position: "absolute", top: 12, right: 12, width: 18, height: 18, borderRadius: "50%", background: "var(--accent)", display: "grid", placeItems: "center" }}>
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 3" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: "14px 24px", borderTop: "1px solid var(--hairline)", display: "flex", alignItems: "center", flexShrink: 0 }}>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 13, fontWeight: 600, color: "var(--ink-500)", cursor: "pointer", padding: "8px 4px" }}>
            Cancel
          </button>
          <button
            onClick={handleContinue}
            disabled={!selected}
            style={{
              marginLeft: "auto", display: "flex", alignItems: "center", gap: 6,
              padding: "9px 20px", borderRadius: 10, fontSize: 13.5, fontWeight: 700,
              background: selected ? "var(--accent)" : "var(--surface-sunk)",
              color: selected ? "#fff" : "var(--ink-400)",
              border: "none", cursor: selected ? "pointer" : "not-allowed",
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
