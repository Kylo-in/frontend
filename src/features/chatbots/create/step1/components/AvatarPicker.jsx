// src/features/chatbots/create/step1/components/AvatarPicker.jsx
//
// Avatar picker — 12 presets + custom upload. The preset id (e.g. "p_robot")
// is stored on the chatbot as `avatar_preset` so it persists across reloads;
// custom uploads go through POST /chatbots/avatars/create/ and get attached
// via `avatar_id`. The two paths are mutually exclusive: assigning a custom
// avatar clears the preset, picking a preset clears the custom avatar.

import React, { useRef, useState } from "react";
import { Camera, Check, Loader2 } from "lucide-react";
import { tokens } from "@/tokens";
import { createAvatar, assignAvatarToChatbot } from "@/services/chatbotService";

// ── Preset palette ────────────────────────────────────────────────────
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

export function presetDataUrl(presetId) {
  return PRESET_AVATARS.find((p) => p.id === presetId)?.dataUrl ?? PRESET_AVATARS[0].dataUrl;
}

const primary = tokens.primary;

export default function AvatarPicker({
  chatbotId,
  avatarPreset,
  avatarUrl,
  onPresetChange,         // (presetId) => void  — also receives null when cleared
  onCustomAvatarAssigned, // ({ id, image_url }) => void
  onError,                // (message) => void
}) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const previewSrc = avatarUrl || presetDataUrl(avatarPreset);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !chatbotId) return;

    // Frontend guards: 2MB max + image/*. Mirrors backend Avatar.image_url
    // which is a 500-char URLField — we send a data URL so size matters.
    if (!file.type.startsWith("image/")) {
      onError?.("Please upload an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onError?.("Image must be 2 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload  = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not read image."));
        reader.readAsDataURL(file);
      });
      // 1) Create the Avatar row on the server.
      const avatar = await createAvatar({ image_url: dataUrl, description: "Custom upload" });
      // 2) Attach it to this chatbot.
      await assignAvatarToChatbot(chatbotId, avatar.id);
      onCustomAvatarAssigned?.({ id: avatar.id, image_url: avatar.image_url || dataUrl });
    } catch (err) {
      const msg =
        err?.response?.data?.image_url?.[0] ||
        err?.response?.data?.detail ||
        err?.message ||
        "Couldn't upload that image.";
      onError?.(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveCustom = async () => {
    if (!chatbotId || !avatarUrl) return;
    try {
      await assignAvatarToChatbot(chatbotId, null);
      onCustomAvatarAssigned?.(null);
    } catch (err) {
      onError?.(err?.response?.data?.detail || "Couldn't remove the avatar.");
    }
  };

  const handlePresetClick = (id) => {
    // If a custom avatar is currently set, detach it first so the preset
    // becomes the visible source of truth.
    if (avatarUrl) handleRemoveCustom();
    onPresetChange?.(id);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      {/* Main preview */}
      <div style={{ position: "relative" }}>
        <div style={{
          width: 88, height: 88, borderRadius: 20, overflow: "hidden",
          boxShadow: "0 6px 18px rgba(15,23,42,0.10)",
          border: "3px solid #fff",
          outline: `3px solid ${primary[100]}`,
          background: "var(--surface-sunk)",
        }}>
          {uploading ? (
            <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center" }}>
              <Loader2 size={22} color={primary[600]} style={{ animation: "spin 0.8s linear infinite" }} />
            </div>
          ) : (
            <img src={previewSrc} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          )}
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading || !chatbotId}
          title="Upload custom image"
          style={{
            position: "absolute", bottom: -4, right: -4,
            width: 28, height: 28, borderRadius: 9,
            backgroundColor: primary[600], border: "2px solid #fff",
            display: "grid", placeItems: "center",
            cursor: uploading ? "not-allowed" : "pointer",
            boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
            opacity: uploading ? 0.6 : 1,
          }}
        >
          <Camera size={13} color="#fff" strokeWidth={2.5} />
        </button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
      </div>

      {/* Preset grid */}
      <div style={{ width: "100%" }}>
        <p style={{
          fontSize: 10, fontWeight: 700, color: "var(--ink-400)",
          letterSpacing: "0.08em", textTransform: "uppercase",
          textAlign: "center", margin: "0 0 8px",
        }}>
          Choose Avatar
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
          {PRESET_AVATARS.map((p) => {
            const isSelected = !avatarUrl && avatarPreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetClick(p.id)}
                title={p.emoji}
                style={{
                  position: "relative", width: "100%", aspectRatio: "1",
                  borderRadius: 9, overflow: "hidden", padding: 0,
                  border: isSelected ? `2.5px solid ${primary[500]}` : "2.5px solid transparent",
                  cursor: "pointer",
                  transform: isSelected ? "scale(1.06)" : "scale(1)",
                  boxShadow: isSelected ? `0 4px 12px ${primary[200]}` : "0 1px 3px rgba(0,0,0,0.06)",
                  transition: "border 120ms ease, transform 120ms ease, box-shadow 120ms ease",
                  background: "transparent",
                }}
              >
                <img src={p.dataUrl} alt={p.emoji} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                {isSelected && (
                  <div style={{
                    position: "absolute", bottom: 2, right: 2,
                    width: 15, height: 15, borderRadius: "50%",
                    backgroundColor: primary[500],
                    display: "grid", placeItems: "center",
                  }}>
                    <Check size={9} color="#fff" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {avatarUrl && (
          <button
            type="button"
            onClick={handleRemoveCustom}
            style={{
              marginTop: 10, width: "100%", fontSize: 11, color: "var(--ink-400)",
              background: "none", border: "none", cursor: "pointer", textDecoration: "underline",
            }}
          >
            Remove custom image
          </button>
        )}
      </div>
    </div>
  );
}
