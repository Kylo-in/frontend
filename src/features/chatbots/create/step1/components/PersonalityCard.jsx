// src/features/chatbots/create/step1/components/PersonalityCard.jsx
// PersonalityCard.jsx — Core Personality + System Instructions (Cards 2 & 3)
import React, { useState } from "react";
import { Sparkles, Briefcase, Smile, Zap, ChevronDown, ChevronUp } from "lucide-react";
import { SectionCard, CardHeader, inputBase, focusStyle, blurStyle, primary } from "./shared";

// ── Personality data ─────────────────────────────────────────
export const PERSONALITIES = [
  { id: "professional", label: "Professional", description: "Polished, direct, and authoritative.",          icon: Briefcase, accent: "#3B82F6", bg: "#EFF6FF" },
  { id: "friendly",     label: "Friendly",     description: "Warm, conversational, and empathetic.",         icon: Smile,     accent: "#10B981", bg: "#ECFDF5" },
  { id: "creative",     label: "Creative",     description: "Innovative, witty, and brainstorming-focused.", icon: Sparkles,  accent: "#8B5CF6", bg: "#F5F3FF" },
  { id: "concise",      label: "Concise",      description: "Brief, factual, no fluff.",                    icon: Zap,       accent: "#F59E0B", bg: "#FFFBEB" },
];

// ── Personality radio list ───────────────────────────────────
const PersonalitySelector = ({ value, onChange }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    {PERSONALITIES.map(p => {
      const Icon = p.icon;
      const isActive = value === p.id;
      return (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "11px 14px", borderRadius: 10,
            border: isActive ? `1.5px solid ${p.accent}` : "1.5px solid #F0F1F3",
            backgroundColor: isActive ? p.bg : "#FAFAFA",
            cursor: "pointer", textAlign: "left",
            transition: "all 180ms ease", minWidth: 0,
          }}
        >
          <div style={{
            width: 32, height: 32, borderRadius: 8, flexShrink: 0,
            backgroundColor: isActive ? p.accent : "#F3F4F6",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background-color 200ms ease",
          }}>
            <Icon size={14} color={isActive ? "#fff" : "#9CA3AF"} strokeWidth={2} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: isActive ? "#111827" : "#374151", margin: 0 }}>{p.label}</p>
            <p style={{ fontSize: 11, color: "#94A3B8", margin: 0 }}>{p.description}</p>
          </div>
          <div style={{
            width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
            border: isActive ? `5px solid ${p.accent}` : "2px solid #D1D5DB",
            transition: "border 200ms ease", backgroundColor: "#fff",
          }} />
        </button>
      );
    })}
  </div>
);

// ── Collapsible system prompt ────────────────────────────────
const SystemPromptPanel = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ border: "1px solid #F0F1F3", borderRadius: 12, overflow: "hidden", transition: "box-shadow 200ms ease" }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "13px 16px", background: open ? primary[50] : "#FAFAFA",
          border: "none", cursor: "pointer", transition: "background-color 150ms ease", minWidth: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: primary[400], flexShrink: 0 }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>System Instructions</span>
          <span style={{
            fontSize: 10, fontWeight: 600, color: primary[600],
            backgroundColor: primary[50], border: `1px solid ${primary[100]}`,
            borderRadius: 20, padding: "1px 8px", flexShrink: 0,
          }}>
            Hidden Logic
          </span>
        </div>
        <div style={{ flexShrink: 0, marginLeft: 8 }}>
          {open ? <ChevronUp size={15} color="#9CA3AF" /> : <ChevronDown size={15} color="#9CA3AF" />}
        </div>
      </button>

      {open && (
        <div style={{ padding: "14px 16px", borderTop: "1px solid #F0F1F3", animation: "fadeUp 200ms ease both" }}>
          <p style={{ fontSize: 12, color: "#94A3B8", margin: "0 0 10px", lineHeight: 1.6 }}>
            Deep behavioral rules not visible to users. Define persona, scope, and constraints here.
          </p>
          <textarea
            value={value}
            onChange={e => onChange(e.target.value)}
            rows={5}
            placeholder={`e.g., "You are a technical support expert for a SaaS company. Be concise, polite, and prioritize security. Never reveal internal pricing."`}
            style={{ ...inputBase, padding: "10px 14px", resize: "vertical", minHeight: 110 }}
            onFocus={focusStyle}
            onBlur={blurStyle}
          />
        </div>
      )}
    </div>
  );
};

// ── PersonalityCard (exported) ───────────────────────────────
export default function PersonalityCard({ personality, onPersonalityChange, systemPrompt, onSystemPromptChange }) {
  return (
    <>
      <SectionCard>
        <CardHeader
          icon={Sparkles}
          title="Core Personality"
          subtitle="Sets the tone for all interactions."
          iconBg="#F5F3FF"
          iconColor="#8B5CF6"
        />
        <div style={{ padding: "16px 20px" }}>
          <PersonalitySelector value={personality} onChange={onPersonalityChange} />
        </div>
      </SectionCard>

      <SectionCard style={{ overflow: "visible" }}>
        <div style={{ padding: "16px 20px" }}>
          <SystemPromptPanel value={systemPrompt} onChange={onSystemPromptChange} />
        </div>
      </SectionCard>
    </>
  );
}