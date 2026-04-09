// src/pages/dashboard/create-chatbot/step1/Step1Identity.jsx
// Chatbot Identity — name, avatar, greeting, system prompt, personality

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Bot, Camera, ArrowRight, Sparkles, Briefcase,
  Smile, Zap, Eye, ChevronDown, ChevronUp, Info,
} from "lucide-react";
import { tokens } from "../../../../tokens";

const primary = tokens.primary;

// ─────────────────────────────────────────────────────────────
// Shared card shell — identical to Step1Website's SectionCard
// ─────────────────────────────────────────────────────────────
const SectionCard = ({ children, style = {} }) => (
  <div style={{
    backgroundColor: "#fff",
    border: "1px solid #EAECF0",
    borderRadius: 14,
    overflow: "hidden",
    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
    animation: "fadeUp 300ms ease both",
    ...style,
  }}>
    {children}
  </div>
);

const CardHeader = ({ icon: Icon, title, subtitle, iconBg, iconColor }) => (
  <div style={{
    display: "flex", alignItems: "center", gap: 12,
    padding: "18px 20px", borderBottom: "1px solid #F0F1F3",
  }}>
    <div style={{
      width: 38, height: 38, borderRadius: 10, flexShrink: 0,
      backgroundColor: iconBg || primary[50],
      display: "flex", alignItems: "center", justifyContent: "center",
      boxShadow: `0 0 0 4px ${iconBg || primary[50]}`,
    }}>
      <Icon size={17} color={iconColor || primary[500]} strokeWidth={2} />
    </div>
    <div>
      <h3 style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", margin: 0 }}>{title}</h3>
      <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>{subtitle}</p>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────
// AvatarUploader
// ─────────────────────────────────────────────────────────────
const AVATAR_PRESETS = [
  { id: "bot",     emoji: "🤖", bg: `linear-gradient(135deg, ${primary[500]}, ${primary[700]})` },
  { id: "star",    emoji: "✨", bg: "linear-gradient(135deg, #F59E0B, #D97706)" },
  { id: "diamond", emoji: "💎", bg: "linear-gradient(135deg, #06B6D4, #0891B2)" },
  { id: "fire",    emoji: "🔥", bg: "linear-gradient(135deg, #EF4444, #DC2626)" },
  { id: "leaf",    emoji: "🌿", bg: "linear-gradient(135deg, #10B981, #059669)" },
  { id: "flash",   emoji: "⚡", bg: "linear-gradient(135deg, #8B5CF6, #7C3AED)" },
];

const AvatarUploader = ({ selectedPreset, onPresetSelect, uploadedImage, onImageUpload }) => {
  const fileRef = useRef(null);
  const preset  = AVATAR_PRESETS.find(p => p.id === selectedPreset) || AVATAR_PRESETS[0];

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onImageUpload(ev.target.result);
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      {/* Main avatar display */}
      <div style={{ position: "relative" }}>
        <div style={{
          width: 88, height: 88, borderRadius: 20,
          background: uploadedImage ? "transparent" : preset.bg,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: uploadedImage ? 0 : 36,
          overflow: "hidden",
          boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
          border: "3px solid #fff",
          outline: `3px solid ${primary[100]}`,
          transition: "all 300ms ease",
        }}>
          {uploadedImage
            ? <img src={uploadedImage} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : preset.emoji}
        </div>

        {/* Camera overlay */}
        <button
          onClick={() => fileRef.current?.click()}
          style={{
            position: "absolute", bottom: -4, right: -4,
            width: 28, height: 28, borderRadius: 8,
            backgroundColor: primary[600], border: "2px solid #fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
            transition: "transform 150ms ease",
          }}
          onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
          onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
        >
          <Camera size={13} color="#fff" strokeWidth={2.5} />
        </button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
      </div>

      {/* Preset picker */}
      <div>
        <p style={{
          fontSize: 10, fontWeight: 700, color: "#9CA3AF",
          letterSpacing: "0.08em", textTransform: "uppercase",
          textAlign: "center", margin: "0 0 8px",
        }}>
          Choose Style
        </p>
        <div style={{ display: "flex", gap: 7 }}>
          {AVATAR_PRESETS.map(p => (
            <button
              key={p.id}
              onClick={() => onPresetSelect(p.id)}
              title={p.id}
              style={{
                width: 34, height: 34, borderRadius: 9,
                background: p.bg,
                border: selectedPreset === p.id
                  ? `2.5px solid ${primary[500]}`
                  : "2.5px solid transparent",
                cursor: "pointer", fontSize: 16,
                display: "flex", alignItems: "center", justifyContent: "center",
                outline: selectedPreset === p.id ? `2px solid ${primary[100]}` : "none",
                transition: "transform 150ms ease, outline 150ms ease",
                transform: selectedPreset === p.id ? "scale(1.12)" : "scale(1)",
              }}
            >
              {p.emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Personality Selector
// ─────────────────────────────────────────────────────────────
const PERSONALITIES = [
  {
    id: "professional",
    label: "Professional",
    description: "Polished, direct, and authoritative.",
    icon: Briefcase,
    accent: "#3B82F6",
    bg: "#EFF6FF",
  },
  {
    id: "friendly",
    label: "Friendly",
    description: "Warm, conversational, and empathetic.",
    icon: Smile,
    accent: "#10B981",
    bg: "#ECFDF5",
  },
  {
    id: "creative",
    label: "Creative",
    description: "Innovative, witty, and brainstorming-focused.",
    icon: Sparkles,
    accent: "#8B5CF6",
    bg: "#F5F3FF",
  },
  {
    id: "concise",
    label: "Concise",
    description: "Brief, factual, no fluff.",
    icon: Zap,
    accent: "#F59E0B",
    bg: "#FFFBEB",
  },
];

const PersonalitySelector = ({ value, onChange }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    {PERSONALITIES.map(p => {
      const Icon     = p.icon;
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
            transition: "all 180ms ease",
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
            <p style={{
              fontSize: 13, fontWeight: 700,
              color: isActive ? "#111827" : "#374151",
              margin: 0,
            }}>
              {p.label}
            </p>
            <p style={{ fontSize: 11, color: "#94A3B8", margin: 0 }}>
              {p.description}
            </p>
          </div>
          {/* Radio */}
          <div style={{
            width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
            border: isActive ? `5px solid ${p.accent}` : "2px solid #D1D5DB",
            transition: "border 200ms ease",
            backgroundColor: "#fff",
          }} />
        </button>
      );
    })}
  </div>
);

// ─────────────────────────────────────────────────────────────
// Live Preview
// ─────────────────────────────────────────────────────────────
const LivePreview = ({ name, greeting, avatarPreset, uploadedImage, personality }) => {
  const preset = AVATAR_PRESETS.find(p => p.id === avatarPreset) || AVATAR_PRESETS[0];
  const p = PERSONALITIES.find(p => p.id === personality) || PERSONALITIES[0];

  const displayName    = name?.trim() || "Your Assistant";
  const displayGreet   = greeting?.trim() || "Hello! I'm your AI assistant. How can I help you today?";

  return (
    <SectionCard style={{
      border: `1px solid ${primary[100]}`,
      background: `linear-gradient(145deg, ${primary[600]} 0%, ${primary[800]} 100%)`,
      overflow: "visible",
    }}>
      {/* Header */}
      <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
        <p style={{
          fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.55)",
          letterSpacing: "0.1em", textTransform: "uppercase", margin: 0,
        }}>
          Live Identity Preview
        </p>
      </div>

      {/* Chat preview */}
      <div style={{ padding: "16px" }}>
        {/* Bot header bar */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          backgroundColor: "rgba(255,255,255,0.1)",
          padding: "8px 12px", borderRadius: 10, marginBottom: 12,
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: uploadedImage ? "transparent" : preset.bg,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: uploadedImage ? 0 : 14, overflow: "hidden", flexShrink: 0,
          }}>
            {uploadedImage
              ? <img src={uploadedImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : preset.emoji}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p style={{
              fontSize: 11, fontWeight: 700, color: "#fff",
              margin: 0, textTransform: "uppercase", letterSpacing: "0.06em",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {displayName}
            </p>
            <span style={{
              fontSize: 9, fontWeight: 600, color: p.accent,
              textTransform: "uppercase", letterSpacing: "0.06em",
            }}>
              {p.label}
            </span>
          </div>
          <div style={{
            width: 6, height: 6, borderRadius: "50%",
            backgroundColor: "#10B981",
          }} />
        </div>

        {/* Message bubble */}
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <div style={{
            width: 24, height: 24, borderRadius: 6, flexShrink: 0,
            background: uploadedImage ? "transparent" : preset.bg,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 12, overflow: "hidden", marginTop: 2,
          }}>
            {uploadedImage
              ? <img src={uploadedImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : preset.emoji}
          </div>
          <div style={{
            flex: 1, backgroundColor: "rgba(255,255,255,0.15)",
            borderRadius: "4px 12px 12px 12px",
            padding: "10px 14px",
            backdropFilter: "blur(4px)",
          }}>
            <p style={{
              fontSize: 13, color: "#fff", margin: 0,
              lineHeight: 1.6, fontWeight: 400,
            }}>
              {displayGreet}
            </p>
          </div>
        </div>

        {/* User input mock */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          backgroundColor: "rgba(255,255,255,0.08)",
          borderRadius: 10, padding: "8px 12px", marginTop: 14,
        }}>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", margin: 0, flex: 1 }}>
            Type a message…
          </p>
          <div style={{
            width: 24, height: 24, borderRadius: 7,
            backgroundColor: primary[400],
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <ArrowRight size={11} color="#fff" strokeWidth={2.5} />
          </div>
        </div>
      </div>
    </SectionCard>
  );
};

// ─────────────────────────────────────────────────────────────
// TipCard
// ─────────────────────────────────────────────────────────────
const TipCard = ({ text }) => (
  <SectionCard style={{ padding: "14px 16px" }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
      <div style={{
        width: 30, height: 30, borderRadius: 8, flexShrink: 0,
        background: `linear-gradient(135deg, ${primary[100]}, ${primary[200]})`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Info size={14} color={primary[600]} />
      </div>
      <div>
        <p style={{
          fontSize: 10, fontWeight: 700, color: primary[600],
          margin: "0 0 3px", letterSpacing: "0.08em", textTransform: "uppercase",
        }}>
          Identity Tip
        </p>
        <p style={{ fontSize: 12, color: "#6B7280", margin: 0, lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: text }}
        />
      </div>
    </div>
  </SectionCard>
);

// ─────────────────────────────────────────────────────────────
// StyledInput / StyledTextarea
// ─────────────────────────────────────────────────────────────
const inputBase = {
  width: "100%", boxSizing: "border-box",
  border: "1px solid #E2E8F0", borderRadius: 9,
  fontSize: 14, color: "#374151",
  backgroundColor: "#fff", outline: "none",
  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
  transition: "border-color 150ms ease, box-shadow 150ms ease",
  fontFamily: "inherit",
};

const focusStyle = (e) => {
  e.target.style.borderColor = primary[400];
  e.target.style.boxShadow   = `0 0 0 3px ${primary[50]}, 0 1px 2px rgba(0,0,0,0.04)`;
};
const blurStyle = (e) => {
  e.target.style.borderColor = "#E2E8F0";
  e.target.style.boxShadow   = "0 1px 2px rgba(0,0,0,0.04)";
};

const FieldLabel = ({ children, hint }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
    <label style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>{children}</label>
    {hint && <span style={{ fontSize: 11, color: "#9CA3AF" }}>{hint}</span>}
  </div>
);

// ─────────────────────────────────────────────────────────────
// SystemPromptPanel — collapsible advanced section
// ─────────────────────────────────────────────────────────────
const SystemPromptPanel = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);

  return (
    <div style={{
      border: "1px solid #F0F1F3", borderRadius: 12,
      overflow: "hidden",
      transition: "box-shadow 200ms ease",
    }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "13px 16px", background: open ? primary[50] : "#FAFAFA",
          border: "none", cursor: "pointer",
          transition: "background-color 150ms ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            width: 6, height: 6, borderRadius: "50%",
            backgroundColor: primary[400],
          }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>
            System Instructions
          </span>
          <span style={{
            fontSize: 10, fontWeight: 600, color: primary[600],
            backgroundColor: primary[50], border: `1px solid ${primary[100]}`,
            borderRadius: 20, padding: "1px 8px",
          }}>
            Hidden Logic
          </span>
        </div>
        {open
          ? <ChevronUp size={15} color="#9CA3AF" />
          : <ChevronDown size={15} color="#9CA3AF" />}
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
            style={{
              ...inputBase,
              padding: "10px 14px",
              resize: "vertical", minHeight: 110,
            }}
            onFocus={focusStyle}
            onBlur={blurStyle}
          />
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Step1Identity — main export
// ─────────────────────────────────────────────────────────────
export default function Step1Identity({ onNext }) {
  const navigate    = useNavigate();
  const { chatbotId } = useParams();

  const [name,          setName]          = useState("");
  const [greeting,      setGreeting]      = useState("");
  const [systemPrompt,  setSystemPrompt]  = useState("");
  const [personality,   setPersonality]   = useState("professional");
  const [avatarPreset,  setAvatarPreset]  = useState("bot");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [nameError,     setNameError]     = useState("");
  const [isSaving,      setIsSaving]      = useState(false);

  const isValid = name.trim().length >= 2;

  const handleNext = useCallback(async () => {
    if (!isValid) { setNameError("Assistant name must be at least 2 characters."); return; }
    setNameError("");
    setIsSaving(true);

    // TODO: persist identity via API — updateChatbot(chatbotId, { name, greeting, system_prompt, personality })
    await new Promise(r => setTimeout(r, 600)); // optimistic delay
    setIsSaving(false);

    if (onNext) onNext();
    else {
      const base = chatbotId ? `/chatbots/${chatbotId}` : "/create-chatbot";
      navigate(`${base}/customize`);
    }
  }, [isValid, onNext, chatbotId, navigate]);

  return (
    <div>
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .identity-input:focus {
          border-color: ${primary[400]} !important;
          box-shadow: 0 0 0 3px ${primary[50]}, 0 1px 2px rgba(0,0,0,0.04) !important;
        }
        .continue-btn:hover:not(:disabled) {
          filter: brightness(1.06);
          transform: translateY(-1px);
        }
      `}</style>

      {/* ── Page heading */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{
          fontSize: 26, fontWeight: 800, color: "#0F172A",
          margin: "0 0 6px", letterSpacing: "-0.5px",
        }}>
          Define Your Assistant's Identity
        </h1>
        <p style={{ fontSize: 14, color: "#64748B", margin: 0, lineHeight: 1.7 }}>
          Give your AI a name and personality that aligns with your brand's voice.
          This foundation dictates how it interacts with users.
        </p>
      </div>

      {/* ── Name error banner */}
      {nameError && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          backgroundColor: "#FEF2F2", border: "1px solid #FECACA",
          borderRadius: 10, padding: "11px 16px",
          fontSize: 13, color: "#991B1B", marginBottom: 20,
          animation: "fadeUp 200ms ease both",
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#EF4444", flexShrink: 0 }} />
          {nameError}
        </div>
      )}

      {/* ── Two-column layout */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 272px",
        gap: 20,
        alignItems: "start",
      }}>

        {/* ════ LEFT column ════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* ── Card 1: Avatar + Name */}
          <SectionCard>
            <CardHeader
              icon={Bot}
              title="Assistant Identity"
              subtitle="Name and visual presence shown to users."
            />
            <div style={{ padding: "20px" }}>
              <div style={{
                display: "grid", gridTemplateColumns: "auto 1fr",
                gap: 28, alignItems: "start",
              }}>
                {/* Avatar */}
                <AvatarUploader
                  selectedPreset={avatarPreset}
                  onPresetSelect={setAvatarPreset}
                  uploadedImage={uploadedImage}
                  onImageUpload={setUploadedImage}
                />

                {/* Name + Greeting */}
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div>
                    <FieldLabel hint="Visible in the chat header">Assistant Name</FieldLabel>
                    <input
                      type="text"
                      value={name}
                      onChange={e => { setName(e.target.value); setNameError(""); }}
                      placeholder="e.g., Nexus Concierge"
                      maxLength={60}
                      style={{ ...inputBase, padding: "10px 14px" }}
                      onFocus={focusStyle}
                      onBlur={blurStyle}
                    />
                    {name.length > 0 && name.trim().length < 2 && (
                      <p style={{ fontSize: 11, color: "#EF4444", margin: "4px 0 0" }}>
                        At least 2 characters required.
                      </p>
                    )}
                  </div>

                  <div>
                    <FieldLabel hint={`${greeting.length}/200`}>Initial Greeting</FieldLabel>
                    <textarea
                      value={greeting}
                      onChange={e => setGreeting(e.target.value.slice(0, 200))}
                      rows={3}
                      placeholder="Hello! I'm your AI assistant. How can I help you today?"
                      style={{
                        ...inputBase,
                        padding: "10px 14px",
                        resize: "vertical", minHeight: 72,
                      }}
                      onFocus={focusStyle}
                      onBlur={blurStyle}
                    />
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* ── Card 2: Personality */}
          <SectionCard>
            <CardHeader
              icon={Sparkles}
              title="Core Personality"
              subtitle="Sets the tone for all interactions."
              iconBg="#F5F3FF"
              iconColor="#8B5CF6"
            />
            <div style={{ padding: "16px 20px" }}>
              <PersonalitySelector value={personality} onChange={setPersonality} />
            </div>
          </SectionCard>

          {/* ── Card 3: System instructions (collapsible) */}
          <SectionCard style={{ overflow: "visible" }}>
            <div style={{ padding: "16px 20px" }}>
              <SystemPromptPanel value={systemPrompt} onChange={setSystemPrompt} />
            </div>
          </SectionCard>
        </div>

        {/* ════ RIGHT column ════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Live preview */}
          <LivePreview
            name={name}
            greeting={greeting}
            avatarPreset={avatarPreset}
            uploadedImage={uploadedImage}
            personality={personality}
          />

          {/* Tip */}
          <TipCard
            text={`Names under <strong style="color:#374151">20 characters</strong> perform best in mobile chat headers. Avoid generic names like "Bot" — branded names increase trust by up to <strong style="color:#374151">35%</strong>.`}
          />

          {/* Preview completeness */}
          <SectionCard style={{ padding: "16px 18px" }}>
            <p style={{
              fontSize: 10, fontWeight: 700, color: "#9CA3AF",
              letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 12px",
            }}>
              Setup Completeness
            </p>
            {[
              { label: "Assistant name",       done: name.trim().length >= 2  },
              { label: "Initial greeting",     done: greeting.trim().length > 0 },
              { label: "Personality selected", done: true },
              { label: "System instructions",  done: systemPrompt.trim().length > 0 },
            ].map(item => (
              <div key={item.label} style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "5px 0",
              }}>
                <div style={{
                  width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
                  backgroundColor: item.done ? "#10B981" : "#F3F4F6",
                  border: item.done ? "none" : "1.5px solid #D1D5DB",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "background-color 300ms ease",
                }}>
                  {item.done && (
                    <svg width="8" height="8" viewBox="0 0 8 8">
                      <polyline points="1,4 3,6 7,2" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{
                  fontSize: 12, fontWeight: 500,
                  color: item.done ? "#374151" : "#9CA3AF",
                  transition: "color 250ms ease",
                }}>
                  {item.label}
                </span>
              </div>
            ))}
          </SectionCard>
        </div>
      </div>

      {/* ── Footer */}
      <div style={{
        display: "flex", justifyContent: "flex-end", alignItems: "center",
        gap: 10, marginTop: 28,
        paddingTop: 20, borderTop: "1px solid #F1F5F9",
      }}>
        <button
          className="continue-btn"
          onClick={handleNext}
          disabled={!isValid || isSaving}
          style={{
            padding: "10px 26px", borderRadius: 9, border: "none",
            backgroundColor: !isValid ? "#E2E8F0" : primary[600],
            color: !isValid ? "#94A3B8" : "#fff",
            fontSize: 14, fontWeight: 700,
            cursor: !isValid ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", gap: 8,
            boxShadow: !isValid ? "none" : `0 2px 8px ${primary[200]}`,
            transition: "filter 150ms ease, transform 150ms ease, background-color 200ms ease",
          }}
        >
          {isSaving ? (
            <>
              <div style={{
                width: 13, height: 13,
                border: "2px solid rgba(255,255,255,0.35)",
                borderTopColor: "#fff",
                borderRadius: "50%",
                animation: "spin 0.7s linear infinite",
              }} />
              Saving…
            </>
          ) : (
            <>
              Continue to Knowledge
              <ArrowRight size={16} strokeWidth={2.5} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}