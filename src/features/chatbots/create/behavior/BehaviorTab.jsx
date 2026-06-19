// src/features/chatbots/create/behavior/BehaviorTab.jsx
//
// "Agent ▸ Behaviour" — system instructions surface for how the agent
// THINKS and RESPONDS. Visuals match the approved design:
//
//   ┌──────────────────────────────────────┬──────────────────────┐
//   │ ✦ System instructions   [Improve AI] │ Model                │
//   │   Tone  [Professional][Friendly][…]  │   ◉ GPT-4o mini      │
//   │   ┌──────────────────────────────┐   │   ○ GPT-4o (Growth+) │
//   │   │ textarea                     │   │                      │
//   │   └──────────────────────────────┘   │ Conversation mode    │
//   │   N characters · Markdown supported  │   [AI only][AI+Live] │
//   │                                      │                      │
//   │ Conversation starters                │ Response style       │
//   │   💬 What are your opening hours?    │   ─────●────  0.7    │
//   │   💬 How do I get in touch?          │                      │
//   │   💬 Tell me about your services     │ Reply length         │
//   │   + Add starter                      │   [Concise][Balanced]│
//   └──────────────────────────────────────┴──────────────────────┘
//
// Two active-state palettes used across this tab:
//   • Tone + Model        → soft primary tint  (PRIMARY_BG + primary border + primary text)
//   • Conv mode + Reply   → inverted toggle    (theme-aware var: near-black in
//                                              light, brand blue in dark — see
//                                              INVERT_BG_VARS for why)
//
// Invisible improvements layered on top of the visual design:
//   • Mutually-exclusive groups expose proper `role="radiogroup"` / `aria-checked`.
//   • Starter rows enforce a per-row character cap and strip blank rows
//     before persistence.
//   • The "GPT-4o (Growth+)" card surfaces a lock affordance only when the
//     model is gated for the current plan, so a misclick never tries to
//     persist a model the backend will reject.
//
// All wiring goes through `useChatbotForm` so every change autosaves to
// PATCH /chatbot/:id/.

import React, { useContext, useCallback, useState, useRef, useEffect } from "react";
import { Bot, Users, Sparkles, MessageSquare, Lock, Loader2, ChevronDown, Check, Search } from "lucide-react";

import { TabHeader, TabBody, SectionCard } from "../../_shared";
import {
  useChatbotForm,
  Textarea,
} from "../../_shared/forms";
import { ChatbotContext } from "@/features/layout/CreateChatbotLayout";
import { improveInstructions, fetchModelCatalog } from "@/services/chatbotService";
import { toast } from "@/lib/toast";
import { tokens } from "@/tokens";

const PRIMARY    = tokens.primary[500];
const PRIMARY_BG = tokens.primary[50];

// Theme-aware "soft tint" used for active Tone pills + selected Model
// card. We route through the existing `--accent-50` token instead of
// hard-coding `tokens.primary[50]` because that pale blue reads as
// near-white against the dark card surface — the design uses a deeper
// blue tint in dark mode. `--accent-50` flips to color-accent-950 in
// dark, which gives the exact saturated-blue plate from the design.
//
// Active text + border use `--accent` so the chip stays readable in both
// themes (primary[500] in light, the brighter primary[400] in dark).
const TINT_BG     = "var(--accent-50, " + tokens.primary[50] + ")";
const TINT_TEXT   = "var(--accent, " + tokens.primary[800] + ")";
const TINT_BORDER = "var(--accent, " + tokens.primary[500] + ")";

// ── Option catalogues ────────────────────────────────────────────────────
const TONES = [
  { value: "professional", label: "Professional" },
  { value: "friendly",     label: "Friendly"     },
  { value: "creative",     label: "Creative"     },
  { value: "custom",       label: "Custom"       },
];

const BOT_MODES = [
  { value: "ai_only",           label: "AI only", icon: Bot },
  { value: "ai_with_live_chat", label: "AI + live", icon: Users },
];

// `requiresPaidPlan: true` flips the card into a locked visual; selection
// is suppressed and the sub-line surfaces an upgrade hint.
//
// `badge` hints the minimum plan tier (backend gates_service enforces it):
//   • no badge  → "trial" tier — every plan incl. free trial (GPT-5 Nano only)
//   • "Launch+" → "mini" tier  — Launch plan and up (3 cheapest)
//   • "Growth+" → "mixed" tier — Growth plan and up (7 cheapest)
//   • "Scale"   → "all" tier   — Scale only (flagships)
//
// This is only a FALLBACK: at runtime the picker is populated from the model
// catalog endpoint (GET /chatbot/models/catalog/, served from the AIModel
// registry) so admins can add/retire models without a frontend deploy. We keep
// this static copy so the picker still renders if that request fails.
const DEFAULT_MODELS = [
  { value: "gpt-5.5",      label: "GPT-5.5",       sub: "Flagship · most capable",   badge: "Scale"   },
  { value: "gpt-5.4",      label: "GPT-5.4",       sub: "Top reasoning & coding",    badge: "Scale"   },
  { value: "gpt-5.4-mini", label: "GPT-5.4 Mini",  sub: "Fast mini reasoning",       badge: "Growth+" },
  { value: "gpt-5.4-nano", label: "GPT-5.4 Nano",  sub: "Cheapest 5.4-class",        badge: "Launch+" },
  { value: "gpt-5.2",      label: "GPT-5.2",       sub: "Previous frontier",         badge: "Scale"   },
  { value: "gpt-5.1",      label: "GPT-5.1",       sub: "Prior generation",          badge: "Growth+" },
  { value: "gpt-5",        label: "GPT-5",         sub: "Prior generation",          badge: "Scale"   },
  { value: "gpt-5-mini",   label: "GPT-5 Mini",    sub: "Economical reasoning",      badge: "Growth+" },
  { value: "gpt-5-nano",   label: "GPT-5 Nano",    sub: "Ultra-low cost"                              },
  { value: "o4-mini",      label: "o4 Mini",       sub: "Compact reasoning",         badge: "Growth+" },
  { value: "gpt-4o",       label: "GPT-4o",        sub: "Versatile multimodal",      badge: "Scale"   },
  { value: "gpt-4o-mini",  label: "GPT-4o mini",   sub: "Fast & economical",         badge: "Launch+" },
];

const REPLY_LENGTHS = [
  { value: "concise",  label: "Concise"  },
  { value: "balanced", label: "Balanced" },
  { value: "detailed", label: "Detailed" },
];

const DEFAULT_STARTERS = [
  "What are your opening hours?",
  "How do I get in touch?",
  "Tell me about your services",
];

const MAX_STARTERS    = 6;
const MAX_STARTER_LEN = 80;

const DEFAULTS = {
  bot_mode:              "ai_only",
  personality:           "professional",
  system_instructions:   "",
  temperature:           0.7,
  model:                 "gpt-5-nano",
  reply_length:          "balanced",
  suggested_prompts: DEFAULT_STARTERS,
};

const hydrate = (bot) => ({
  bot_mode:            bot?.bot_mode    ?? DEFAULTS.bot_mode,
  personality:         bot?.personality ?? DEFAULTS.personality,
  system_instructions: bot?.system_instructions ?? "",
  temperature:         typeof bot?.temperature === "number" ? bot.temperature : DEFAULTS.temperature,
  model:               bot?.model        ?? DEFAULTS.model,
  reply_length:        bot?.reply_length ?? DEFAULTS.reply_length,
  suggested_prompts: Array.isArray(bot?.suggested_prompts) && bot.suggested_prompts.length
    ? bot.suggested_prompts
    : DEFAULT_STARTERS,
});

function styleLabel(t) {
  if (t <= 0.3) return "Focused";
  if (t >= 0.8) return "Creative";
  return "Balanced";
}

// ── Inline UI atoms ──────────────────────────────────────────────────────

/** Pill-style chip used for the Tone row — soft primary tint when active. */
function Pill({ active, onClick, icon: Icon, children, flex }) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="radio"
      aria-checked={!!active}
      style={{
        flex: flex ? 1 : "0 0 auto",
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
        padding: "7px 14px",
        borderRadius: 8,
        border: `1.5px solid ${active ? TINT_BORDER : "var(--hairline-2, #E2E8F0)"}`,
        background: active ? TINT_BG : "var(--surface)",
        // TINT_TEXT routes through `--accent`, so the label uses the
        // brand blue in light mode and the brighter dark-mode accent in
        // dark mode — both readable against the theme-flipped TINT_BG.
        color: active ? TINT_TEXT : "var(--ink-700, #475569)",
        fontSize: 13, fontWeight: active ? 700 : 500,
        cursor: "pointer",
        outline: "none",
        transition: "background 120ms ease, border-color 120ms ease, color 120ms ease",
      }}
    >
      {Icon && <Icon size={13} strokeWidth={2.25} color={active ? TINT_TEXT : "currentColor"} />}
      {children}
    </button>
  );
}

/** Segmented control used by Conversation mode + Reply length. Active
 *  segment uses the same soft primary tint as the Tone pill + Model card
 *  so every "selected" state across this tab speaks the same visual
 *  language. Inactive segments are transparent so only the active one
 *  pops. */
function Segment({ options, value, onChange, ariaLabel }) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} style={{ display: "flex", gap: 6 }}>
      {options.map((o) => {
        const active = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            style={{
              flex: 1,
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
              padding: "8px 12px",
              borderRadius: 8,
              border: `1.5px solid ${active ? TINT_BORDER : "var(--hairline-2, #E2E8F0)"}`,
              background: active ? TINT_BG : "transparent",
              color: active ? TINT_TEXT : "var(--ink-700)",
              fontSize: 13, fontWeight: active ? 700 : 500,
              cursor: "pointer",
              outline: "none",
              transition: "background 120ms ease, color 120ms ease, border-color 120ms ease",
            }}
          >
            {Icon && (
              <Icon size={13} strokeWidth={2.25} color={active ? TINT_TEXT : "currentColor"} />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Plan-tier badge chip (e.g. "Growth+", "Scale"). */
function TierBadge({ badge, locked }) {
  if (!badge) return null;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 3,
      fontSize: 10, fontWeight: 700, letterSpacing: "0.04em",
      padding: "2px 6px", borderRadius: 99, flexShrink: 0,
      background: tokens.primary[100] || "#E0F2FE",
      color: tokens.primary[700],
    }}>
      {locked && <Lock size={9} strokeWidth={2.5} />}
      {badge}
    </span>
  );
}

/** Searchable dropdown for the Model picker. Replaces the stacked radio
 *  cards now that the catalogue is a dozen models: the trigger shows the
 *  selected model, and the popover offers a filterable list with each
 *  model's descriptor and plan-tier badge. Gated (locked) models render
 *  with a lock and can't be chosen. Closes on outside-click or Escape. */
function ModelSelect({ value, options, onChange }) {
  const [open, setOpen]       = useState(false);
  const [query, setQuery]     = useState("");
  const [hovered, setHovered] = useState(null);   // { option, top } for the hover card
  const rootRef   = useRef(null);
  const searchRef = useRef(null);

  const selected = options.find((o) => o.value === value) || null;

  // Anchor the hover card to the row's vertical position, measured against the
  // component root so it stays correct as the list scrolls.
  const showCard = (e, o) => {
    const root = rootRef.current?.getBoundingClientRect();
    const row  = e.currentTarget.getBoundingClientRect();
    setHovered({ option: o, top: root ? Math.round(row.top - root.top) : 0 });
  };

  useEffect(() => {
    if (!open) { setHovered(null); return; }
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => searchRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? options.filter((o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.sub || "").toLowerCase().includes(q))
    : options;

  // Pin the current selection to the top so it's always the first row the
  // user sees (the default, gpt-4o-mini, otherwise sits at the bottom of the
  // catalogue). Only when the selection is part of the visible matches.
  const ordered = selected && filtered.some((o) => o.value === value)
    ? [selected, ...filtered.filter((o) => o.value !== value)]
    : filtered;

  const choose = (o) => {
    if (o.requiresPaidPlan) return;          // locked — not selectable
    onChange(o.value);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={rootRef} style={{ position: "relative" }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{
          width: "100%",
          display: "flex", alignItems: "center", gap: 8,
          textAlign: "left",
          padding: "11px 12px",
          borderRadius: 10,
          border: `1.5px solid ${open ? TINT_BORDER : "var(--hairline-2, #E2E8F0)"}`,
          background: "var(--surface)",
          cursor: "pointer", outline: "none",
          transition: "border-color 120ms ease",
        }}
      >
        <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {selected
              ? (selected.quality_tier_label || selected.label)
              : "Select an AI tier"}
          </span>
          {selected && selected.quality_tier_label && (
            <span style={{
              fontSize: 11.5, color: "var(--ink-500)", fontWeight: 500,
              whiteSpace: "nowrap",
            }}>
              · {selected.label}
            </span>
          )}
          {selected && <TierBadge badge={selected.badge} />}
        </span>
        <ChevronDown
          size={16} strokeWidth={2.25}
          style={{
            flexShrink: 0, color: "var(--ink-500)",
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 120ms ease",
          }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0,
            zIndex: 50,
            background: "var(--surface)",
            border: "1px solid var(--hairline)",
            borderRadius: 12,
            boxShadow: "0 12px 32px rgba(15,23,42,0.16)",
            overflow: "hidden",
          }}
        >
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "10px 12px",
            borderBottom: "1px solid var(--hairline)",
          }}>
            <Search size={14} strokeWidth={2.25} style={{ flexShrink: 0, color: "var(--ink-500)" }} />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search models…"
              style={{
                flex: 1, minWidth: 0, border: "none", outline: "none",
                background: "transparent", fontSize: 13, color: "var(--ink-900)",
              }}
            />
          </div>

          <div
            style={{ maxHeight: 264, overflowY: "auto", padding: 6 }}
            onMouseLeave={() => setHovered(null)}
          >
            {ordered.length === 0 && (
              <div style={{ padding: "12px 10px", fontSize: 12.5, color: "var(--ink-500)" }}>
                No models match “{query}”.
              </div>
            )}
            {ordered.map((o) => {
              const isSel   = o.value === value;
              const locked  = !!o.requiresPaidPlan;
              const isHover = hovered?.option?.value === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={isSel}
                  aria-disabled={locked || undefined}
                  onClick={() => choose(o)}
                  onMouseEnter={(e) => showCard(e, o)}
                  style={{
                    width: "100%",
                    display: "flex", alignItems: "flex-start", gap: 10,
                    textAlign: "left",
                    padding: "9px 10px",
                    borderRadius: 8,
                    border: "none",
                    background: isSel
                      ? TINT_BG
                      : (isHover ? "var(--row-hover, rgba(148,163,184,0.16))" : "transparent"),
                    cursor: locked ? "not-allowed" : "pointer",
                    opacity: locked ? 0.6 : 1,
                    transition: "background 90ms ease",
                  }}
                >
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      {/* Quality tier (customer-visible label) is the headline; */}
                      {/* the specific model id is shown as the secondary label.  */}
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>
                        {o.quality_tier_label || o.label}
                      </span>
                      {o.quality_tier_label && (
                        <span style={{ fontSize: 11.5, color: "var(--ink-500)", fontWeight: 500 }}>
                          · {o.label}
                        </span>
                      )}
                      <TierBadge badge={o.badge} locked={locked} />
                    </span>
                    {o.sub && (
                      <span style={{ display: "block", marginTop: 2, fontSize: 12, color: "var(--ink-500)" }}>
                        {o.sub}
                      </span>
                    )}
                  </span>
                  {isSel && (
                    <Check size={16} strokeWidth={2.5} style={{ flexShrink: 0, marginTop: 2, color: PRIMARY }} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {open && hovered && (
        <ModelHoverCard option={hovered.option} top={hovered.top} />
      )}
    </div>
  );
}

/** Chatbase-style hover card shown beside the open model list. Surfaces the
 *  provider, full descriptor and — crucially — whether the model is available
 *  on the user's current plan, so the lock state is explained, not just greyed.
 *  Purely informational: pointer-events are disabled so it never eats hovers. */
function ModelHoverCard({ option, top }) {
  const locked = !!option.requiresPaidPlan;
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        right: "calc(100% + 10px)",
        top,
        width: 250,
        zIndex: 60,
        pointerEvents: "none",
        background: "var(--surface)",
        border: "1px solid var(--hairline)",
        borderRadius: 12,
        boxShadow: "0 12px 32px rgba(15,23,42,0.18)",
        padding: 12,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5 }}>
        <span style={{ color: "var(--ink-500)", fontWeight: 600 }}>
          {option.provider || "OpenAI"}
        </span>
        <span style={{ color: "var(--ink-400, #94A3B8)" }}>/</span>
        <span style={{ color: "var(--ink-900)", fontWeight: 700 }}>
          {option.quality_tier_label || option.label}
        </span>
      </div>

      {option.quality_tier_label && (
        <p style={{
          margin: "4px 0 0", fontSize: 11, color: "var(--ink-500)",
        }}>
          Powered by {option.label}
        </p>
      )}

      {option.sub && (
        <p style={{
          margin: "7px 0 0", fontSize: 12.5, lineHeight: 1.5, color: "var(--ink-700)",
        }}>
          {option.sub}
        </p>
      )}

      <div style={{ marginTop: 7, fontSize: 11, fontWeight: 600, color: "var(--ink-500)" }}>
        {option.is_reasoning ? "Reasoning model" : "Standard model"}
      </div>

      <div style={{
        marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--hairline)",
        display: "flex", alignItems: "center", gap: 6,
        fontSize: 11.5, fontWeight: 700,
      }}>
        {locked ? (
          <>
            <Lock size={11} strokeWidth={2.5} style={{ flexShrink: 0, color: "#B45309" }} />
            <span style={{ color: "#B45309" }}>
              Available on {option.available_from || "a higher plan"}
            </span>
          </>
        ) : (
          <>
            <Check size={12} strokeWidth={2.75} style={{ flexShrink: 0, color: PRIMARY }} />
            <span style={{ color: "var(--ink-600, #475569)" }}>Included in your plan</span>
          </>
        )}
      </div>
    </div>
  );
}

/** A single section inside the right-rail "settings" card. Renders title,
 *  optional description and the controls, separated from the next sub-section
 *  by a hairline. Avoids the multi-card stack the right rail used before. */
function SubSection({ title, description, action, children, first }) {
  return (
    <div style={{
      padding: "18px 20px",
      borderTop: first ? "none" : "1px solid var(--hairline)",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {title && (
            <h3 style={{
              margin: 0, fontSize: 14, fontWeight: 700,
              color: "var(--ink-900)", letterSpacing: "-0.01em",
            }}>
              {title}
            </h3>
          )}
          {description && (
            <p style={{
              margin: title ? "4px 0 0" : 0,
              fontSize: 12.5, color: "var(--ink-500)", lineHeight: 1.5,
            }}>
              {description}
            </p>
          )}
        </div>
        {action && <div style={{ flexShrink: 0 }}>{action}</div>}
      </div>
      <div style={{ marginTop: 12 }}>{children}</div>
    </div>
  );
}

function BehaviorSkeleton() {
  const block = (h, w = "100%") => (
    <div style={{
      height: h, width: w, borderRadius: 8,
      background: "linear-gradient(90deg,#F1F5F9 0%,#E2E8F0 50%,#F1F5F9 100%)",
      backgroundSize: "200% 100%",
      animation: "bhv-shimmer 1.4s ease-in-out infinite",
    }} />
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <style>{`@keyframes bhv-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      {block(28, 240)}
      {block(180)}{block(140)}{block(120)}
    </div>
  );
}

// ── Main tab ─────────────────────────────────────────────────────────────
export default function BehaviorTab() {
  const ctx = useContext(ChatbotContext) || {};
  const { chatbotId } = ctx;

  const {
    form, loading, saving, savedAt, error, fieldErrors,
    set, flushNow,
  } = useChatbotForm(chatbotId, {
    defaults: DEFAULTS,
    hydrate,
  });

  // Model picker options come from the catalog endpoint (AIModel registry) so
  // admins can change the lineup without a deploy; fall back to the static
  // list if the request fails or returns nothing.
  const [models, setModels] = useState(DEFAULT_MODELS);
  useEffect(() => {
    let alive = true;
    fetchModelCatalog()
      .then((data) => {
        const list = data?.models;
        if (alive && Array.isArray(list) && list.length) setModels(list);
      })
      .catch(() => { /* keep DEFAULT_MODELS */ });
    return () => { alive = false; };
  }, []);

  // Temperature slider fires many `change` events during a drag. Flush on
  // pointerup so "Saved" pops the moment the user lets go.
  const handleTempCommit = useCallback(() => { flushNow(); }, [flushNow]);

  // "Improve with AI" — send the current draft to the LLM rewrite endpoint and
  // replace the textarea with the improved version (then autosave).
  const [improving, setImproving] = useState(false);
  const handleImprove = useCallback(async () => {
    if (!chatbotId || improving) return;
    setImproving(true);
    try {
      const improved = await improveInstructions(chatbotId, form.system_instructions || "");
      if (improved) {
        set("system_instructions", improved);
        flushNow();
        toast.success("Instructions improved.");
      } else {
        toast.error("Couldn't generate a suggestion. Please try again.");
      }
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't generate a suggestion. Please try again.");
    } finally {
      setImproving(false);
    }
  }, [chatbotId, improving, form.system_instructions, set, flushNow]);

  // Conversation starters: edit individual rows, then commit on blur. The
  // per-row character cap prevents long strings from silently truncating
  // in the chat-bubble UI downstream.
  const starters = form.suggested_prompts || [];

  const updateStarter = useCallback((i, value) => {
    const next = [...starters];
    next[i] = value.slice(0, MAX_STARTER_LEN);
    set("suggested_prompts", next);
  }, [starters, set]);

  const removeStarter = useCallback((i) => {
    const next = starters.filter((_, idx) => idx !== i);
    set("suggested_prompts", next);
    flushNow();
  }, [starters, set, flushNow]);

  const addStarter = useCallback(() => {
    if (starters.length >= MAX_STARTERS) return;
    set("suggested_prompts", [...starters, ""]);
  }, [starters, set]);

  // Strip blank rows on blur from any starter input so empty chips never
  // ship to production.
  const commitStartersClean = useCallback(() => {
    const cleaned = starters.map(s => s.trim()).filter(Boolean);
    if (cleaned.length !== starters.length || cleaned.some((s, i) => s !== starters[i])) {
      set("suggested_prompts", cleaned);
    }
    flushNow();
  }, [starters, set, flushNow]);

  if (loading) {
    return (
      <>
        <TabHeader title="Behaviour" subtitle="Loading…" />
        <TabBody><BehaviorSkeleton /></TabBody>
      </>
    );
  }

  const charCount = (form.system_instructions || "").length;

  return (
    <>
      <TabHeader
        title="Behaviour"
        subtitle="Define how your agent thinks and replies. The instructions are its brain — the panel on the right fine-tunes delivery."
        saving={saving}
        savedAt={savedAt}
        saveError={error}
      />

      <TabBody
        aside={
          // Single themed card containing every delivery-tuning sub-section,
          // separated by hairlines — matches the right-rail "settings panel"
          // from the design rather than stacking four discrete cards.
          <div style={{
            background: "var(--surface)",
            border: "1px solid var(--hairline)",
            borderRadius: 12,
            overflow: "hidden",
          }}>
            {/* Model picker */}
            <SubSection
              first
              title="Model"
              description="The engine powering replies."
            >
              <ModelSelect
                value={form.model}
                options={models}
                onChange={(v) => { set("model", v); flushNow(); }}
              />
            </SubSection>

            {/* Conversation mode — segmented (solid dark active) to match
                the design's inverted-toggle treatment, sibling to Reply
                length below. */}
            <SubSection
              title="Conversation mode"
              description="Whether a human can take over from the inbox."
            >
              <Segment
                ariaLabel="Conversation mode"
                options={BOT_MODES}
                value={form.bot_mode}
                onChange={(v) => { set("bot_mode", v); flushNow(); }}
              />
            </SubSection>

            {/* Response style */}
            <SubSection title="Response style">
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                marginBottom: 8,
              }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-700)" }}>
                  {styleLabel(form.temperature)}
                </span>
                <span style={{
                  fontSize: 12, fontWeight: 700, color: "var(--ink-900)",
                  fontVariantNumeric: "tabular-nums",
                  padding: "3px 10px", borderRadius: 99,
                  background: "var(--surface-sunk)",
                  border: "1px solid var(--hairline)",
                }}>
                  {Number(form.temperature).toFixed(1)}
                </span>
              </div>
              <input
                type="range" min={0} max={1} step={0.1}
                value={form.temperature}
                onChange={(e) => set("temperature", parseFloat(e.target.value))}
                onMouseUp={handleTempCommit}
                onTouchEnd={handleTempCommit}
                onKeyUp={handleTempCommit}
                style={{ width: "100%", accentColor: PRIMARY }}
                aria-label="Response style"
                aria-valuetext={styleLabel(form.temperature)}
              />
              <div style={{
                display: "flex", justifyContent: "space-between",
                marginTop: 4, fontSize: 11, color: "var(--ink-400, #94A3B8)",
              }}>
                <span>Focused</span>
                <span>Creative</span>
              </div>
            </SubSection>

            {/* Reply length */}
            <SubSection
              title="Reply length"
              description="How long answers tend to run."
            >
              <Segment
                ariaLabel="Reply length"
                options={REPLY_LENGTHS}
                value={form.reply_length}
                onChange={(v) => { set("reply_length", v); flushNow(); }}
              />
            </SubSection>
          </div>
        }
      >
        {/* System instructions */}
        <SectionCard
          title={
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Sparkles size={14} color={PRIMARY} strokeWidth={2.5} />
              System instructions
            </span>
          }
          actions={
            <button
              type="button"
              onClick={handleImprove}
              disabled={improving}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "6px 12px", borderRadius: 8,
                border: "1px solid var(--hairline-2, #E2E8F0)",
                background: "var(--surface)",
                color: tokens.primary[700],
                fontSize: 12.5, fontWeight: 600,
                cursor: improving ? "default" : "pointer",
                opacity: improving ? 0.6 : 1,
              }}
            >
              {improving
                ? <><Loader2 size={13} className="animate-spin" /> Improving…</>
                : <><Sparkles size={13} /> Improve with AI</>}
            </button>
          }
        >
          {/* Tone row */}
          <div
            role="radiogroup"
            aria-label="Tone"
            style={{
              display: "flex", alignItems: "center", gap: 8,
              marginBottom: 12, flexWrap: "wrap",
            }}
          >
            <span style={{
              fontSize: 12.5, fontWeight: 600, color: "var(--ink-600, #475569)",
              marginRight: 4,
            }}>
              Tone
            </span>
            {TONES.map((t) => (
              <Pill
                key={t.value}
                active={form.personality === t.value}
                onClick={() => { set("personality", t.value); flushNow(); }}
              >
                {t.label}
              </Pill>
            ))}
          </div>

          <Textarea
            value={form.system_instructions}
            onChange={(e) => set("system_instructions", e.target.value)}
            onBlur={() => flushNow()}
            rows={9}
            placeholder="You are a helpful, knowledgeable assistant. Answer clearly and concisely. If you don't know something, say so honestly and offer to connect the visitor to a human."
            invalid={!!fieldErrors.system_instructions}
            style={{ minHeight: 180, borderRadius: 10 }}
          />

          {/* Footer meta row */}
          <div style={{
            display: "flex", justifyContent: "space-between",
            marginTop: 10, fontSize: 12, color: "var(--ink-400, #94A3B8)",
          }}>
            <span>{charCount} characters</span>
            <span>Markdown supported</span>
          </div>
        </SectionCard>

        {/* Conversation starters */}
        <SectionCard
          title="Conversation starters"
          description="Suggested questions shown as tappable chips when the chat opens."
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {starters.map((s, i) => (
              <div
                key={i}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "10px 10px 10px 12px",
                  borderRadius: 10,
                  border: "1px solid var(--hairline-2, #E2E8F0)",
                  background: "var(--surface)",
                }}
              >
                <MessageSquare
                  size={15}
                  strokeWidth={2}
                  style={{ flexShrink: 0, color: "var(--ink-400, #94A3B8)" }}
                />
                <input
                  type="text"
                  value={s}
                  maxLength={MAX_STARTER_LEN}
                  placeholder="Question your visitors might ask…"
                  onChange={(e) => updateStarter(i, e.target.value)}
                  onBlur={commitStartersClean}
                  aria-label={`Conversation starter ${i + 1}`}
                  style={{
                    flex: 1,
                    border: "none", outline: "none",
                    fontSize: 13.5, color: "var(--ink-800)",
                    background: "transparent",
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeStarter(i)}
                  aria-label="Remove starter"
                  style={{
                    border: "none", background: "transparent",
                    color: "var(--ink-400, #94A3B8)", cursor: "pointer",
                    fontSize: 16, lineHeight: 1, padding: "2px 6px",
                  }}
                >
                  ×
                </button>
              </div>
            ))}

            {starters.length === 0 && (
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-500)" }}>
                No starters yet. Add one to give visitors a place to begin.
              </p>
            )}

            {/* "+ Add starter" lives at the bottom of the list, not in the
                card header — keeps the affordance next to the rows it
                creates. Disabled (not hidden) at the soft cap so users
                understand they've reached a limit. */}
            <button
              type="button"
              onClick={addStarter}
              disabled={starters.length >= MAX_STARTERS}
              style={{
                alignSelf: "flex-start",
                marginTop: 2,
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "8px 6px",
                border: "none",
                background: "transparent",
                color: starters.length >= MAX_STARTERS
                  ? "var(--ink-400, #94A3B8)"
                  : tokens.primary[600],
                fontSize: 13, fontWeight: 600,
                cursor: starters.length >= MAX_STARTERS ? "not-allowed" : "pointer",
              }}
            >
              + Add starter
            </button>
          </div>
        </SectionCard>
      </TabBody>
    </>
  );
}
