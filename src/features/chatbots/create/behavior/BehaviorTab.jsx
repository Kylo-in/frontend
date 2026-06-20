// src/features/chatbots/create/behavior/BehaviorTab.jsx
//
// "Agent ▸ Behaviour" — system instructions surface for how the agent
// THINKS and RESPONDS. Visuals match the approved design:
//
//   ┌──────────────────────────────────────┬──────────────────────┐
//   │ ✦ System instructions   [Improve AI] │ AI quality           │
//   │   Tone  [Professional][Friendly][…]  │   Minimum [Automatic]│
//   │   ┌──────────────────────────────┐   │   Maximum [Standard] │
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
//   • Tone + AI quality  → soft primary tint  (PRIMARY_BG + primary border + primary text)
//   • Conv mode + Reply   → inverted toggle    (theme-aware var: near-black in
//                                              light, brand blue in dark — see
//                                              INVERT_BG_VARS for why)
//
// Quality tiers, not model names (architecture §1, §6): customers buy outcomes,
// so the right rail exposes AI quality LEVELS (Automatic / Standard / Advanced
// / Premium / Flagship) as a per-bot floor + ceiling, NOT raw model ids. The
// retrieval-first router picks the cheapest in-plan model inside that window;
// tiers above the plan render locked (an upgrade affordance). This replaces the
// old raw-model dropdown, which leaked model names and listed tiers the plan
// couldn't run.
//
// Invisible improvements layered on top of the visual design:
//   • Mutually-exclusive groups expose proper `role="radiogroup"` / `aria-checked`.
//   • Starter rows enforce a per-row character cap and strip blank rows
//     before persistence.
//   • Tiers above the current plan render locked, so a misclick never tries to
//     persist a tier the backend will clamp away; floor ≤ ceiling is kept in
//     sync as the user moves either bound.
//
// All wiring goes through `useChatbotForm` so every change autosaves to
// PATCH /chatbot/:id/.

import React, { useContext, useCallback, useState, useRef, useEffect } from "react";
import { Bot, Users, Sparkles, MessageSquare, Lock, Loader2, ChevronDown, Check } from "lucide-react";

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

// ── AI quality tiers (architecture §1–6) ─────────────────────────────────
// Customers buy quality LEVELS, not model names. The Behaviour tab exposes a
// floor + ceiling over these tiers; the retrieval-first router then picks the
// cheapest in-plan model inside that window. "auto" = unbounded on that side.
//
// The plan's allowed tiers come from the catalog endpoint
// (GET /chatbot/models/catalog/ → `user_quality_tiers`): tiers above the plan
// render locked (an upgrade affordance), tiers below the plan's floor are
// hidden, and only allowed tiers are selectable. The hard cap is re-enforced
// server-side (clamp on save + plan ceiling at routing time).
const TIER_RANK = { nano: 0, standard: 1, advanced: 2, premium: 3, flagship: 4 };

const QUALITY_TIERS = [
  { value: "auto",     label: "Automatic",   sub: "Router picks the cheapest level that can answer well." },
  { value: "nano",     label: "Nano AI",     sub: "Ultra-low-cost testing." },
  { value: "standard", label: "Standard AI", sub: "FAQs, website content & knowledge-base answers." },
  { value: "advanced", label: "Advanced AI", sub: "Product comparisons, lead qualification, multi-step reasoning." },
  { value: "premium",  label: "Premium AI",  sub: "Difficult, edge-case, high-value support conversations." },
  { value: "flagship", label: "Flagship AI", sub: "Best possible response quality. Enterprise." },
];

// Human-readable plan a locked tier first unlocks on — drives the upgrade hint.
const TIER_AVAILABLE_FROM = {
  standard: "the Launch plan",
  advanced: "the Growth plan",
  premium:  "the Scale plan",
  flagship: "the Enterprise plan",
};

// Fallback allowed-tiers if the catalog request fails — conservative (Launch).
const FALLBACK_USER_TIERS = ["standard"];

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
  minimum_quality_tier:  "auto",
  maximum_quality_tier:  "auto",
  reply_length:          "balanced",
  suggested_prompts: DEFAULT_STARTERS,
};

const hydrate = (bot) => ({
  bot_mode:            bot?.bot_mode    ?? DEFAULTS.bot_mode,
  personality:         bot?.personality ?? DEFAULTS.personality,
  system_instructions: bot?.system_instructions ?? "",
  temperature:         typeof bot?.temperature === "number" ? bot.temperature : DEFAULTS.temperature,
  minimum_quality_tier: bot?.minimum_quality_tier ?? DEFAULTS.minimum_quality_tier,
  maximum_quality_tier: bot?.maximum_quality_tier ?? DEFAULTS.maximum_quality_tier,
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

/** Compute the tier rows to show for a given plan. Tiers below the plan's
 *  lowest allowed tier are hidden; "auto" is always offered; tiers above the
 *  plan render locked (upgrade affordance). `forBound` is "min" or "max" so the
 *  Automatic option can carry the right helper copy. */
function tierRowsFor(userTiers, forBound) {
  const allowed = (userTiers && userTiers.length ? userTiers : FALLBACK_USER_TIERS)
    .filter((t) => t in TIER_RANK);
  const minAllowedRank = allowed.length ? Math.min(...allowed.map((t) => TIER_RANK[t])) : 0;
  return QUALITY_TIERS
    .filter((t) => t.value === "auto" || TIER_RANK[t.value] >= minAllowedRank)
    .map((t) => {
      if (t.value === "auto") {
        return {
          ...t,
          sub: forBound === "min"
            ? "No floor — let the router go as low as it needs."
            : "No ceiling — up to your plan's maximum.",
          locked: false,
        };
      }
      return { ...t, locked: !allowed.includes(t.value) };
    });
}

/** Dropdown that selects one AI quality tier. Trigger shows the current label;
 *  the popover lists Automatic + the plan's tier ladder. Locked tiers (above
 *  the plan) render greyed with an "Upgrade" hint and can't be chosen. Closes
 *  on outside-click or Escape — mirrors the rest of this tab's controls. */
function TierSelect({ value, rows, onChange, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selected = rows.find((r) => r.value === value)
    || QUALITY_TIERS.find((t) => t.value === value)
    || rows[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (r) => {
    if (r.locked) return;
    onChange(r.value);
    setOpen(false);
  };

  return (
    <div ref={rootRef} style={{ position: "relative" }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        style={{
          width: "100%",
          display: "flex", alignItems: "center", gap: 8,
          textAlign: "left",
          padding: "10px 12px",
          borderRadius: 10,
          border: `1.5px solid ${open ? TINT_BORDER : "var(--hairline-2, #E2E8F0)"}`,
          background: "var(--surface)",
          cursor: "pointer", outline: "none",
          transition: "border-color 120ms ease",
        }}
      >
        <span style={{
          flex: 1, minWidth: 0,
          fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {selected ? selected.label : "Automatic"}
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
            padding: 6,
            maxHeight: 320, overflowY: "auto",
          }}
        >
          {rows.map((r) => {
            const isSel  = r.value === value;
            const locked = r.locked;
            return (
              <button
                key={r.value}
                type="button"
                role="option"
                aria-selected={isSel}
                aria-disabled={locked || undefined}
                onClick={() => choose(r)}
                style={{
                  width: "100%",
                  display: "flex", alignItems: "flex-start", gap: 10,
                  textAlign: "left",
                  padding: "9px 10px",
                  borderRadius: 8,
                  border: "none",
                  background: isSel ? TINT_BG : "transparent",
                  cursor: locked ? "not-allowed" : "pointer",
                  opacity: locked ? 0.6 : 1,
                  transition: "background 90ms ease",
                }}
              >
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>
                      {r.label}
                    </span>
                    {locked && (
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 3,
                        fontSize: 10, fontWeight: 700, letterSpacing: "0.04em",
                        padding: "2px 6px", borderRadius: 99, flexShrink: 0,
                        background: "#FEF3C7", color: "#B45309",
                      }}>
                        <Lock size={9} strokeWidth={2.5} /> Upgrade
                      </span>
                    )}
                  </span>
                  <span style={{ display: "block", marginTop: 2, fontSize: 12, color: "var(--ink-500)" }}>
                    {locked
                      ? `Available on ${TIER_AVAILABLE_FROM[r.value] || "a higher plan"}.`
                      : r.sub}
                  </span>
                </span>
                {isSel && (
                  <Check size={16} strokeWidth={2.5} style={{ flexShrink: 0, marginTop: 2, color: PRIMARY }} />
                )}
              </button>
            );
          })}
        </div>
      )}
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

  // Which quality tiers the user's plan permits — drives which tiers are
  // selectable vs locked in the picker. Comes from the catalog endpoint
  // (`user_quality_tiers`); fall back to a conservative set if it fails so the
  // picker still renders. The save path re-clamps to the plan regardless.
  const [userTiers, setUserTiers] = useState(FALLBACK_USER_TIERS);
  useEffect(() => {
    let alive = true;
    fetchModelCatalog()
      .then((data) => {
        const list = data?.user_quality_tiers;
        if (alive && Array.isArray(list) && list.length) setUserTiers(list);
      })
      .catch(() => { /* keep FALLBACK_USER_TIERS */ });
    return () => { alive = false; };
  }, []);

  const minRows = tierRowsFor(userTiers, "min");
  const maxRows = tierRowsFor(userTiers, "max");

  // Keep the floor ≤ ceiling invariant the backend also validates: when the
  // user moves one bound past the other, nudge the other to match.
  const setMinTier = useCallback((v) => {
    set("minimum_quality_tier", v);
    const ceil = form.maximum_quality_tier;
    if (v !== "auto" && ceil !== "auto" && TIER_RANK[v] > TIER_RANK[ceil]) {
      set("maximum_quality_tier", v);
    }
    flushNow();
  }, [set, flushNow, form.maximum_quality_tier]);

  const setMaxTier = useCallback((v) => {
    set("maximum_quality_tier", v);
    const floor = form.minimum_quality_tier;
    if (v !== "auto" && floor !== "auto" && TIER_RANK[v] < TIER_RANK[floor]) {
      set("minimum_quality_tier", v);
    }
    flushNow();
  }, [set, flushNow, form.minimum_quality_tier]);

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
            {/* AI quality — customers pick quality LEVELS, not raw models.
                The router auto-selects the cheapest in-plan model that can
                answer; the floor + ceiling constrain how far it may go. */}
            <SubSection
              first
              title="AI quality"
              description="Pick the level of intelligence. The router uses the cheapest level that answers well — set a floor and ceiling to constrain it."
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <label style={{
                    display: "block", marginBottom: 6,
                    fontSize: 12, fontWeight: 600, color: "var(--ink-600, #475569)",
                  }}>
                    Minimum
                  </label>
                  <TierSelect
                    ariaLabel="Minimum quality tier"
                    value={form.minimum_quality_tier}
                    rows={minRows}
                    onChange={setMinTier}
                  />
                </div>
                <div>
                  <label style={{
                    display: "block", marginBottom: 6,
                    fontSize: 12, fontWeight: 600, color: "var(--ink-600, #475569)",
                  }}>
                    Maximum
                  </label>
                  <TierSelect
                    ariaLabel="Maximum quality tier"
                    value={form.maximum_quality_tier}
                    rows={maxRows}
                    onChange={setMaxTier}
                  />
                </div>
              </div>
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
