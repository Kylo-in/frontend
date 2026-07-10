// src/features/chatbots/create/step3/Step3Customize.jsx
//
// "Widget ▸ Appearance" — everything visitors see: colour, name, welcome
// bubble, launcher icon, position, and branding toggle.
//
//   ┌──────────────────────────────────────┬──────────────────────────────┐
//   │ Accent colour  ● ● ● ● ● ● ● ●  [+] │  ┌──────────────────────┐   │
//   │ Bot identity                         │  │  LIVE PREVIEW        │   │
//   │   Bot name  [Aria          ]         │  │                      │   │
//   │   Welcome   [Hi! How can I…]         │  │  (iframe + widget)   │   │
//   │ Launcher icon  [💬][💭][✦][🤖]       │  │                      │   │
//   │ Position  [Bottom right][Bottom left]│  └──────────────────────┘   │
//   │ Powered by Kylo              ○──●   │                              │
//   └──────────────────────────────────────┴──────────────────────────────┘
//
// Active states (colour swatches, position pills, launcher icon tiles) all
// route through the same TINT_BG / TINT_TEXT / TINT_BORDER triple so the
// tab speaks the same visual language as BehaviorTab.
//
// The `expanded` preview state is lifted here so the "Preview" button in
// TabHeader.actions can trigger it directly. The button is gated on
// `hasKnowledge` — no point previewing a bot with nothing to say.
//
// All changes autosave through the existing debounced handleSave path.

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from "@/config/api";
import {
  BookOpen, ArrowRight, Eye, Save,
  MessageSquare, MessageCircle, Sparkles, Bot,
} from 'lucide-react';
import {
  getChatbotById,
  getChatbotWebsite,
  getEmbedConfig,
  updateWidgetConfig,
  updateChatbot,
  fetchAvailableAvatars,
  assignAvatarToChatbot,
} from '@/services/chatbotService';
import { useChatbotErrorHandler } from '@/hooks/useChatbotErrorHandler';
import { useNavigationGuard } from '@/context/NavigationGuardContext';
import { toast } from '@/lib/toast';
import ErrorMessage from '@/components/common/ErrorMessage';

import WidgetLoading from './components/WidgetLoading';
import WidgetPreview from './components/WidgetPreview';
import { TabHeader, TabBody, SectionCard } from '../../_shared';
import { Button } from '../../_shared/forms';
import { tokens } from '@/tokens';

// ── Design tokens (matches BehaviorTab exactly) ─────────────────────────────
const PRIMARY      = tokens.primary[500];
const TINT_BG     = "var(--accent-50, "  + tokens.primary[50]  + ")";
const TINT_TEXT   = "var(--accent, "     + tokens.primary[800] + ")";
const TINT_BORDER = "var(--accent, "     + tokens.primary[500] + ")";

// ── Option catalogues ────────────────────────────────────────────────────────

const ACCENT_PRESETS = [
  "#0D7FFF", // brand blue
  "#7C3AED", // purple
  "#DB2777", // pink
  "#059669", // green
  "#D97706", // orange
  "#0891B2", // cyan
  "#DC2626", // red
  "#1E293B", // near-black
];

const LAUNCHER_ICONS = [
  { value: "chat",    Icon: MessageSquare, label: "Chat"    },
  { value: "bubble",  Icon: MessageCircle, label: "Bubble"  },
  { value: "sparkle", Icon: Sparkles,      label: "Sparkle" },
  { value: "bot",     Icon: Bot,           label: "Bot"     },
];

const POSITIONS = [
  { value: "bottom-left",  label: "Bottom left"  },
  { value: "bottom-right", label: "Bottom right" },
];

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark",  label: "Dark"  },
  { value: "auto",  label: "Auto"  },
];

// ── Inline UI atoms ──────────────────────────────────────────────────────────

/** Segmented pill — used for Position. Soft-tint active state. */
function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="radio"
      aria-checked={!!active}
      style={{
        flex: 1,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        padding: "8px 14px",
        borderRadius: 8,
        border: `1.5px solid ${active ? TINT_BORDER : "var(--hairline-2, #E2E8F0)"}`,
        background: active ? TINT_BG : "transparent",
        color: active ? TINT_TEXT : "var(--ink-700, #475569)",
        fontSize: 13, fontWeight: active ? 700 : 500,
        cursor: "pointer", outline: "none",
        transition: "background 120ms, border-color 120ms, color 120ms",
      }}
    >
      {children}
    </button>
  );
}

/** Icon + label tile — used for Launcher icon. Soft-tint active state. */
function IconTile({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="radio"
      aria-checked={!!active}
      title={label}
      style={{
        flex: 1,
        display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 5,
        padding: "10px 8px",
        borderRadius: 10,
        border: `1.5px solid ${active ? TINT_BORDER : "var(--hairline-2, #E2E8F0)"}`,
        background: active ? TINT_BG : "var(--surface)",
        color: active ? TINT_TEXT : "var(--ink-600, #475569)",
        fontSize: 11, fontWeight: active ? 700 : 500,
        cursor: "pointer", outline: "none",
        transition: "background 120ms, border-color 120ms, color 120ms",
      }}
    >
      <Icon size={16} strokeWidth={2} />
      {label}
    </button>
  );
}

/** Minimal on/off toggle — uses the brand primary colour when on. */
function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: 44, height: 24, borderRadius: 99, flexShrink: 0,
        border: "none", cursor: "pointer", outline: "none", padding: 0,
        background: checked ? PRIMARY : "var(--hairline-2, #CBD5E1)",
        transition: "background 160ms ease",
        position: "relative",
      }}
    >
      <span style={{
        position: "absolute", top: 3,
        left: checked ? 23 : 3,
        width: 18, height: 18,
        borderRadius: "50%", background: "#fff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        transition: "left 160ms ease",
        display: "block",
      }} />
    </button>
  );
}

// A single labelled gradient stop — a swatch that opens the native colour
// picker plus the hex value beside it.
function GradientStop({ label, value, onChange }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--ink-500)", marginBottom: 6 }}>
        {label}
      </div>
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 8,
        padding: "5px 8px 5px 5px", borderRadius: 9,
        border: "1px solid var(--hairline-2, #CBD5E1)",
        background: "var(--surface, #fff)",
      }}>
        <label style={{
          position: "relative", width: 28, height: 28, borderRadius: 7,
          background: value, cursor: "pointer", flexShrink: 0,
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
        }}>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", height: "100%", cursor: "pointer", border: "none", padding: 0, margin: 0 }}
          />
        </label>
        <span style={{
          fontSize: 12.5, fontWeight: 600, color: "var(--ink-700)",
          fontVariantNumeric: "tabular-nums", textTransform: "uppercase", minWidth: 62,
        }}>
          {value}
        </span>
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

const Step3Customize = () => {
  const { chatbotId } = useParams();
  const navigate = useNavigate();
  const { handleError } = useChatbotErrorHandler();

  // App-wide unsaved-changes guard (sidebar nav, top-nav, browser close).
  const { setDirty: setGlobalDirty, saveRef } = useNavigationGuard() || {};

  const [chatbot,     setChatbot]     = useState(null);
  const [websiteData, setWebsiteData] = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [embedToken,  setEmbedToken]  = useState(null);
  const [previewUrl,  setPreviewUrl]  = useState(null);
  const [error,       setError]       = useState(null);
  const [savedAt,     setSavedAt]     = useState(null);

  // Unsaved-changes flag. Edits only update local `config` (so the preview
  // updates live) — nothing persists until the user clicks Save.
  const [dirty,       setDirty]       = useState(false);

  // `expanded` lifted here so TabHeader's Preview button can trigger it.
  const [previewExpanded, setPreviewExpanded] = useState(false);

  // Avatar state
  const [availableAvatars, setAvailableAvatars] = useState([]);
  const [loadingAvatars,   setLoadingAvatars]   = useState(true);
  const [currentAvatarId,  setCurrentAvatarId]  = useState(null);
  const [initialAvatarId,  setInitialAvatarId]  = useState(null);

  const apiBase      = API_BASE_URL;
  const cleanBase    = apiBase.replace(/\/$/, "");
  const widgetJsUrl  = `${cleanBase}/chatbots/widget/v1/widget.js`;

  const [config, setConfig] = useState({
    position:          'bottom-right',
    primary_color:     '#0066FF',
    secondary_color:   '#0066FF',
    header_text_color: '#FFFFFF',
    welcome_message:   'Hi! How can I help you today?',
    placeholder:       'Type your message...',
    bot_name:          'AI Assistant',
    bot_avatar:        '',
    show_branding:     true,
    theme:             'light',
    avatar_id:         null,
    launcher_icon:     'chat',
  });

  const hasInitializedRef = useRef(false);
  const isSavingRef       = useRef(false);

  // ── Data fetching ──────────────────────────────────────────────────────────

  useEffect(() => {
    const loadAvatars = async () => {
      try {
        setLoadingAvatars(true);
        const avatars = await fetchAvailableAvatars();
        setAvailableAvatars(avatars);
        console.log('✅ Loaded avatars:', avatars);
      } catch (err) {
        console.error('❌ Failed to fetch avatars:', err);
        setAvailableAvatars([]);
      } finally {
        setLoadingAvatars(false);
      }
    };
    loadAvatars();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      if (!chatbotId) { setError('No chatbot ID provided'); setLoading(false); return; }
      try {
        setLoading(true);
        setError(null);

        const [chatbotData, websiteResponse, embedData] = await Promise.all([
          getChatbotById(chatbotId),
          getChatbotWebsite(chatbotId),
          getEmbedConfig(chatbotId),
        ]);

        const mergedChatbot = {
          ...chatbotData,
          embed_token:      embedData.chatbot.embed_token,
          is_embed_enabled: embedData.chatbot.is_embed_enabled,
        };

        setChatbot(mergedChatbot);
        setEmbedToken(embedData.chatbot.embed_token);
        setPreviewUrl(embedData.preview_url || null);

        if (chatbotData.avatar?.id) {
          console.log('✅ Current avatar ID:', chatbotData.avatar.id);
          setCurrentAvatarId(chatbotData.avatar.id);
          setInitialAvatarId(chatbotData.avatar.id);
        }

        if (Array.isArray(websiteResponse) && websiteResponse.length > 0) {
          const website = websiteResponse[0];
          setWebsiteData(website);
          if (website.has_embeddings) setChatbot(prev => ({ ...prev, has_embeddings: true }));
        }

        if (!hasInitializedRef.current) {
          const loadedConfig = embedData.configuration || chatbotData.widget_config || {};
          console.log('🔍 Raw loaded config:', loadedConfig);

          // Bot name: prefer chatbot.display_name (single source of truth)
          if (chatbotData.display_name)     loadedConfig.bot_name = chatbotData.display_name;
          else if (!loadedConfig.bot_name && chatbotData.name) loadedConfig.bot_name = chatbotData.name;

          // Welcome message: read from chatbot.initial_greeting
          if (chatbotData.initial_greeting) loadedConfig.welcome_message = chatbotData.initial_greeting;
          if (!loadedConfig.bot_avatar && chatbotData.avatar_url) loadedConfig.bot_avatar = chatbotData.avatar_url;
          if (chatbotData.avatar?.id)       loadedConfig.avatar_id = chatbotData.avatar.id;

          // ── Migrate legacy button_color → secondary_color ──────────────────
          if (loadedConfig.button_color && !loadedConfig.secondary_color) {
            loadedConfig.secondary_color = loadedConfig.button_color;
            delete loadedConfig.button_color;
            console.log('🔄 Migrated button_color to secondary_color:', loadedConfig.secondary_color);
          }
          if (!loadedConfig.secondary_color) {
            loadedConfig.secondary_color = loadedConfig.primary_color || '#0066FF';
          }
          if (!loadedConfig.launcher_icon) loadedConfig.launcher_icon = 'chat';

          setConfig(prev => {
            const newConfig = { ...prev, ...loadedConfig };
            console.log('✅ Final initialized config:', newConfig);
            return newConfig;
          });
          hasInitializedRef.current = true;
        }
      } catch (err) {
        console.error('Failed to fetch chatbot data:', err);
        if (!handleError(err)) setError(err.message || 'Failed to load chatbot data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [chatbotId, handleError]);

  // ── Config change handlers ─────────────────────────────────────────────────
  // Edits mutate only the in-memory `config` (which drives the live preview
  // via postMessage) and flip the dirty flag. Persistence is explicit — the
  // user clicks Save.

  const handleConfigChange = useCallback((key, value) => {
    setConfig(prev => prev[key] === value ? prev : { ...prev, [key]: value });
    setDirty(true);
  }, []);

  /** Preset / solid pick — sets both ends to the same colour (no gradient). */
  const handleColorChange = useCallback((color) => {
    setConfig(prev => ({ ...prev, primary_color: color, secondary_color: color }));
    setDirty(true);
  }, []);

  /** Gradient start (primary) — leaves the end colour untouched. */
  const handlePrimaryColorChange = useCallback((color) => {
    setConfig(prev => ({
      ...prev,
      primary_color: color,
      // If no distinct end colour was ever set, keep it mirrored so a single
      // pick still reads as a solid until the user explicitly sets an end.
      secondary_color: prev.secondary_color || color,
    }));
    setDirty(true);
  }, []);

  /** Gradient end (secondary) — this is what turns the fill into a gradient. */
  const handleSecondaryColorChange = useCallback((color) => {
    setConfig(prev => ({ ...prev, secondary_color: color }));
    setDirty(true);
  }, []);

  // ── Save ───────────────────────────────────────────────────────────────────

  const handleSave = async (overrides = {}) => {
    if (!chatbotId) { console.error('Cannot save: No chatbot ID'); throw new Error('No chatbot ID available'); }

    setSaving(true);
    isSavingRef.current = true;

    try {
      // Save avatar assignment if changed
      if (config.avatar_id && config.avatar_id !== initialAvatarId) {
        console.log('💾 Saving avatar assignment:', config.avatar_id);
        await assignAvatarToChatbot(chatbotId, config.avatar_id);
        setInitialAvatarId(config.avatar_id);
        console.log('✅ Avatar assigned successfully');
      }

      const merged = { ...config, ...overrides };

      // Whitelist persisted widget fields.
      // `welcome_message` is intentionally NOT here — it lives on Chatbot
      // as `initial_greeting` and is patched below alongside `display_name`.
      const configToSave = {
        position:          merged.position,
        primary_color:     merged.primary_color,
        secondary_color:   merged.secondary_color || merged.primary_color || '#0066FF',
        header_text_color: merged.header_text_color,
        placeholder:       merged.placeholder,
        bot_name:          merged.bot_name,
        bot_avatar:        merged.bot_avatar,
        show_branding:     merged.show_branding,
        theme:             merged.theme,
        avatar_id:         merged.avatar_id,
        launcher_icon:     merged.launcher_icon,
      };
      delete configToSave.button_color; // strip any old field that snuck in

      console.log('💾 Saving widget config:', configToSave);

      // Persist bot name + welcome message as Chatbot columns so RAG and
      // the widget header both read from the same source of truth.
      const patch = {};
      const trimmedBotName = (merged.bot_name || '').trim();
      if (trimmedBotName && trimmedBotName !== chatbot?.display_name) patch.display_name = trimmedBotName;
      const trimmedWelcome = (merged.welcome_message || '').trim();
      if (trimmedWelcome && trimmedWelcome !== chatbot?.initial_greeting) patch.initial_greeting = trimmedWelcome.slice(0, 300);
      if (Object.keys(patch).length > 0) {
        try {
          await updateChatbot(chatbotId, patch);
          setChatbot(prev => prev ? { ...prev, ...patch } : prev);
        } catch (e) { console.warn('Failed to update bot fields:', e); }
      }

      const response = await updateWidgetConfig(chatbotId, configToSave);
      console.log('✅ Save response:', response);
      setError(null);
      setSavedAt(new Date().toISOString());
      setDirty(false);   // everything persisted — clear the unsaved flag
      return response;

    } catch (err) {
      console.error('Failed to save config:', err);
      if (!handleError(err)) {
        setError('Failed to save configuration. Please try again.');
        toast.error('Could not save widget settings. Please try again.');
      }
      throw err;
    } finally {
      setSaving(false);
      isSavingRef.current = false;
    }
  };

  // ── Preview config (memoised) ──────────────────────────────────────────────

  const previewConfig = useMemo(() => ({
    ...config,
    token:      embedToken,
    chatbotId,
    widgetUrl:  widgetJsUrl,
    websiteUrl: websiteData?.base_url || chatbot?.base_url,
    previewUrl,
  }), [config, embedToken, chatbotId, widgetJsUrl, websiteData, chatbot, previewUrl]);

  // ── Unsaved-changes guard wiring ────────────────────────────────────────────
  // Mirror local dirty state into the app-wide guard so the sidebar, top-nav,
  // and browser close all prompt before discarding edits.
  useEffect(() => { setGlobalDirty?.(dirty); }, [dirty, setGlobalDirty]);

  // Register our saver so the guard modal's "Save & continue" can persist.
  // Re-assigned each render so it always closes over the latest config.
  if (saveRef) saveRef.current = handleSave;

  // On unmount, clear the global flag and unregister our saver so the next
  // screen doesn't inherit stale dirty state or a dead save callback.
  useEffect(() => () => {
    setGlobalDirty?.(false);
    if (saveRef) saveRef.current = null;
  }, [setGlobalDirty, saveRef]);

  // ── Loading / error gates ──────────────────────────────────────────────────

  if (loading) return <WidgetLoading />;
  if (error && !chatbot) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;

  const hasKnowledge = !!chatbot?.has_embeddings || !!websiteData?.has_embeddings;
  // Preview attaches the bot to the user's site, so it needs a website URL.
  const hasUrl = !!(websiteData?.base_url || chatbot?.base_url);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <TabHeader
        title="Appearance"
        subtitle="Widget colors, position, and copy. The preview updates live — click Save to apply changes to your widget."
        saving={saving}
        savedAt={savedAt}
        saveError={error}
        unsaved={dirty}
        actions={
          <>
            {/* Preview button — opens the bot attached to the user's site.
                Needs a website URL, so it's gated on one being entered. */}
            <button
              type="button"
              disabled={!hasUrl}
              title={
                hasUrl
                  ? "Preview your agent attached to your website"
                  : "Add your website URL first to preview the agent attached to it"
              }
              onClick={() => hasUrl && setPreviewExpanded(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 14px", borderRadius: 8,
                border: `1.5px solid ${hasUrl ? TINT_BORDER : "var(--hairline-2, #E2E8F0)"}`,
                background: hasUrl ? TINT_BG : "var(--surface)",
                color: hasUrl ? TINT_TEXT : "var(--ink-400, #94A3B8)",
                fontSize: 13, fontWeight: 600,
                cursor: hasUrl ? "pointer" : "not-allowed",
                opacity: hasUrl ? 1 : 0.6,
                transition: "background 120ms, border-color 120ms",
              }}
            >
              <Eye size={13} strokeWidth={2} />
              Preview
            </button>

            {/* Save button — primary action. Enabled only when there are
                unsaved edits. Nothing persists until this is clicked. */}
            <button
              type="button"
              disabled={!dirty || saving}
              title={dirty ? "Save changes to your widget" : "No changes to save"}
              onClick={() => { handleSave().catch(() => {}); }}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 16px", borderRadius: 8, border: "none",
                background: (!dirty || saving) ? "var(--hairline-2, #E2E8F0)" : PRIMARY,
                color: (!dirty || saving) ? "var(--ink-400, #94A3B8)" : "#fff",
                fontSize: 13, fontWeight: 700,
                cursor: (!dirty || saving) ? "not-allowed" : "pointer",
                transition: "background 120ms, color 120ms",
              }}
            >
              <Save size={13} strokeWidth={2} />
              {saving ? "Saving…" : "Save changes"}
            </button>
          </>
        }
      />

      <TabBody wide>
        <div style={{
          display: "grid",
          gridTemplateColumns: "420px 1fr",
          gap: 24,
          alignItems: "start",
        }}>

          {/* ── Left: form controls ───────────────────────────────────────── */}
          <div>

            {/* No-knowledge banner — hidden once any embeddings exist. */}
            {!hasKnowledge && (
              <SectionCard style={{
                background: "#FFFBEB",
                border: "1.5px solid #FDE68A",
                marginBottom: 16,
              }}>
                <div style={{
                  display: "flex", alignItems: "center",
                  justifyContent: "space-between", gap: 16, flexWrap: "wrap",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <BookOpen size={18} color="#D97706" style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#92400E" }}>
                        No knowledge source added
                      </p>
                      <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#92400E", lineHeight: 1.5 }}>
                        The bot is answering from base AI only. Add a website or documents to ground it.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="primary" size="sm" rightIcon={ArrowRight}
                    onClick={() => navigate(`/chatbots/${chatbotId}/sources`)}
                  >
                    Add knowledge
                  </Button>
                </div>
              </SectionCard>
            )}

            {/* ── Accent colour ──────────────────────────────────────────── */}
            <SectionCard
              title="Accent colour"
              description="Pick one colour, or set two for a gradient — used for the header, launcher, and sent messages."
            >
              {/* Quick solid presets (set both ends to the same colour). */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {ACCENT_PRESETS.map((color) => {
                  const active = config.primary_color === color && config.secondary_color === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      aria-label={color}
                      aria-pressed={active}
                      onClick={() => handleColorChange(color)}
                      style={{
                        width: 28, height: 28, borderRadius: 8,
                        background: color, border: "none",
                        cursor: "pointer", outline: "none",
                        boxShadow: active
                          ? `0 0 0 2px var(--surface, #fff), 0 0 0 4px ${color}`
                          : "0 1px 2px rgba(0,0,0,0.12)",
                        transform: active ? "scale(1.12)" : "scale(1)",
                        transition: "box-shadow 120ms, transform 120ms",
                      }}
                    />
                  );
                })}
              </div>

              {/* Two-colour gradient editor. Start = primary, End = secondary.
                  Setting a distinct End colour produces the gradient the widget
                  renders on the header, launcher, and sent bubbles. */}
              <div style={{
                marginTop: 14, display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap",
              }}>
                <GradientStop
                  label="Start"
                  value={config.primary_color || "#0066FF"}
                  onChange={handlePrimaryColorChange}
                />
                <GradientStop
                  label="End"
                  value={config.secondary_color || config.primary_color || "#0066FF"}
                  onChange={handleSecondaryColorChange}
                />

                {/* Live gradient swatch */}
                <div style={{ flex: 1, minWidth: 120 }}>
                  <div style={{
                    fontSize: 11.5, fontWeight: 600, color: "var(--ink-500)", marginBottom: 6,
                  }}>
                    Preview
                  </div>
                  <div style={{
                    height: 36, borderRadius: 9,
                    border: "1px solid var(--hairline-2, #CBD5E1)",
                    background: `linear-gradient(135deg, ${config.primary_color || "#0066FF"} 0%, ${config.secondary_color || config.primary_color || "#0066FF"} 100%)`,
                  }} />
                </div>
              </div>

              {config.primary_color !== config.secondary_color && (
                <button
                  type="button"
                  onClick={() => handleColorChange(config.primary_color || "#0066FF")}
                  style={{
                    marginTop: 10, background: "none", border: "none", padding: 0,
                    fontSize: 12, fontWeight: 600, color: "var(--accent, #0066FF)",
                    cursor: "pointer",
                  }}
                >
                  Reset to a solid colour
                </button>
              )}
            </SectionCard>

            {/* ── Bot identity ───────────────────────────────────────────── */}
            <SectionCard
              title="Agent identity"
              description="The name and opening message visitors see. This can be anything — it doesn't have to be unique."
            >
              <label style={{
                display: "block", fontSize: 12.5, fontWeight: 600,
                color: "var(--ink-600)", marginBottom: 6,
              }}>
                Assistant name
              </label>
              <input
                type="text"
                value={config.bot_name || ""}
                onChange={(e) => handleConfigChange("bot_name", e.target.value)}
                placeholder="e.g. Aria"
                style={{
                  width: "100%", boxSizing: "border-box",
                  padding: "9px 12px", borderRadius: 8,
                  border: "1.5px solid var(--hairline-2, #E2E8F0)",
                  background: "var(--surface)",
                  fontSize: 13.5, color: "var(--ink-800)",
                  outline: "none",
                  marginBottom: 14,
                  transition: "border-color 120ms",
                }}
                onFocus={(e) => (e.target.style.borderColor = TINT_BORDER)}
                onBlur={(e)  => (e.target.style.borderColor = "var(--hairline-2, #E2E8F0)")}
              />

              <label style={{
                display: "block", fontSize: 12.5, fontWeight: 600,
                color: "var(--ink-600)", marginBottom: 6,
              }}>
                Welcome message
              </label>
              <textarea
                value={config.welcome_message || ""}
                onChange={(e) => handleConfigChange("welcome_message", e.target.value)}
                rows={3}
                placeholder="Hi! How can I help you today?"
                style={{
                  width: "100%", boxSizing: "border-box",
                  padding: "9px 12px", borderRadius: 8,
                  border: "1.5px solid var(--hairline-2, #E2E8F0)",
                  background: "var(--surface)",
                  fontSize: 13.5, color: "var(--ink-800)",
                  lineHeight: 1.5, resize: "vertical",
                  outline: "none",
                  transition: "border-color 120ms",
                }}
                onFocus={(e) => (e.target.style.borderColor = TINT_BORDER)}
                onBlur={(e)  => (e.target.style.borderColor = "var(--hairline-2, #E2E8F0)")}
              />
            </SectionCard>

            {/* ── Launcher icon ──────────────────────────────────────────── */}
            {/* ── Theme ──────────────────────────────────────────────────── */}
            <SectionCard
              title="Theme"
              description="Auto matches each visitor's system / site dark mode automatically."
            >
              <div role="radiogroup" aria-label="Theme" style={{ display: "flex", gap: 8 }}>
                {THEMES.map(({ value, label }) => (
                  <Pill
                    key={value}
                    active={(config.theme || "light") === value}
                    onClick={() => handleConfigChange("theme", value)}
                  >
                    {label}
                  </Pill>
                ))}
              </div>
            </SectionCard>

            <SectionCard
              title="Launcher icon"
              description="The icon on the floating chat button."
            >
              <div role="radiogroup" aria-label="Launcher icon" style={{ display: "flex", gap: 8 }}>
                {LAUNCHER_ICONS.map(({ value, Icon, label }) => (
                  <IconTile
                    key={value}
                    active={config.launcher_icon === value}
                    onClick={() => handleConfigChange("launcher_icon", value)}
                    icon={Icon}
                    label={label}
                  />
                ))}
              </div>
            </SectionCard>

            {/* ── Position ───────────────────────────────────────────────── */}
            <SectionCard
              title="Position"
              description="Which corner the launcher sits in."
            >
              <div role="radiogroup" aria-label="Position" style={{ display: "flex", gap: 8 }}>
                {POSITIONS.map(({ value, label }) => (
                  <Pill
                    key={value}
                    active={config.position === value}
                    onClick={() => handleConfigChange("position", value)}
                  >
                    {label}
                  </Pill>
                ))}
              </div>
            </SectionCard>

            {/* ── Powered by Kylo ────────────────────────────────────────── */}
            <SectionCard>
              <div style={{
                display: "flex", alignItems: "center",
                justifyContent: "space-between", gap: 12,
              }}>
                <div>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--ink-900)" }}>
                    Powered by Kylo
                  </p>
                  <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--ink-500)", lineHeight: 1.5 }}>
                    Free and Launch plans show Kylo branding. Upgrade to remove it.
                  </p>
                </div>
                <Toggle
                  checked={!!config.show_branding}
                  onChange={(v) => handleConfigChange("show_branding", v)}
                />
              </div>
            </SectionCard>

          </div>{/* end left column */}

          {/* ── Right: live preview (sticky). The rail shows edits live; the
              header Preview button opens the extra "bot on your site" modal,
              both rendered by WidgetPreview. ─────────────────────────────── */}
          <div style={{ position: "sticky", top: 120 }}>
            <WidgetPreview
              config={previewConfig}
              expanded={previewExpanded}
              onExpandedChange={setPreviewExpanded}
            />
          </div>

        </div>
      </TabBody>
    </>
  );
};

export default Step3Customize;
