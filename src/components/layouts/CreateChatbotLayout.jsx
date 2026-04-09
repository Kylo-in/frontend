// src/components/layouts/CreateChatbotLayout.jsx
// Redesigned: left-sidebar wizard layout matching Cognitive Architect reference

import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Outlet, useParams, useLocation, useNavigate } from "react-router-dom";
import { Bot, Pencil, Layers, Cpu, Rocket, Settings, HelpCircle, Eye, Check, Globe } from "lucide-react";
import { getChatbotById, updateChatbot } from "../../api/chatbotAPI";
import { isChatbotNotFoundError } from "../../utils/apiErrorHandler";
import ChatbotNotFound from "../errors/ChatbotNotFound";
import { tokens } from "../../tokens";

export const ChatbotContext = createContext(null);

export default function CreateChatbotLayout() {
  const { chatbotId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [chatbotName, setChatbotName] = useState("New Assistant");
  const [isEditingName, setIsEditingName] = useState(false);
  const [isNameSaving, setIsNameSaving] = useState(false);
  const [isNameLoading, setIsNameLoading] = useState(false);
  const [nameError, setNameError] = useState("");
  const [chatbotNotFound, setChatbotNotFound] = useState(false);

  const steps = useMemo(
    () =>
      chatbotId
        ? [
          { id: 1, name: "Identity", icon: Bot, route: "identity" },
          { id: 2, name: "Knowledge", icon: Layers, route: "train" },
          { id: 3, name: "Behaviors", icon: Cpu, route: "customize" },
          { id: 4, name: "Deploy", icon: Rocket, route: "embed" },
        ]
        : [
          { id: 1, name: "Identity", icon: Bot, route: "identity" },
          { id: 2, name: "Knowledge", icon: Layers, route: "website" },
          { id: 3, name: "Behaviors", icon: Cpu, route: "customize" },
          { id: 4, name: "Deploy", icon: Rocket, route: "embed" },
        ],
    [chatbotId]
  );

  const [activeStep, setActiveStep] = useState(steps[0].id);

  useEffect(() => {
    const path = location.pathname.toLowerCase();
    const matched = steps.find((s) => path.includes(`/${s.route.toLowerCase()}`));
    setActiveStep(matched ? matched.id : steps[0].id);
  }, [location.pathname, steps]);

  const basePath = chatbotId ? `/chatbots/${chatbotId}` : "/create-chatbot";
  const progressPct = ((activeStep - 1) / (steps.length - 1)) * 100;

  const goToStepRoute = useCallback(
    (stepId) => {
      const step = steps.find((s) => s.id === stepId);
      if (step) navigate(`${basePath}/${step.route}`);
    },
    [steps, basePath, navigate]
  );

  // ── Fetch chatbot name ──────────────────────────────────────
  const fetchChatbot = useCallback(async () => {
    if (!chatbotId) return;
    setIsNameLoading(true);
    setNameError("");
    setChatbotNotFound(false);
    try {
      const data = await getChatbotById(chatbotId);
      const name = data?.name || data?.chatbot?.name;
      if (name) setChatbotName(name);
    } catch (err) {
      if (isChatbotNotFoundError(err)) setChatbotNotFound(true);
      else setNameError("Failed to load chatbot name");
    } finally {
      setIsNameLoading(false);
    }
  }, [chatbotId]);

  useEffect(() => { fetchChatbot(); }, [fetchChatbot]);

  const handleNameChange = useCallback((e) => setChatbotName(e.target.value), []);

  const saveChatbotName = useCallback(async (newName) => {
    if (!chatbotId) return;
    const trimmed = (newName || "").trim();
    if (!trimmed) { setNameError("Name cannot be empty"); return; }
    setIsNameSaving(true);
    setNameError("");
    try {
      await updateChatbot(chatbotId, { name: trimmed });
      setChatbotName(trimmed);
      setIsEditingName(false);
    } catch (err) {
      if (isChatbotNotFoundError(err)) setChatbotNotFound(true);
      else setNameError("Failed to save name");
    } finally {
      setIsNameSaving(false);
    }
  }, [chatbotId]);

  const handleNameBlur = useCallback(() => {
    if (!chatbotId) { setIsEditingName(false); if (!chatbotName.trim()) setChatbotName("New Assistant"); return; }
    saveChatbotName(chatbotName);
  }, [chatbotId, chatbotName, saveChatbotName]);

  const handleEditClick = useCallback(() => {
    setIsEditingName(true);
    setTimeout(() => document.querySelector("[data-name-input]")?.focus(), 50);
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === "Enter") e.currentTarget.blur();
    if (e.key === "Escape") { setIsEditingName(false); fetchChatbot(); }
  }, [fetchChatbot]);

  const contextValue = useMemo(() => ({ chatbotId, setChatbotNotFound }), [chatbotId]);

  if (chatbotNotFound) return <ChatbotNotFound chatbotId={chatbotId} />;

  const primary = tokens.primary;

  return (
    <ChatbotContext.Provider value={contextValue}>
      <style>{`
        @keyframes slideIn {
          from { opacity:0; transform:translateX(-6px); }
          to   { opacity:1; transform:translateX(0);   }
        }
        .snav-item { animation: slideIn 280ms ease both; }
        .snav-item:nth-child(1){ animation-delay:50ms; }
        .snav-item:nth-child(2){ animation-delay:100ms; }
        .snav-item:nth-child(3){ animation-delay:150ms; }
        .snav-item:nth-child(4){ animation-delay:200ms; }
        .snav-btn:hover { background-color: #F9FAFB !important; }
        .snav-btn-active { background-color: ${primary[50]} !important; }
        .preview-btn:hover { background-color: ${primary[50]} !important; }
      `}</style>

      <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#F8F9FB" }}>

        {/* ════════════════ SIDEBAR ════════════════ */}
        <aside style={{
          width: 216,
          flexShrink: 0,
          backgroundColor: "#fff",
          borderRight: "1px solid #E8EAED",
          display: "flex",
          flexDirection: "column",
          position: "sticky",
          top: 0,
          height: "100vh",
          overflowY: "auto",
        }}>

          {/* Bot card */}
          <div style={{ padding: "20px 16px 18px", borderBottom: "1px solid #F0F1F3" }}>

            {/* Avatar + name row */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 9, flexShrink: 0,
                background: `linear-gradient(135deg, ${primary[500]} 0%, ${primary[700]} 100%)`,
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: `0 2px 6px ${primary[200]}`,
              }}>
                <Bot size={18} color="#fff" strokeWidth={2} />
              </div>

              <div style={{ minWidth: 0, flex: 1 }}>
                {isEditingName ? (
                  <div>
                    <input
                      data-name-input
                      type="text"
                      value={chatbotName}
                      onChange={handleNameChange}
                      onBlur={handleNameBlur}
                      onKeyDown={handleKeyDown}
                      disabled={isNameSaving}
                      style={{
                        width: "100%", fontSize: 13, fontWeight: 600, color: "#111827",
                        border: "none", borderBottom: `2px solid ${primary[500]}`,
                        outline: "none", background: "transparent", padding: "1px 0",
                      }}
                    />
                    {isNameSaving && <span style={{ fontSize: 10, color: "#9CA3AF" }}>Saving…</span>}
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{
                      fontSize: 13, fontWeight: 600, color: "#111827",
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {isNameLoading ? "Loading…" : chatbotName}
                    </span>
                    <button onClick={handleEditClick} style={{
                      background: "none", border: "none", cursor: "pointer",
                      padding: "2px", borderRadius: 4, color: "#D1D5DB",
                      display: "flex", alignItems: "center", flexShrink: 0,
                    }}>
                      <Pencil size={10} />
                    </button>
                  </div>
                )}
                {nameError && (
                  <p style={{ fontSize: 10, color: "#EF4444", margin: "2px 0 0" }}>{nameError}</p>
                )}
              </div>
            </div>

            {/* Progress bar */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <span style={{ fontSize: 10, color: "#9CA3AF", fontWeight: 500 }}>Wizard Progress: {Math.round(progressPct)}%</span>
              </div>
              <div style={{ height: 3, backgroundColor: "#F0F1F3", borderRadius: 99, overflow: "hidden" }}>
                <div style={{
                  height: "100%", width: `${progressPct}%`,
                  background: `linear-gradient(90deg, ${primary[400]}, ${primary[600]})`,
                  borderRadius: 99, transition: "width 500ms ease",
                }} />
              </div>
            </div>
          </div>

          {/* Step nav */}
          <nav style={{ flex: 1, padding: "14px 8px" }}>
            {steps.map((step) => {
              const Icon = step.icon;
              const isActive = activeStep === step.id;
              const isCompleted = activeStep > step.id;
              const isLocked = step.id > activeStep + 1;

              return (
                <button
                  key={step.id}
                  className={`snav-item snav-btn${isActive ? " snav-btn-active" : ""}`}
                  onClick={() => !isLocked && goToStepRoute(step.id)}
                  disabled={isLocked}
                  style={{
                    width: "100%",
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "8px 10px",
                    borderRadius: 8, border: "none",
                    cursor: isLocked ? "not-allowed" : "pointer",
                    backgroundColor: isActive ? primary[50] : "transparent",
                    marginBottom: 2,
                    transition: "background-color 150ms ease",
                    textAlign: "left",
                    opacity: isLocked ? 0.35 : 1,
                  }}
                >
                  {/* Icon bubble */}
                  <div style={{
                    width: 26, height: 26, borderRadius: 6, flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    backgroundColor: isActive ? primary[500] : isCompleted ? "#10B981" : "#F3F4F6",
                    transition: "background-color 250ms ease",
                  }}>
                    {isCompleted
                      ? <Check size={12} color="#fff" strokeWidth={3} />
                      : <Icon size={12} color={isActive ? "#fff" : "#9CA3AF"} strokeWidth={2.5} />
                    }
                  </div>

                  <span style={{
                    fontSize: 13,
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? primary[700] : isCompleted ? "#374151" : "#6B7280",
                    transition: "color 200ms ease",
                    flex: 1,
                  }}>
                    {step.name}
                  </span>

                  {isActive && (
                    <div style={{
                      width: 3, height: 14, borderRadius: 99,
                      backgroundColor: primary[500], flexShrink: 0,
                    }} />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom utility */}
          <div style={{ padding: "14px 10px", borderTop: "1px solid #F0F1F3" }}>
            <button className="preview-btn" style={{
              width: "100%", padding: "8px 0", borderRadius: 8,
              border: `1.5px solid ${primary[200]}`,
              background: "transparent", color: primary[600],
              fontSize: 13, fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              marginBottom: 8, transition: "background-color 150ms ease",
            }}>
              <Eye size={14} /> Preview Bot
            </button>

            <div style={{ display: "flex", gap: 6 }}>
              {[["Settings", Settings], ["Support", HelpCircle]].map(([label, Icon]) => (
                <button key={label} style={{
                  flex: 1, padding: "6px 0", borderRadius: 7, border: "none",
                  background: "#F3F4F6", color: "#6B7280",
                  fontSize: 11, fontWeight: 500, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
                }}>
                  <Icon size={11} /> {label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ════════════════ MAIN ════════════════ */}
        <main style={{ flex: 1, minWidth: 0, padding: "32px 40px", overflowY: "auto" }}>

          {/* Step label */}
          <p style={{
            fontSize: 11, fontWeight: 700, letterSpacing: "0.1em",
            color: primary[500], textTransform: "uppercase", marginBottom: 6, marginTop: 0,
          }}>
            STEP {String(activeStep).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
          </p>

          <Outlet />
        </main>
      </div>
    </ChatbotContext.Provider>
  );
}