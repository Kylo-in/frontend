import React, { useState, useCallback, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { primary } from "./components/shared";
import IdentityCard from "./components/IdentityCard";
import PersonalityCard from "./components/PersonalityCard";
import IdentitySidebar from "./components/IdentitySidebar";
import {
  getChatbotIdentity,
  saveChatbotIdentity,
} from "../../../../api/chatbotAPI";

export default function Step1Identity({ onNext }) {
  const navigate      = useNavigate();
  const { chatbotId } = useParams();

  // ── Form state ───────────────────────────────────────────
  const [name,         setName]         = useState("");
  const [greeting,     setGreeting]     = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [personality,  setPersonality]  = useState("professional");
  const [nameError,    setNameError]    = useState("");
  const [isSaving,     setIsSaving]     = useState(false);
  const [saveError,    setSaveError]    = useState("");

  // ── Avatar state ─────────────────────────────────────────
  const [avatars,           setAvatars]           = useState([]);
  const [loadingAvatars,    setLoadingAvatars]    = useState(true);
  const [selectedAvatarId,  setSelectedAvatarId]  = useState(null);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(null);
  const [uploadedImage,     setUploadedImage]     = useState(null);

  const isValid = name.trim().length >= 2;

  // ── Load identity + avatars on mount ────────────────────
  useEffect(() => {
    if (!chatbotId) { setLoadingAvatars(false); return; }

    const load = async () => {
      try {
        setLoadingAvatars(true);
        const data = await getChatbotIdentity(chatbotId);

        // Populate existing values
        if (data.display_name)       setName(data.display_name);
        if (data.initial_greeting)   setGreeting(data.initial_greeting);
        if (data.system_instructions) setSystemPrompt(data.system_instructions);
        if (data.personality)        setPersonality(data.personality);

        // Populate avatars
        const list = Array.isArray(data.available_avatars) ? data.available_avatars : [];
        setAvatars(list);

        // Pre-select current avatar or first available
        if (data.avatar?.id) {
          setSelectedAvatarId(data.avatar.id);
          setSelectedAvatarUrl(data.avatar.image_url);
        } else if (list.length > 0) {
          setSelectedAvatarId(list[0].id);
          setSelectedAvatarUrl(list[0].image_url);
        }
      } catch (err) {
        console.error("❌ Failed to load identity:", err);
        setAvatars([]);
      } finally {
        setLoadingAvatars(false);
      }
    };
    load();
  }, [chatbotId]);

  // ── Handlers ─────────────────────────────────────────────
  const handleAvatarSelect = useCallback((id, imageUrl) => {
    setSelectedAvatarId(id);
    setSelectedAvatarUrl(imageUrl);
    setUploadedImage(null);
  }, []);

  const handleImageUpload = useCallback((dataUrl) => {
    setUploadedImage(dataUrl);
    if (dataUrl === null && avatars.length > 0) {
      setSelectedAvatarId(avatars[0].id);
      setSelectedAvatarUrl(avatars[0].image_url);
    }
  }, [avatars]);

  const handleNext = useCallback(async () => {
    if (!isValid) { setNameError("Assistant name must be at least 2 characters."); return; }
    setNameError("");
    setSaveError("");
    setIsSaving(true);

    try {
      if (chatbotId) {
        // ✅ Single call to identity endpoint with correct field names
        await saveChatbotIdentity(chatbotId, {
          display_name:        name,
          initial_greeting:    greeting,
          system_instructions: systemPrompt,
          personality,
          avatar_id:           (!uploadedImage && selectedAvatarId) ? selectedAvatarId : undefined,
        });
      }

      if (onNext) {
        onNext();
      } else {
        navigate(`/chatbots/${chatbotId}/customize`);
      }
    } catch (err) {
      console.error("❌ Failed to save identity:", err);
      setSaveError(
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to save. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  }, [isValid, name, greeting, systemPrompt, personality, selectedAvatarId, uploadedImage, chatbotId, onNext, navigate]);

  const previewAvatarSrc = uploadedImage || selectedAvatarUrl || null;

  const completeness = [
    { label: "Assistant name",       done: name.trim().length >= 2               },
    { label: "Avatar selected",      done: !!selectedAvatarId || !!uploadedImage  },
    { label: "Initial greeting",     done: greeting.trim().length > 0            },
    { label: "Personality selected", done: true                                  },
    { label: "System instructions",  done: systemPrompt.trim().length > 0        },
  ];

  return (
    <div style={{ minWidth: 0 }}>
      <style>{`
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin   { to { transform: rotate(360deg); } }
        .continue-btn:hover:not(:disabled) { filter: brightness(1.06); transform: translateY(-1px); }
      `}</style>

      {/* ── Page heading */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0F172A", margin: "0 0 6px", letterSpacing: "-0.5px" }}>
          Define Your Assistant's Identity
        </h1>
        <p style={{ fontSize: 14, color: "#64748B", margin: 0, lineHeight: 1.7 }}>
          Give your AI a name and personality that aligns with your brand's voice.
        </p>
      </div>

      {/* ── Error banner */}
      {(nameError || saveError) && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          backgroundColor: "#FEF2F2", border: "1px solid #FECACA",
          borderRadius: 10, padding: "11px 16px",
          fontSize: 13, color: "#991B1B", marginBottom: 16,
          animation: "fadeUp 200ms ease both",
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#EF4444", flexShrink: 0 }} />
          {nameError || saveError}
        </div>
      )}

      {/* ── Two-column layout */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 272px", gap: 20, alignItems: "start", minWidth: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          <IdentityCard
            name={name}
            onNameChange={(v) => { setName(v); setNameError(""); }}
            nameError={nameError}
            greeting={greeting}
            onGreetingChange={setGreeting}
            avatars={avatars}
            loadingAvatars={loadingAvatars}
            selectedAvatarId={selectedAvatarId}
            onAvatarSelect={handleAvatarSelect}
            uploadedImage={uploadedImage}
            onImageUpload={handleImageUpload}
          />
          <PersonalityCard
            personality={personality}
            onPersonalityChange={setPersonality}
            systemPrompt={systemPrompt}
            onSystemPromptChange={setSystemPrompt}
          />
        </div>

        <IdentitySidebar
          name={name}
          greeting={greeting}
          avatarSrc={previewAvatarSrc}
          personality={personality}
          completeness={completeness}
        />
      </div>

      {/* ── Footer */}
      <div style={{
        display: "flex", justifyContent: "flex-end",
        gap: 10, marginTop: 28, paddingTop: 20, borderTop: "1px solid #F1F5F9",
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
            transition: "filter 150ms ease, transform 150ms ease",
          }}
        >
          {isSaving ? (
            <>
              <div style={{
                width: 13, height: 13,
                border: "2px solid rgba(255,255,255,0.35)",
                borderTopColor: "#fff", borderRadius: "50%",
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