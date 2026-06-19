// src/features/layout/CreateChatbotLayout.jsx

import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Outlet, useParams, useLocation, useNavigate } from "react-router-dom";
import { Bot, Pencil, Layers, Cpu, Rocket, Settings, HelpCircle, Eye, Check, LayoutDashboard, GitBranch, ChevronRight, Sparkles, Palette } from "lucide-react";
import { IconCollapseLeft } from "../../components/ui/KyloIcons";
import { useNavigationGuard } from "../../context/NavigationGuardContext";
import { getChatbotById, updateChatbot, getChatbotWebsite, getEmbedConfig } from "../../services/chatbotService";
import { presetDataUrl } from "../chatbots/create/step1/components/AvatarPicker";
import { isChatbotNotFoundError } from "../../utils/apiErrorHandler";
import ChatbotNotFound from "../../components/errors/ChatbotNotFound";
import { tokens } from "../../tokens";

export const ChatbotContext = createContext(null);

// ── Status pill (used in sidebar when bot is live/disabled) ──────────────
function StatusPill({ mode, isTrainingNow }) {
  const cfg = mode === "disabled"
    ? { dot: "#9CA3AF", bg: "#F3F4F6", color: "#374151", label: "Disabled" }
    : isTrainingNow
      ? { dot: "#F59E0B", bg: "#FEF3C7", color: "#92400E", label: "Re-training" }
      : { dot: "#10B981", bg: "#ECFDF5", color: "#065F46", label: "Live" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: "3px 10px", borderRadius: 99,
      backgroundColor: cfg.bg, color: cfg.color,
      fontSize: 11, fontWeight: 700, letterSpacing: "0.04em",
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: "50%",
        backgroundColor: cfg.dot,
        animation: isTrainingNow ? "pulse 1.5s ease-in-out infinite" : undefined,
      }} />
      {cfg.label}
    </span>
  );
}

export default function CreateChatbotLayout() {
  const { chatbotId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { dirty: flowDirty, setBlockedPath } = useNavigationGuard() || {};
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [chatbotName, setChatbotName] = useState("New Assistant");
  const [isEditingName, setIsEditingName] = useState(false);
  const [isNameSaving, setIsNameSaving] = useState(false);
  const [isNameLoading, setIsNameLoading] = useState(false);
  const [nameError, setNameError] = useState("");
  const [chatbotNotFound, setChatbotNotFound] = useState(false);

  // Avatar visuals for the sidebar identity card. Falls back to a preset
  // SVG when no custom avatar is uploaded.
  const [chatbotAvatar, setChatbotAvatar] = useState({ url: null, preset: "" });

  // ── Mode detection: 'draft' | 'live' | 'disabled' ──────────────────────
  const [chatbotMode, setChatbotMode] = useState("draft");
  const [chatbotMeta, setChatbotMeta] = useState({ hasEmbeddings: false, isEmbedEnabled: false, isTrainingNow: false });

  const refreshMode = useCallback(async () => {
    if (!chatbotId) {
      setChatbotMode("draft");
      return;
    }
    try {
      const [website, embed] = await Promise.all([
        getChatbotWebsite(chatbotId).catch(() => []),
        getEmbedConfig(chatbotId).catch(() => null),
      ]);
      const first = Array.isArray(website) && website.length > 0 ? website[0] : null;
      const hasEmbeddings = !!first?.has_embeddings;
      const isEmbedEnabled = !!embed?.chatbot?.is_embed_enabled;
      const isTrainingNow = first?.job_status === "processing" || first?.job_status === "queued";
      setChatbotMeta({ hasEmbeddings, isEmbedEnabled, isTrainingNow });
      setChatbotMode(hasEmbeddings ? (isEmbedEnabled ? "live" : "disabled") : "draft");
    } catch {
      setChatbotMode("draft");
    }
  }, [chatbotId]);

  useEffect(() => { refreshMode(); }, [refreshMode]);

  const isLive = chatbotMode === "live" || chatbotMode === "disabled";

  // Native beforeunload guard for the draft wizard. While a freshly-created
  // bot is still in 'draft' mode (no embeddings yet) and the user is on
  // identity/website (i.e. has not reached the deploy step), warn before
  // closing/reloading — abandoning here leaves an unconfigured row behind.
  // Scoped locally rather than via NavigationGuardContext.setDirty so it
  // doesn't clobber FlowBuilder's own dirty state.
  useEffect(() => {
    const path = location.pathname.toLowerCase();
    const onDeployStep = path.endsWith("/embed");
    const isDraftWizard = chatbotMode === "draft" && !!chatbotId && !onDeployStep;
    if (!isDraftWizard) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [chatbotMode, chatbotId, location.pathname]);

  // ── Grouped IA (Balanced direction) ────────────────────────────────────
  // CREATE wizard: the minimum linear path to a live bot — Identity, Knowledge,
  //   Deploy. Everything else defaults and is tuned later. No group headers.
  // EDIT view: the full grouped sidebar — Agent · Knowledge · Abilities · Widget,
  //   with Overview pinned on top once the bot is live.
  // Each step carries an optional `group` label; the nav inserts a header
  // whenever the group changes. `id`s stay sequential in nav order so the
  // wizard gating + active/visited logic keep working unchanged.
  const steps = useMemo(
    () => {
      if (!chatbotId) {
        // Linear creation wizard — no groups. Identity is retired; the
        // wizard goes straight from Knowledge to Deploy. Behaviour, Skills,
        // Flows and Appearance are surfaced as `postLaunch: true` markers
        // so the sidebar shows them grayed-out with an "After launch" hint
        // — gives users visibility into what they get once the bot is live
        // without breaking the linear path to launch.
        return [
          { id: 1, name: "Knowledge",  icon: Layers,   route: "website"  },
          { id: 2, name: "Deploy",     icon: Rocket,   route: "embed"    },
          { id: 3, name: "Behaviour",  icon: Cpu,      route: "behavior",  postLaunch: true },
          { id: 4, name: "Skills",     icon: Sparkles, route: "skills",    postLaunch: true, comingSoon: true },
          { id: 5, name: "Flows",      icon: GitBranch,route: "flows",     postLaunch: true, comingSoon: true },
          { id: 6, name: "Appearance", icon: Palette,  route: "customize", postLaunch: true },
        ];
      }

      // Edit view — grouped. Identity is retired (its only remaining
      // fields are covered by the sidebar pencil + Appearance). Skills and
      // Flows are temporarily marked `comingSoon` so they render but
      // aren't clickable and the routes redirect away. Lift the flag once
      // each feature is shippable.
      const grouped = [
        { name: "Behaviour",  icon: Cpu,       route: "behavior", group: "Agent"     },
        { name: "Knowledge",  icon: Layers,    route: "sources",  group: "Knowledge" },
        { name: "Skills",     icon: Sparkles,  route: "skills",   group: "Abilities", comingSoon: true },
        { name: "Appearance", icon: Palette,   route: "customize",group: "Widget"    },
        { name: "Deploy",     icon: Rocket,    route: "embed",    group: "Widget"    },
        { name: "Flows",      icon: GitBranch, route: "flows",    group: "Advanced",  comingSoon: true },
      ].map((s, i) => ({ ...s, id: i + 1 }));

      if (isLive) {
        return [{ id: 0, name: "Overview", icon: LayoutDashboard, route: "overview", group: null }, ...grouped];
      }
      return grouped;
    },
    [chatbotId, isLive]
  );

  const [activeStep, setActiveStep] = useState(steps[0].id);
  const [maxVisited, setMaxVisited] = useState(steps[0].id);

  useEffect(() => {
    const path = location.pathname.toLowerCase();
    const matched = steps.find((s) => path.includes(`/${s.route.toLowerCase()}`));
    const next = matched ? matched.id : steps[0].id;
    setActiveStep(next);
    setMaxVisited((prev) => Math.max(prev, next));
  }, [location.pathname, steps]);

  const basePath = chatbotId ? `/chatbots/${chatbotId}` : "/create-chatbot";

  const goToStepRoute = useCallback(
    (stepId) => {
      const step = steps.find((s) => s.id === stepId);
      if (!step) return;
      const target = `${basePath}/${step.route}`;
      if (flowDirty) {
        setBlockedPath?.(target);
        return;
      }
      navigate(target);
    },
    [steps, basePath, navigate, flowDirty, setBlockedPath]
  );

  // ── Advance to next step (passed to child routes via outlet context) ──
  const handleNext = useCallback(() => {
    goToStepRoute(activeStep + 1);
  }, [activeStep, goToStepRoute]);

  // ── Fetch chatbot name ────────────────────────────────────────────────
  const fetchChatbot = useCallback(async () => {
    if (!chatbotId) return;
    setIsNameLoading(true);
    setNameError("");
    setChatbotNotFound(false);
    try {
      const data = await getChatbotById(chatbotId);
      const name = data?.name || data?.chatbot?.name;
      if (name) setChatbotName(name);
      setChatbotAvatar({
        url:    data?.avatar?.image_url || data?.avatar_url || null,
        preset: data?.avatar_preset || "",
      });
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
    if (!chatbotId) {
      setIsEditingName(false);
      if (!chatbotName.trim()) setChatbotName("New Assistant");
      return;
    }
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

  // ── Preview Bot — jumps to Appearance with the live preview expanded.
  // We used to open the public preview URL in a new tab, but that hid the
  // editing surface — users couldn't tweak colours / position and see the
  // result without juggling tabs. The Appearance tab's fullscreen preview
  // gives the same big-canvas view AND keeps the customise panel one click
  // away, so we route there with ?preview=1 and let WidgetPreview auto-
  // expand on mount.
  const handlePreviewBot = useCallback(() => {
    if (!chatbotId) return;
    navigate(`/chatbots/${chatbotId}/customize?preview=1`);
  }, [chatbotId, navigate]);

  const contextValue = useMemo(
    () => ({
      chatbotId,
      chatbotName,
      setChatbotName,
      setChatbotNotFound,
      mode: chatbotMode,
      meta: chatbotMeta,
      refreshMode,
      isLive,
    }),
    [chatbotId, chatbotName, chatbotMode, chatbotMeta, refreshMode, isLive]
  );

  if (chatbotNotFound) return <ChatbotNotFound chatbotId={chatbotId} />;

  const primary = tokens.primary;

  return (
    <ChatbotContext.Provider value={contextValue}>
      <style>{`
        @keyframes slideIn {
          from { opacity:0; transform:translateX(-6px); }
          to   { opacity:1; transform:translateX(0);   }
        }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        .snav-item { animation: slideIn 280ms ease both; }
        .snav-item:nth-child(1){ animation-delay:50ms;  }
        .snav-item:nth-child(2){ animation-delay:100ms; }
        .snav-item:nth-child(3){ animation-delay:150ms; }
        .snav-item:nth-child(4){ animation-delay:200ms; }
        .snav-btn:hover        { background-color: var(--surface-sunk) !important; color: var(--ink-900) !important; }
        .snav-btn-active       { background-color: var(--accent-50) !important; }
        .preview-btn:hover     { background-color: var(--accent-50) !important; }
      `}</style>

      {/*
        ── Root shell ────────────────────────────────────────────────────
        height:100vh + overflow:hidden keeps the layout pinned to the
        viewport. Each scrollable region (sidebar, main) handles its own
        overflowY so the browser never double-scrolls.
      */}
      <style>{`
        /* Fill the remaining height of the parent (.main from DashboardLayout) — do NOT use 100vh,
           the dashboard topbar already consumed part of the viewport. */
        .wizard-shell { display: flex; flex: 1; min-height: 0; height: 100%; overflow: hidden; background-color: var(--bg, #F8F9FB); }
        .wizard-aside { flex-shrink: 0; background-color: var(--surface, #fff); border-right: 1px solid var(--hairline, #E8EAED); display: flex; flex-direction: column; height: 100%; overflow: hidden; transition: width 240ms cubic-bezier(0.4,0,0.2,1); }
        .wizard-aside.expanded  { width: 216px; }
        .wizard-aside.collapsed { width: 56px; }
        /* No vertical padding on the scroll container itself: that lets a child
           header use position:sticky;top:0 and pin flush to the top while the
           body scrolls beneath it. Vertical spacing is applied on the inner
           wrapper instead (see .wizard-page below / conditional paddingTop). */
        .wizard-main  { flex: 1; min-width: 0; min-height: 0; height: 100%; overflow-y: auto; padding: 0 40px; box-sizing: border-box; }
        .wizard-main-full { flex: 1; min-width: 0; min-height: 0; height: 100%; overflow: hidden; box-sizing: border-box; padding: 0; position: relative; display: flex; flex-direction: column; }
        @media (max-width: 1100px) {
          .wizard-aside.expanded { width: 192px; }
          .wizard-main  { padding: 0 28px; }
        }
        @media (max-width: 900px) {
          .wizard-aside.expanded { width: 56px; }
          .wizard-main  { padding: 0 20px; }
        }
      `}</style>
      <div className="wizard-shell">

        {/* ══════════════ SIDEBAR ══════════════ */}
        <aside className={`wizard-aside ${sidebarCollapsed ? "collapsed" : "expanded"}`}>

          {/* Bot identity card. The avatar reflects the chatbot's actual
              avatar (custom upload first, then preset SVG, then the
              gradient Bot fallback for fresh bots with neither). */}
          <div style={{ padding: sidebarCollapsed ? "14px 8px" : "18px 12px 14px", borderBottom: "1px solid var(--hairline, #F0F1F3)", display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
            <div style={{
              width: 34, height: 34, borderRadius: 9, flexShrink: 0, overflow: "hidden",
              background: (chatbotAvatar.url || chatbotAvatar.preset)
                ? "transparent"
                : `linear-gradient(135deg, ${primary[500]} 0%, ${primary[700]} 100%)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: `0 2px 6px ${primary[200]}`,
            }}>
              {chatbotAvatar.url ? (
                <img
                  src={chatbotAvatar.url}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : chatbotAvatar.preset ? (
                <img
                  src={presetDataUrl(chatbotAvatar.preset)}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <Bot size={16} color="#fff" strokeWidth={2} />
              )}
            </div>

            <div style={{
              minWidth: 0, flex: 1,
              opacity: sidebarCollapsed ? 0 : 1,
              maxWidth: sidebarCollapsed ? 0 : 200,
              overflow: "hidden",
              transition: "opacity 200ms ease, max-width 200ms ease",
            }}>
              {isEditingName ? (
                <div>
                  <input
                    data-name-input type="text" value={chatbotName}
                    onChange={handleNameChange} onBlur={handleNameBlur}
                    onKeyDown={handleKeyDown} disabled={isNameSaving}
                    style={{ width: "100%", fontSize: 13, fontWeight: 600, color: "var(--ink-900, #111827)", border: "none", borderBottom: `2px solid ${primary[500]}`, outline: "none", background: "transparent", padding: "1px 0" }}
                  />
                  {isNameSaving && <span style={{ fontSize: 10, color: "var(--ink-400, #9CA3AF)" }}>Saving…</span>}
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-900, #111827)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {isNameLoading ? "Loading…" : chatbotName}
                  </span>
                  <button onClick={handleEditClick} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", borderRadius: 4, color: "var(--ink-300, #D1D5DB)", display: "flex", alignItems: "center", flexShrink: 0 }}>
                    <Pencil size={10} />
                  </button>
                </div>
              )}
              {nameError && <p style={{ fontSize: 10, color: "#EF4444", margin: "2px 0 0" }}>{nameError}</p>}
              {isLive && !sidebarCollapsed && (
                <div style={{ marginTop: 6 }}>
                  <StatusPill mode={chatbotMode} isTrainingNow={chatbotMeta.isTrainingNow} />
                </div>
              )}
            </div>
          </div>

          {/* Step nav */}
          <nav style={{ flex: 1, padding: "10px 6px", overflowY: "auto" }}>
            {steps.map((step, i) => {
              const Icon = step.icon;
              const isActive = activeStep === step.id;
              // Linear gating is a *wizard* concern only: when the user is
              // still building a brand-new bot at /create-chatbot, we want
              // them moving through Identity → Knowledge → Deploy in order
              // and don't want to expose half-configured states. Once the
              // bot has a chatbotId in the URL (any /chatbots/:id/... route)
              // they're in the edit view — every tab is free, regardless of
              // whether the bot has embeddings yet, has been deployed, or
              // is paused. The previous logic used `isLive` here, which
              // mistakenly applied wizard gating to existing-but-not-yet-
              // indexed bots, blocking jumps from Identity to Deploy.
              const inEditView    = !!chatbotId;
              const isPostLaunch  = !!step.postLaunch;
              const isComingSoon  = !!step.comingSoon;
              // SOON badge covers both wizard-only "after launch" markers
              // and edit-view tabs that aren't shippable yet.
              const showSoonBadge = isPostLaunch || isComingSoon;
              const isLocked      = isPostLaunch || isComingSoon
                ? true                                            // disabled markers
                : inEditView
                  ? false                                         // edit view → free navigation
                  : step.id > Math.max(maxVisited, activeStep) + 1; // wizard → linear

              // Group header — rendered when this step opens a new group.
              const prevGroup = i > 0 ? steps[i - 1].group : null;
              const showHeader = !sidebarCollapsed && step.group && step.group !== prevGroup;

              // Show a divider + "After launch" header before the first
              // postLaunch item in the create wizard.
              const prevIsLive = i > 0 && !steps[i - 1].postLaunch;
              const showPostLaunchHeader = !sidebarCollapsed && isPostLaunch && prevIsLive;

              return (
                <React.Fragment key={step.id}>
                {showHeader && (
                  <div style={{
                    fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
                    textTransform: "uppercase", color: "var(--ink-400, #9CA3AF)",
                    padding: "12px 10px 4px", userSelect: "none",
                  }}>
                    {step.group}
                  </div>
                )}
                {showPostLaunchHeader && (
                  <div style={{
                    fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
                    textTransform: "uppercase", color: "var(--ink-400, #9CA3AF)",
                    padding: "14px 10px 4px", marginTop: 6,
                    borderTop: "1px dashed var(--hairline-2, #E5E7EB)", userSelect: "none",
                  }}>
                    After launch
                  </div>
                )}
                {/* Visual treatment mirrors the dashboard sidebar's
                    NavItem: plain icon (no filled square), accent-tinted
                    pill when active. Both sidebars now read as siblings
                    instead of two separate visual languages. */}
                <button
                  className={`snav-item snav-btn${isActive ? " snav-btn-active" : ""}`}
                  title={
                    isComingSoon  ? `${step.name} — coming soon`
                  : isPostLaunch  ? `${step.name} — available after you deploy`
                  : step.name
                  }
                  onClick={() => !isLocked && goToStepRoute(step.id)}
                  disabled={isLocked}
                  style={{
                    width: "100%", display: "flex", alignItems: "center",
                    gap: sidebarCollapsed ? 0 : 10,
                    padding: sidebarCollapsed ? "9px 0" : "9px 12px",
                    justifyContent: sidebarCollapsed ? "center" : "flex-start",
                    borderRadius: 9, border: "none",
                    cursor: isLocked ? "not-allowed" : "pointer",
                    backgroundColor: isActive ? "var(--accent-50)" : "transparent",
                    color: isActive ? "var(--accent)" : "var(--ink-700)",
                    marginBottom: 2, textAlign: "left",
                    opacity: isLocked ? (showSoonBadge ? 0.55 : 0.35) : 1,
                    transition: "background-color 150ms ease, color 150ms ease, padding 240ms ease",
                  }}
                >
                  <Icon
                    size={16}
                    strokeWidth={2}
                    style={{ flexShrink: 0, color: "currentColor" }}
                  />

                  <span style={{
                    fontSize: 14, fontWeight: isActive ? 600 : 500,
                    color: "currentColor",
                    flex: 1, whiteSpace: "nowrap", overflow: "hidden",
                    opacity: sidebarCollapsed ? 0 : 1,
                    maxWidth: sidebarCollapsed ? 0 : 140,
                    transition: "opacity 200ms ease, max-width 200ms ease",
                  }}>
                    {step.name}
                  </span>

                  {showSoonBadge && !sidebarCollapsed && (
                    <span style={{
                      fontSize: 9, fontWeight: 700, letterSpacing: "0.04em",
                      padding: "2px 6px", borderRadius: 99,
                      background: "var(--surface-sunk)", color: "var(--ink-500)",
                      flexShrink: 0,
                    }}>SOON</span>
                  )}
                </button>
                </React.Fragment>
              );
            })}
          </nav>

          {/* Bottom: utility + collapse toggle */}
          <div style={{ padding: "10px 6px", borderTop: "1px solid var(--hairline, #F0F1F3)" }}>
            {/* Preview / Settings / Support — hidden when collapsed */}
            {!sidebarCollapsed && (
              <>
                <button
                  className="preview-btn"
                  onClick={handlePreviewBot}
                  disabled={!chatbotId}
                  title={chatbotId ? "Jump to Appearance with the live preview expanded" : "Save the bot first to preview"}
                  style={{
                    width: "100%", padding: "7px 0", borderRadius: 8,
                    border: `1.5px solid ${primary[200]}`,
                    background: "transparent",
                    color: chatbotId ? primary[600] : "var(--ink-400, #9CA3AF)",
                    fontSize: 12, fontWeight: 600,
                    cursor: chatbotId ? "pointer" : "not-allowed",
                    opacity: chatbotId ? 1 : 0.6,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                    marginBottom: 6, transition: "background-color 150ms ease",
                  }}
                >
                  <Eye size={13} /> Preview Bot
                </button>
                <div style={{ display: "flex", gap: 5, marginBottom: 6 }}>
                  {[[Settings, "Settings"], [HelpCircle, "Support"]].map(([Icon, label]) => (
                    <button key={label} style={{
                      flex: 1, padding: "5px 0", borderRadius: 7, border: "none",
                      background: "var(--surface-sunk, #F3F4F6)", color: "var(--ink-500, #6B7280)",
                      fontSize: 11, fontWeight: 500, cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
                    }}>
                      <Icon size={11} /> {label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Collapse toggle */}
            <button
              onClick={() => setSidebarCollapsed(v => !v)}
              style={{
                width: "100%", display: "flex", alignItems: "center",
                justifyContent: sidebarCollapsed ? "center" : "flex-start",
                gap: 8, padding: sidebarCollapsed ? "8px 0" : "7px 10px",
                borderRadius: 8, border: "none", background: "transparent",
                color: "var(--ink-400, #9CA3AF)", cursor: "pointer", fontSize: 12, fontWeight: 500,
                transition: "background-color 120ms ease",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "var(--surface-sunk, #F9FAFB)"; e.currentTarget.style.color = "var(--ink-700, #374151)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--ink-400, #9CA3AF)"; }}
            >
              {sidebarCollapsed
                ? <ChevronRight size={15} />
                : <><IconCollapseLeft size={15} /><span>Collapse</span></>
              }
            </button>
          </div>
        </aside>

        {/* ══════════════ MAIN ══════════════ */}
        {location.pathname.toLowerCase().includes("/flows") ? (
          <main className="wizard-main-full">
            <Outlet context={{ onNext: handleNext }} />
          </main>
        ) : (
          <main className="wizard-main">
            {/* Every tab now uses the shared TabHeader which is sticky-top
                by default, so they all need paddingTop:0 to let the header
                pin flush. The wrapper just centres content and gives a
                little room at the bottom for the sticky TabFooter to clear
                the page bottom on short pages. */}
            <div style={{
              maxWidth: 1100, margin: "0 auto",
              paddingTop: 0, paddingBottom: 0,
            }}>
              {/* Step counter only makes sense in the linear create wizard.
                  In the free-roam edit view there is no "step N of M".
                  postLaunch entries are excluded from the count because they
                  are not part of the launch path. */}
              {!chatbotId && (() => {
                const launchSteps = steps.filter(s => !s.postLaunch);
                return (
                  <p style={{
                    fontSize: 11, fontWeight: 700, letterSpacing: "0.1em",
                    color: primary[500], textTransform: "uppercase",
                    marginBottom: 6, marginTop: 0,
                  }}>
                    STEP {String(activeStep).padStart(2, "0")} / {String(launchSteps.length).padStart(2, "0")}
                  </p>
                );
              })()}

              <Outlet context={{ onNext: handleNext }} />
            </div>
          </main>
        )}
      </div>

    </ChatbotContext.Provider>
  );
}