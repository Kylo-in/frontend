// src/features/chatbots/create/step1/components/IdentityCard.jsx
// IdentityCard.jsx — Avatar picker + Greeting (Card 1)
import React, { useRef } from "react";
import { Bot, Camera, Check, Upload } from "lucide-react";
import { SectionCard, CardHeader, FieldLabel, inputBase, focusStyle, blurStyle, primary } from "./shared";

// ── Preset avatars (frontend-only, no backend needed) ────────
const makePreset = (emoji, bg, id) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><text x="32" y="44" text-anchor="middle" font-size="30" font-family="system-ui">${emoji}</text></svg>`;
  return { id, emoji, bg, dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
};

export const PRESET_AVATARS = [
  makePreset("🤖", "#6366F1", "p_robot"),
  makePreset("✨", "#8B5CF6", "p_spark"),
  makePreset("🧠", "#0EA5E9", "p_brain"),
  makePreset("💬", "#10B981", "p_chat"),
  makePreset("🎯", "#F59E0B", "p_target"),
  makePreset("🚀", "#EF4444", "p_rocket"),
  makePreset("🦾", "#6B7280", "p_arm"),
  makePreset("🌟", "#EC4899", "p_star"),
  makePreset("🔮", "#7C3AED", "p_crystal"),
  makePreset("⚡", "#F97316", "p_bolt"),
  makePreset("🦉", "#059669", "p_owl"),
  makePreset("🎓", "#1D4ED8", "p_grad"),
];

// ── Avatar picker ─────────────────────────────────────────────
const AvatarPicker = ({ selectedPresetId, onPresetSelect, customImage, onImageUpload }) => {
  const fileRef = useRef(null);
  const selectedPreset = PRESET_AVATARS.find(p => p.id === selectedPresetId);
  const previewSrc = customImage || selectedPreset?.dataUrl || PRESET_AVATARS[0].dataUrl;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onImageUpload(ev.target.result);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, flexShrink: 0 }}>
      {/* Main preview */}
      <div style={{ position: "relative" }}>
        <div style={{
          width: 80, height: 80, borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
          border: "3px solid #fff",
          outline: `3px solid ${primary[100]}`,
        }}>
          <img src={previewSrc} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          title="Upload custom image"
          style={{
            position: "absolute", bottom: -4, right: -4,
            width: 26, height: 26, borderRadius: 8,
            backgroundColor: primary[600], border: "2px solid #fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
            transition: "transform 150ms ease",
          }}
          onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
          onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
        >
          <Camera size={12} color="#fff" strokeWidth={2.5} />
        </button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
      </div>

      {/* Preset grid */}
      <div style={{ width: "100%" }}>
        <p style={{
          fontSize: 10, fontWeight: 700, color: "#9CA3AF",
          letterSpacing: "0.08em", textTransform: "uppercase",
          textAlign: "center", margin: "0 0 8px",
        }}>
          Choose Avatar
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 5 }}>
          {PRESET_AVATARS.map(preset => {
            const isSelected = !customImage && selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => onPresetSelect(preset.id)}
                title={preset.emoji}
                style={{
                  position: "relative", width: "100%", aspectRatio: "1",
                  borderRadius: 8, overflow: "hidden", padding: 0,
                  border: isSelected ? `2.5px solid ${primary[500]}` : "2.5px solid transparent",
                  cursor: "pointer",
                  transform: isSelected ? "scale(1.06)" : "scale(1)",
                  boxShadow: isSelected ? `0 4px 12px ${primary[200]}` : "0 1px 3px rgba(0,0,0,0.08)",
                  transition: "border 120ms ease, transform 120ms ease, box-shadow 120ms ease",
                }}
              >
                <img src={preset.dataUrl} alt={preset.emoji} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                {isSelected && (
                  <div style={{
                    position: "absolute", bottom: 2, right: 2,
                    width: 14, height: 14, borderRadius: "50%",
                    backgroundColor: primary[500],
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Check size={8} color="#fff" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {customImage && (
          <button
            onClick={() => onImageUpload(null)}
            style={{
              marginTop: 8, width: "100%", fontSize: 11, color: "#94A3B8",
              background: "none", border: "none", cursor: "pointer", textDecoration: "underline",
            }}
          >
            Remove custom image
          </button>
        )}
      </div>
    </div>
  );
};

// ── IdentityCard (exported) ──────────────────────────────────
export default function IdentityCard({
  greeting, onGreetingChange,
  selectedPresetId, onPresetSelect,
  customImage, onImageUpload,
}) {
  return (
    <SectionCard>
      <CardHeader icon={Bot} title="Assistant Identity" subtitle="Name and visual presence shown to users." />
      <div style={{ padding: "20px" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "148px 1fr",
          gap: 24, alignItems: "start", minWidth: 0,
        }}>
          <AvatarPicker
            selectedPresetId={selectedPresetId}
            onPresetSelect={onPresetSelect}
            customImage={customImage}
            onImageUpload={onImageUpload}
          />

          <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
            <div>
              <FieldLabel hint={`${greeting.length}/200`}>Initial Greeting</FieldLabel>
              <textarea
                value={greeting}
                onChange={e => onGreetingChange(e.target.value.slice(0, 200))}
                rows={3}
                placeholder="Hello! I'm your AI assistant. How can I help you today?"
                style={{ ...inputBase, padding: "10px 14px", resize: "vertical", minHeight: 72 }}
                onFocus={focusStyle}
                onBlur={blurStyle}
              />
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}