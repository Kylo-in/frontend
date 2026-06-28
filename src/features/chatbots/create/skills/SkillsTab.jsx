// src/features/chatbots/create/skills/SkillsTab.jsx
//
// Abilities ▸ Skills — toggle the tools the agent may call at runtime.
// One card per tool from the backend catalog (/chatbot/tools/catalog/).
// Toggles bind to chatbot.enabled_tools and autosave via useChatbotForm.

import React, { useContext, useEffect, useMemo, useState } from "react";
import { Search, UserPlus, Sparkles, Lock } from "lucide-react";

import { TabHeader, TabBody, SectionCard } from "../../_shared";
import { useChatbotForm, Toggle } from "../../_shared/forms";
import { ChatbotContext } from "@/features/layout/CreateChatbotLayout";
import { fetchToolCatalog } from "@/services/chatbotService";
import { tokens } from "@/tokens";

// Friendly presentation per tool key (catalog `name` is the raw fn name).
// Unknown keys fall back to a humanized label + the catalog description.
const META = {
  knowledge_search: {
    label: "Answer from knowledge", icon: Search,
    blurb: "Search uploaded docs and crawled pages to answer questions.",
  },
  capture_lead: {
    label: "Collect customer details", icon: UserPlus,
    blurb: "Capture name, email, or phone from interested visitors as a lead.",
  },
};

const humanize = (k) => k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// Flatten the bot detail response into the one field this tab manages.
const hydrate = (bot) => ({
  enabled_tools: Array.isArray(bot?.enabled_tools) ? bot.enabled_tools : [],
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
        {[0, 1].map((i) => <div key={i}>{block(140)}</div>)}
      </div>
    </div>
  );
}

// ── Optional tool card (toggleable) ──────────────────────────────────────
function ToolCard({ tool, enabled, onToggle }) {
  const meta = META[tool.key] || { label: humanize(tool.key), icon: Sparkles, blurb: tool.description };
  const Icon = meta.icon;
  return (
    <div style={{
      background: "#fff",
      border: `1px solid ${enabled ? tokens.primary[200] : "#EAECF0"}`,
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
        <Toggle checked={enabled} onChange={onToggle} aria-label={meta.label} />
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

// ── Baseline (always-on) card ────────────────────────────────────────────
function BaselineCard({ tool }) {
  const meta = META[tool.key] || { label: humanize(tool.key), icon: Sparkles, blurb: tool.description };
  const Icon = meta.icon;
  return (
    <div style={{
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

// ── Section label ───────────────────────────────────────────────────────
const SectionLabel = ({ children, hint }) => (
  <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12, marginTop: 8 }}>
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

  const {
    form, loading: formLoading, saving, savedAt, error, set,
  } = useChatbotForm(chatbotId, {
    defaults: { enabled_tools: [] },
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

  const handleToggle = (tool, next) => {
    const nextList = next
      ? Array.from(new Set([...form.enabled_tools, tool.key]))
      : form.enabled_tools.filter((k) => k !== tool.key);
    set("enabled_tools", nextList);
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

        <SectionLabel hint={`${enabledSet.size} of ${optional.length} enabled`}>
          Skills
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
                onToggle={(next) => handleToggle(tool, next)}
              />
            ))}
          </div>
        )}
      </TabBody>
    </>
  );
}
