// src/features/chatbots/create/skills/SkillsTab.jsx
//
// Abilities ▸ Skills — toggle the tools the agent may call at runtime.
// One card per tool from the backend catalog (/chatbot/tools/catalog/).
// Toggles bind to chatbot.enabled_tools; tools flagged requires_config
// open a config drawer that writes to chatbot.tool_config.
//
// Save model matches Identity / Behaviour: every change autosaves via
// useChatbotForm. The TabHeader's SavedIndicator carries the entire
// feedback story — no manual Save button.

import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Plus, Wrench, Search, UserPlus, PhoneForwarded, Package,
  ShoppingBag, Sparkles, Lock, AlertTriangle,
} from "lucide-react";

import { TabHeader, TabBody, SectionCard } from "../../_shared";
import {
  useChatbotForm, Field, Input, Button, Toggle,
} from "../../_shared/forms";
import { ChatbotContext } from "@/features/layout/CreateChatbotLayout";
import { fetchToolCatalog, getChatbotById } from "@/services/chatbotService";
import { tokens } from "@/tokens";

// Friendly presentation per tool key (catalog `name` is the raw fn name).
// Falls back gracefully for keys this list doesn't know about.
const META = {
  knowledge_search: {
    label: "Answer from knowledge", icon: Search,
    blurb: "Search uploaded docs and crawled pages to answer questions.",
  },
  capture_lead: {
    label: "Collect customer details", icon: UserPlus,
    blurb: "Capture name, email, or phone from interested visitors as a lead.",
  },
  transfer_to_human: {
    label: "Transfer to human", icon: PhoneForwarded,
    blurb: "Hand the chat to a teammate when the AI can't help or on request.",
  },
  lookup_order: {
    label: "Look up orders", icon: Package,
    blurb: "Fetch live order status from your store by order ID or email.",
  },
  recommend_products: {
    label: "Recommend products", icon: ShoppingBag,
    blurb: "Suggest products from your catalog based on customer needs.",
  },
};

// Schema for the per-tool Configure drawer. Whatever the user enters here
// is written verbatim to chatbot.tool_config[key].
const CONFIG_FIELDS = {
  lookup_order: [
    { key: "endpoint", label: "Order lookup endpoint", placeholder: "https://api.yourstore.com/orders/{order_id}" },
    { key: "api_key",  label: "API key (optional)",    placeholder: "Bearer token", secret: true },
  ],
  recommend_products: [
    { key: "endpoint", label: "Catalog search endpoint", placeholder: "https://api.yourstore.com/search" },
    { key: "api_key",  label: "API key (optional)",      placeholder: "Bearer token", secret: true },
  ],
  capture_lead: [
    { key: "webhook_url", label: "Forward leads to webhook (optional)", placeholder: "https://hooks.yourcrm.com/..." },
  ],
};

const humanize = (k) => k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// useChatbotForm needs a hydrate that flattens the bot detail response
// into the two fields this tab cares about.
const hydrate = (bot) => ({
  enabled_tools: Array.isArray(bot?.enabled_tools) ? bot.enabled_tools : [],
  tool_config:   bot?.tool_config && typeof bot.tool_config === "object" ? bot.tool_config : {},
});

// ── Loading skeleton ─────────────────────────────────────────────────────
function SkillsSkeleton() {
  const block = (h, w = "100%") => (
    <div style={{
      height: h, width: w, borderRadius: 10,
      background: "linear-gradient(90deg,#F1F5F9 0%,#E2E8F0 50%,#F1F5F9 100%)",
      backgroundSize: "200% 100%",
      animation: "skl-shimmer 1.4s ease-in-out infinite",
    }} />
  );
  return (
    <div>
      <style>{`@keyframes skl-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div style={{ marginBottom: 18 }}>{block(28, 240)}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 14 }}>
        {[0,1,2,3].map(i => <div key={i}>{block(140)}</div>)}
      </div>
    </div>
  );
}

// ── Tool card ────────────────────────────────────────────────────────────
function ToolCard({ tool, enabled, hasConfig, missingConfig, onToggle, onConfigure }) {
  const meta = META[tool.key] || { label: humanize(tool.key), icon: Sparkles, blurb: tool.description };
  const Icon = meta.icon;
  const warn = enabled && missingConfig;

  return (
    <div style={{
      position: "relative",
      background: "#fff",
      border: `1px solid ${warn ? "#FCD34D" : enabled ? tokens.primary[200] : "#EAECF0"}`,
      borderRadius: 14, padding: 16,
      boxShadow: enabled ? `0 1px 2px ${tokens.primary[100]}` : "0 1px 3px rgba(0,0,0,0.04)",
      transition: "border-color 140ms ease, box-shadow 140ms ease",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9,
          background: enabled ? tokens.primary[50] : "#F1F5F9",
          display: "grid", placeItems: "center",
        }}>
          <Icon size={18} color={enabled ? tokens.primary[600] : "#475569"} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {tool.requires_config && (
            <button
              onClick={onConfigure}
              title="Configure"
              aria-label={`Configure ${meta.label}`}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: warn ? "#B45309" : (hasConfig ? tokens.primary[600] : "#94A3B8"),
                display: "inline-flex",
              }}
            >
              <Wrench size={16} />
            </button>
          )}
          <Toggle checked={enabled} onChange={onToggle} aria-label={meta.label} />
        </div>
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", marginTop: 14 }}>
        {meta.label}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5 }}>
        {meta.blurb}
      </div>
      {warn && (
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          fontSize: 12, color: "#B45309", marginTop: 10, fontWeight: 600,
        }}>
          <AlertTriangle size={12} /> Needs configuration — click the wrench.
        </div>
      )}
    </div>
  );
}

// ── Baseline (always-on) card ────────────────────────────────────────────
function BaselineCard({ tool }) {
  const meta = META[tool.key] || { label: humanize(tool.key), icon: Sparkles, blurb: tool.description };
  const Icon = meta.icon;
  return (
    <div style={{
      position: "relative",
      background: tokens.primary[50],
      border: `1px solid ${tokens.primary[100]}`,
      borderRadius: 14, padding: 16,
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9, background: "#fff",
          display: "grid", placeItems: "center",
        }}>
          <Icon size={18} color={tokens.primary[600]} />
        </div>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 5,
          padding: "4px 10px", borderRadius: 999,
          background: "#fff", border: `1px solid ${tokens.primary[200]}`,
          fontSize: 11.5, fontWeight: 700, color: tokens.primary[700],
        }}>
          <Lock size={11} /> Always on
        </div>
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", marginTop: 14 }}>
        {meta.label}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5 }}>
        {meta.blurb}
      </div>
    </div>
  );
}

// ── Custom skills placeholder ────────────────────────────────────────────
function CustomSkillsPlaceholder() {
  return (
    <div
      title="Custom skills are coming soon"
      style={{
        position: "relative", borderRadius: 14, padding: 18,
        minHeight: 120, cursor: "not-allowed", opacity: 0.85,
        background: "linear-gradient(105deg,#FCEEE6 0%,#EFE9F7 45%,#E3F0FB 100%)",
        border: "1px solid #EAECF0",
        marginBottom: 18,
      }}
    >
      <div style={{
        width: 34, height: 34, borderRadius: 9, background: "#fff",
        display: "grid", placeItems: "center",
        boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
      }}>
        <Plus size={18} color="#475569" />
      </div>
      <div style={{ marginTop: 36 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>Create skill</div>
        <div style={{ fontSize: 12.5, color: "var(--ink-500)", marginTop: 2 }}>
          Describe a skill with a prompt — coming soon.
        </div>
      </div>
    </div>
  );
}

// ── Section label ───────────────────────────────────────────────────────
const SectionLabel = ({ children, hint }) => (
  <div style={{
    display: "flex", alignItems: "baseline", gap: 8,
    marginBottom: 12, marginTop: 8,
  }}>
    <span style={{ fontSize: 14, fontWeight: 800, color: "var(--ink-900)" }}>{children}</span>
    {hint && <span style={{ fontSize: 12, color: "var(--ink-400)" }}>{hint}</span>}
  </div>
);

// ── Main ────────────────────────────────────────────────────────────────
export default function SkillsTab() {
  const ctx = useContext(ChatbotContext) || {};
  const { chatbotId } = ctx;

  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);
  const [configKey, setConfigKey] = useState(null);

  const {
    form, loading: formLoading, saving, savedAt, error, set,
  } = useChatbotForm(chatbotId, {
    defaults: { enabled_tools: [], tool_config: {} },
    hydrate,
  });

  // Catalog comes from a separate endpoint that's bot-agnostic.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setCatalogLoading(true);
        const cat = await fetchToolCatalog();
        if (alive) setCatalog(cat?.tools || []);
      } catch (e) {
        if (alive) setCatalogError(e?.response?.data?.detail || "Couldn't load the tool catalog.");
      } finally {
        if (alive) setCatalogLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const enabledSet = useMemo(() => new Set(form.enabled_tools), [form.enabled_tools]);
  const baseline   = useMemo(() => catalog.filter((t) => t.baseline), [catalog]);
  const optional   = useMemo(() => catalog.filter((t) => !t.baseline), [catalog]);

  const isMissingConfig = (tool) =>
    tool.requires_config && !Object.keys(form.tool_config?.[tool.key] || {}).length;

  const handleToggle = (tool, next) => {
    const nextList = next
      ? Array.from(new Set([...form.enabled_tools, tool.key]))
      : form.enabled_tools.filter((k) => k !== tool.key);
    set("enabled_tools", nextList);

    // When the user switches a config-required tool ON for the first time,
    // surface the drawer right away so they don't leave the tab with a
    // broken skill the bot can't actually use.
    if (next && isMissingConfig(tool)) setConfigKey(tool.key);
  };

  const handleConfigSave = (toolKey, values) => {
    const cleaned = Object.fromEntries(
      Object.entries(values).filter(([, v]) => v !== "" && v != null)
    );
    set("tool_config", { ...form.tool_config, [toolKey]: cleaned });
    setConfigKey(null);
  };

  const loading = formLoading || catalogLoading;

  if (loading) {
    return (
      <>
        <TabHeader title="Skills" subtitle="Loading…" />
        <TabBody wide><SkillsSkeleton /></TabBody>
      </>
    );
  }

  return (
    <>
      <TabHeader
        title="Skills"
        subtitle="Tools the agent may call during a chat. Toggles save instantly."
        saving={saving}
        savedAt={savedAt}
        saveError={error || catalogError}
      />

      <TabBody wide>
        {/* Always-on baseline tools (e.g. knowledge_search). Locked. */}
        {baseline.length > 0 && (
          <>
            <SectionLabel hint="Built-in capabilities that can't be turned off">
              Always on
            </SectionLabel>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
              gap: 14, marginBottom: 24,
            }}>
              {baseline.map((tool) => <BaselineCard key={tool.key} tool={tool} />)}
            </div>
          </>
        )}

        <SectionLabel hint="Coming soon — describe a skill in plain language">
          Custom skills
        </SectionLabel>
        <CustomSkillsPlaceholder />

        <SectionLabel hint={`${enabledSet.size} of ${optional.length} enabled`}>
          Default skills
        </SectionLabel>
        {optional.length === 0 ? (
          <SectionCard>
            <p style={{ margin: 0, fontSize: 13, color: "var(--ink-500)" }}>
              No optional skills available yet.
            </p>
          </SectionCard>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: 14,
          }}>
            {optional.map((tool) => (
              <ToolCard
                key={tool.key}
                tool={tool}
                enabled={enabledSet.has(tool.key)}
                hasConfig={!!Object.keys(form.tool_config?.[tool.key] || {}).length}
                missingConfig={isMissingConfig(tool)}
                onToggle={(next) => handleToggle(tool, next)}
                onConfigure={() => setConfigKey(tool.key)}
              />
            ))}
          </div>
        )}
      </TabBody>

      {configKey && (
        <ConfigDrawer
          toolKey={configKey}
          meta={META[configKey]}
          values={form.tool_config?.[configKey] || {}}
          onClose={() => setConfigKey(null)}
          onSave={(v) => handleConfigSave(configKey, v)}
        />
      )}
    </>
  );
}

// ── Config drawer ───────────────────────────────────────────────────────
function ConfigDrawer({ toolKey, meta, values, onClose, onSave }) {
  const fields = CONFIG_FIELDS[toolKey] || [];
  const [form, setForm]   = useState(values);
  const [shown, setShown] = useState(false);
  const label = meta?.label || humanize(toolKey);

  // Slide-in animation. Mount with shown=false, then flip to true on the
  // next frame so the transition runs.
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const handleClose = () => {
    setShown(false);
    // Wait for the transition before unmounting.
    setTimeout(onClose, 180);
  };

  return (
    <div
      onClick={handleClose}
      style={{
        position: "fixed", inset: 0, zIndex: 1000,
        background: shown ? "rgba(15,23,42,0.45)" : "rgba(15,23,42,0)",
        display: "flex", justifyContent: "flex-end",
        transition: "background 180ms ease",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 440, maxWidth: "90vw", height: "100%",
          background: "#fff", padding: "24px 26px",
          boxShadow: "-8px 0 24px rgba(0,0,0,0.12)",
          overflowY: "auto",
          transform: shown ? "translateX(0)" : "translateX(100%)",
          transition: "transform 200ms cubic-bezier(0.4,0,0.2,1)",
        }}
      >
        <div style={{ fontSize: 17, fontWeight: 800, color: "var(--ink-900)" }}>
          Configure: {label}
        </div>
        <p style={{ fontSize: 12.5, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5 }}>
          These settings stay private to your bot and are used only when the skill runs.
        </p>

        <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {fields.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--ink-500)" }}>
              This skill has no settings.
            </p>
          ) : (
            fields.map((f) => (
              <Field key={f.key} label={f.label}>
                <Input
                  type={f.secret ? "password" : "text"}
                  value={form[f.key] || ""}
                  placeholder={f.placeholder}
                  onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  autoComplete={f.secret ? "off" : undefined}
                />
              </Field>
            ))
          )}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 26 }}>
          <Button
            variant="primary"
            onClick={() => onSave(form)}
            style={{ flex: 1, justifyContent: "center" }}
          >
            Save settings
          </Button>
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
