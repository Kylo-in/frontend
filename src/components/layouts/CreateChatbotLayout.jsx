// src/components/layouts/CreateChatbotLayout.jsx
//
// Migrated from hardcoded Tailwind colors → Kylo design system.
//
// BEFORE → AFTER
// ──────────────────────────────────────────────────────────────
//  bg-[#f9fafb]           → bg-neutral-50
//  bg-[#0D7FFF]           → bg-primary-500
//  border-[#0D7FFF]       → border-primary-500
//  border-gray-200        → border-neutral-200
//  bg-gray-50             → bg-neutral-50
//  bg-gray-100            → bg-neutral-100
//  bg-gray-200            → bg-neutral-200
//  bg-gray-300            → bg-neutral-300
//  text-gray-900          → text-neutral-800
//  text-gray-800          → text-neutral-700
//  text-gray-500          → text-neutral-500
//  text-gray-400          → text-neutral-400
//  text-red-600           → text-error
//  text-xl font-semibold  → text-h5 font-semibold  (20px = h5)
//  text-sm                → text-body-small
//  text-xs                → text-caption
//  bg-emerald-500         → bg-success   (#10B981 — exact match)
//  bg-emerald-400         → bg-success   (no success-light variant needed here)
//  shadow-md              → shadow-md    (already correct token key)
// ──────────────────────────────────────────────────────────────

import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Outlet, useParams, useLocation, useNavigate } from "react-router-dom";
import { Globe, Upload, Sparkles, Check, Bot, Pencil } from "lucide-react";
import { getChatbotById, updateChatbot } from "../../api/chatbotAPI";
import { isChatbotNotFoundError } from "../../utils/apiErrorHandler";
import ChatbotNotFound from "../errors/ChatbotNotFound";

export const ChatbotContext = createContext(null);

export default function CreateChatbotLayout() {
  const { chatbotId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [chatbotName, setChatbotName] = useState("Customer Support Bot");
  const [isEditingName, setIsEditingName] = useState(false);
  const [isNameSaving, setIsNameSaving] = useState(false);
  const [isNameLoading, setIsNameLoading] = useState(false);
  const [nameError, setNameError] = useState("");
  const [chatbotNotFound, setChatbotNotFound] = useState(false);

  const steps = useMemo(
    () =>
      chatbotId
        ? [
            { id: 1, name: "Setup",        icon: Globe,     route: "train"     },
            { id: 2, name: "Customize",    icon: Upload,    route: "customize" },
            { id: 3, name: "Embed Widget", icon: Sparkles,  route: "embed"     },
          ]
        : [
            { id: 1, name: "Setup",        icon: Globe,     route: "website"   },
            { id: 2, name: "Customize",    icon: Upload,    route: "customize" },
            { id: 3, name: "Embed Widget", icon: Sparkles,  route: "embed"     },
          ],
    [chatbotId]
  );

  const [activeStep, setActiveStep] = useState(steps[0].id);

  useEffect(() => {
    const path = location.pathname.toLowerCase();
    const matched = steps.find((step) =>
      path.includes(`/${step.route.toLowerCase()}`)
    );
    setActiveStep(matched ? matched.id : steps[0].id);
  }, [location.pathname, steps]);

  const basePath = chatbotId ? `/chatbots/${chatbotId}` : "/create-chatbot";

  const goToStepRoute = useCallback((stepId) => {
    const step = steps.find((s) => s.id === stepId);
    if (!step) return;
    navigate(`${basePath}/${step.route}`);
  }, [steps, basePath, navigate]);

  const fetchChatbot = useCallback(async () => {
    if (!chatbotId) return;
    setIsNameLoading(true);
    setNameError("");
    setChatbotNotFound(false);

    try {
      const data = await getChatbotById(chatbotId);
      if (data?.name) {
        setChatbotName(data.name);
      } else if (data?.chatbot?.name) {
        setChatbotName(data.chatbot.name);
      }
    } catch (err) {
      console.error("Failed to load chatbot:", err);
      if (isChatbotNotFoundError(err)) {
        setChatbotNotFound(true);
      } else {
        setNameError("Failed to load chatbot name");
      }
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
      console.error("Failed to save chatbot name:", err);
      if (isChatbotNotFoundError(err)) {
        setChatbotNotFound(true);
      } else {
        setNameError("Failed to save name");
      }
    } finally {
      setIsNameSaving(false);
    }
  }, [chatbotId]);

  const handleNameBlur = useCallback(() => {
    if (!chatbotId) {
      setIsEditingName(false);
      if (!chatbotName.trim()) setChatbotName("Customer Support Bot");
      return;
    }
    saveChatbotName(chatbotName);
  }, [chatbotId, chatbotName, saveChatbotName]);

  const handleEditClick = useCallback(() => {
    setIsEditingName(true);
    setTimeout(() => {
      const el = document.querySelector("input[autoFocus]");
      if (el) el.focus();
    }, 50);
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      setIsEditingName(false);
      fetchChatbot();
    }
  }, [fetchChatbot]);

  const contextValue = useMemo(() => ({
    chatbotId,
    setChatbotNotFound,
  }), [chatbotId]);

  if (chatbotNotFound) {
    return <ChatbotNotFound chatbotId={chatbotId} />;
  }

  return (
    <ChatbotContext.Provider value={contextValue}>
      <div className="min-h-screen bg-neutral-50">
        <div className="max-w-7xl mx-auto">

          {/* ── Chatbot Header ────────────────────────────────────── */}
          <div className="bg-white border border-neutral-200 rounded-xl shadow-sm p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-5">

            {/* Left: Bot Info */}
            <div className="flex items-center gap-4">
              {/* Bot avatar — bg-primary-500 replaces hardcoded #0D7FFF */}
              <div className="w-14 h-14 rounded-xl flex items-center justify-center bg-primary-500 shadow-md">
                <Bot className="w-7 h-7 text-white" strokeWidth={2} />
              </div>

              <div>
                {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={chatbotName}
                      onChange={handleNameChange}
                      onBlur={handleNameBlur}
                      onKeyDown={handleKeyDown}
                      autoFocus
                      disabled={isNameSaving}
                      className="text-h5 font-semibold text-neutral-800 border-b-2 border-primary-500 focus:outline-none bg-transparent px-1 -ml-1"
                    />
                    {isNameSaving && (
                      <span className="text-body-small text-neutral-500">Saving…</span>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <h2 className="text-h5 font-semibold text-neutral-800 tracking-tight">
                      {isNameLoading ? "Loading…" : chatbotName}
                    </h2>
                    <button
                      onClick={handleEditClick}
                      className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1.5 rounded-md hover:bg-neutral-100"
                      aria-label="Edit chatbot name"
                    >
                      <Pencil size={15} className="text-neutral-400" />
                    </button>
                  </div>
                )}

                <p className="text-body-small text-neutral-500 mt-1 font-medium">
                  Setup in progress
                </p>

                {nameError && (
                  <p className="text-caption text-error mt-2">{nameError}</p>
                )}
              </div>
            </div>

            {/* Right: Steps pill */}
            <div className="flex items-center bg-neutral-50 rounded-full border border-neutral-200 px-1.5 py-1.5 shadow-inner">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const isActive    = activeStep === step.id;
                const isCompleted = activeStep > step.id;

                return (
                  <React.Fragment key={step.id}>
                    <button
                      onClick={() => goToStepRoute(step.id)}
                      className={`flex items-center gap-2.5 px-5 py-2 rounded-full text-body-small font-semibold transition-all duration-300 ${
                        isActive
                          ? "bg-primary-500 text-white shadow-md scale-105"
                          : isCompleted
                          ? "text-neutral-700 hover:bg-neutral-100"
                          : "text-neutral-500 hover:bg-neutral-100"
                      }`}
                    >
                      {/* Step icon bubble */}
                      <div
                        className={`w-5 h-5 flex items-center justify-center rounded-full transition-all duration-300 ${
                          isCompleted
                            ? "bg-success text-white"
                            : isActive
                            ? "bg-white/30 text-white"
                            : "bg-neutral-200 text-neutral-500"
                        }`}
                      >
                        {isCompleted ? (
                          <Check size={13} strokeWidth={3} />
                        ) : (
                          <Icon size={13} strokeWidth={2.5} />
                        )}
                      </div>

                      <span className="whitespace-nowrap">{step.name}</span>
                    </button>

                    {/* Connector line between steps */}
                    {index < steps.length - 1 && (
                      <div
                        className={`w-4 h-0.5 mx-1 rounded-full transition-colors duration-300 ${
                          activeStep > step.id ? "bg-success" : "bg-neutral-300"
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* ── Step Content ──────────────────────────────────────── */}
          <div className="bg-white border border-neutral-200 rounded-xl shadow-sm p-8">
            <Outlet />
          </div>

        </div>
      </div>
    </ChatbotContext.Provider>
  );
}