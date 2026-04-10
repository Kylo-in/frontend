// IdentityCard.jsx — Avatar picker + Name + Greeting (Card 1)
import React, { useRef } from "react";
import { Bot, Camera, Check } from "lucide-react";
import { SectionCard, CardHeader, FieldLabel, inputBase, focusStyle, blurStyle, primary } from "./shared";

// ── Avatar grid + upload ─────────────────────────────────────
const AvatarPicker = ({ avatars, loadingAvatars, selectedAvatarId, onSelect, uploadedImage, onImageUpload }) => {
  const fileRef = useRef(null);
  const selectedAvatar = avatars.find(a => a.id === selectedAvatarId);
  const previewSrc = uploadedImage || selectedAvatar?.image_url || null;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onImageUpload(ev.target.result);
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 148, flexShrink: 0 }}>
      {/* Main avatar display */}
      <div style={{ position: "relative" }}>
        <div style={{
          width: 80, height: 80, borderRadius: 18,
          backgroundColor: previewSrc ? "transparent" : primary[50],
          display: "flex", alignItems: "center", justifyContent: "center",
          overflow: "hidden",
          boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
          border: "3px solid #fff",
          outline: `3px solid ${primary[100]}`,
          transition: "all 300ms ease",
        }}>
          {previewSrc
            ? <img src={previewSrc} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <Bot size={28} color={primary[400]} strokeWidth={1.5} />}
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

      {/* Avatar grid */}
      <div style={{ width: "100%" }}>
        <p style={{
          fontSize: 10, fontWeight: 700, color: "#9CA3AF",
          letterSpacing: "0.08em", textTransform: "uppercase",
          textAlign: "center", margin: "0 0 8px",
        }}>
          Choose Avatar
        </p>

        {loadingAvatars ? (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 6, padding: "12px 0" }}>
            <div style={{
              width: 12, height: 12,
              border: `2px solid ${primary[200]}`, borderTopColor: primary[500],
              borderRadius: "50%", animation: "spin 0.7s linear infinite",
            }} />
            <span style={{ fontSize: 11, color: "#94A3B8" }}>Loading…</span>
          </div>
        ) : avatars.length === 0 ? (
          <p style={{ fontSize: 11, color: "#CBD5E1", textAlign: "center", margin: 0 }}>No avatars available</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 5 }}>
            {avatars.map(avatar => {
              const isSelected = selectedAvatarId === avatar.id && !uploadedImage;
              return (
                <button
                  key={avatar.id}
                  onClick={() => onSelect(avatar.id, avatar.image_url)}
                  title={avatar.name || "Avatar"}
                  style={{
                    position: "relative", width: "100%", aspectRatio: "1",
                    borderRadius: 8, overflow: "hidden",
                    border: isSelected ? `2px solid ${primary[500]}` : "2px solid transparent",
                    cursor: "pointer", padding: 0,
                    outline: isSelected ? `2px solid ${primary[100]}` : "none",
                    transition: "border 150ms ease, outline 150ms ease, transform 150ms ease",
                    transform: isSelected ? "scale(1.06)" : "scale(1)",
                    boxShadow: isSelected ? `0 4px 12px ${primary[200]}` : "0 1px 3px rgba(0,0,0,0.08)",
                  }}
                >
                  <img src={avatar.image_url} alt={avatar.name || ""} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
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
        )}

        {uploadedImage && (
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
  name, onNameChange, nameError,
  greeting, onGreetingChange,
  avatars, loadingAvatars,
  selectedAvatarId, onAvatarSelect,
  uploadedImage, onImageUpload,
}) {
  return (
    <SectionCard>
      <CardHeader icon={Bot} title="Assistant Identity" subtitle="Name and visual presence shown to users." />
      <div style={{ padding: "20px" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "160px 1fr",
          gap: 24, alignItems: "start", minWidth: 0,
        }}>
          <AvatarPicker
            avatars={avatars}
            loadingAvatars={loadingAvatars}
            selectedAvatarId={selectedAvatarId}
            onSelect={onAvatarSelect}
            uploadedImage={uploadedImage}
            onImageUpload={onImageUpload}
          />

          <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
            <div>
              <FieldLabel hint="Visible in the chat header">Assistant Name</FieldLabel>
              <input
                type="text"
                value={name}
                onChange={e => onNameChange(e.target.value)}
                placeholder="e.g., Nexus Concierge"
                maxLength={60}
                style={{ ...inputBase, padding: "10px 14px" }}
                onFocus={focusStyle}
                onBlur={blurStyle}
              />
              {name.length > 0 && name.trim().length < 2 && (
                <p style={{ fontSize: 11, color: "#EF4444", margin: "4px 0 0" }}>At least 2 characters required.</p>
              )}
            </div>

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