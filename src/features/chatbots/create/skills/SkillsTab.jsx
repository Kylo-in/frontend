// src/features/chatbots/create/skills/SkillsTab.jsx
//
// Abilities ▸ Skills — toggle the tools the agent may call at runtime.
// One card per tool from the backend catalog (/chatbot/tools/catalog/).
// Toggles bind to chatbot.enabled_tools and autosave via useChatbotForm.

import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search, UserPlus, Sparkles, Lock, CalendarDays, Link2Off, AlertTriangle,
  Settings2, X, User, Mail, Phone, Wallet, MapPin, Package,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { listCatalogs } from "@/services/catalogService";
import { TEMPLATES as CATALOG_TEMPLATES } from "@/features/catalog/catalogData";

import { TabHeader, TabBody, SectionCard } from "../../_shared";
import { useChatbotForm, Toggle, Button, Input } from "../../_shared/forms";
import { ChatbotContext } from "@/features/layout/CreateChatbotLayout";
import { fetchToolCatalog } from "@/services/chatbotService";
import { listChannels, disconnectChannel, getGoogleCalendarAuthUrl } from "@/services/channelsService";
import { getIntegrations } from "@/services/crmService";
import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";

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
  book_meeting: {
    label: "Schedule meetings", icon: CalendarDays,
    blurb: "Let visitors book a meeting on your Google Calendar right in the chat.",
  },
  suggest_from_catalog: {
    label: "Suggest from catalog", icon: Package,
    blurb: "Recommend matching items from your catalog right in the chat.",
  },
};

const humanize = (k) => k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// Defaults for tool_config.book_meeting (mirrors the backend contract).
// work_days: 0=Mon … 6=Sun. Timezone is fixed to Asia/Kolkata for v1.
const DEFAULT_MEETING_CONFIG = {
  duration_min: 30,
  days_ahead: 7,
  hours: { start: "10:00", end: "19:00" },
  work_days: [0, 1, 2, 3, 4, 5],
  timezone: "Asia/Kolkata",
  title: "Meeting",
  // "none" | "google_meet" (fresh Meet link per booking) | "custom" (fixed
  // address or meeting URL below).
  location_type: "none",
  location: "",
};

const LOCATION_OPTIONS = [
  { value: "none", label: "No location" },
  { value: "google_meet", label: "Google Meet — new link per booking" },
  { value: "custom", label: "Custom location or link" },
];

// Defaults for tool_config.capture_lead (mirrors CaptureLeadTool.DEFAULT_MODES).
const DEFAULT_CAPTURE_CONFIG = {
  fields: {
    email: "required", phone: "optional",
    budget: "skip", location: "skip", interest: "skip",
  },
  push_to_crm: true,
};

const CAPTURE_FIELDS = [
  { key: "email", label: "Email address", icon: Mail },
  { key: "phone", label: "Phone number", icon: Phone },
  { key: "budget", label: "Budget", icon: Wallet },
  { key: "location", label: "Location / City", icon: MapPin },
  { key: "interest", label: "Interest / Intent", icon: Sparkles },
];

const FIELD_MODES = ["required", "optional", "skip"];

const resolveCaptureConfig = (config) => ({
  ...DEFAULT_CAPTURE_CONFIG,
  ...(config || {}),
  fields: { ...DEFAULT_CAPTURE_CONFIG.fields, ...(config?.fields || {}) },
});

const WORK_DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DURATION_OPTIONS = [15, 30, 45, 60];
const DAYS_AHEAD_OPTIONS = [3, 7, 14];

// Flatten the bot detail response into the fields this tab manages.
const hydrate = (bot) => ({
  enabled_tools: Array.isArray(bot?.enabled_tools) ? bot.enabled_tools : [],
  tool_config: bot?.tool_config && typeof bot.tool_config === "object" ? bot.tool_config : {},
});

// ── Loading skeleton ─────────────────────────────────────────────────────
function SkillsSkeleton() {
  const block = (h, w = "100%") => (
    <div style={{
      height: h, width: w, borderRadius: 10,
      background: "linear-gradient(90deg,var(--surface-sunk) 0%,var(--hairline) 50%,var(--surface-sunk) 100%)",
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

// ── Shared card shell (theme-aware) ──────────────────────────────────────
const cardShell = (enabled) => ({
  background: "var(--surface)",
  border: `1px solid ${enabled ? "var(--accent)" : "var(--hairline)"}`,
  borderRadius: 14, padding: 16,
  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
  transition: "border-color 140ms ease, box-shadow 140ms ease",
  display: "flex", flexDirection: "column",
});

const iconChip = (enabled) => ({
  width: 36, height: 36, borderRadius: 9,
  background: enabled ? "var(--accent-50)" : "var(--surface-sunk)",
  display: "grid", placeItems: "center",
});

// ── Optional tool card (toggleable) ──────────────────────────────────────
function ToolCard({ tool, enabled, onToggle }) {
  const meta = META[tool.key] || { label: humanize(tool.key), icon: Sparkles, blurb: tool.description };
  const Icon = meta.icon;
  return (
    <div style={cardShell(enabled)}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <div style={iconChip(enabled)}>
          <Icon size={18} style={{ color: enabled ? "var(--accent-600)" : "var(--ink-500)" }} />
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

// ── Schedule-meetings card (book_meeting) ────────────────────────────────
// Compact card: toggle + connection status + a one-line settings summary.
// All configuration (Google Calendar connection, duration, hours, days,
// title) lives in the Configure modal — the card never expands.

const settingLabel = {
  display: "block", fontSize: 12, fontWeight: 600,
  color: "var(--ink-700)", marginBottom: 5,
};

const selectStyle = {
  width: "100%", boxSizing: "border-box", padding: "9px 10px",
  border: "1px solid var(--hairline-2)", borderRadius: 9,
  fontSize: 13, color: "var(--ink-800)", background: "var(--surface)",
  outline: "none", fontFamily: "inherit",
};

// Uppercase mini section label used inside the Configure modal.
const modalSectionLabel = {
  display: "block", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--ink-400)", marginBottom: 8,
};

// Resolve effective config: backend value over defaults (deep-merge `hours`).
const resolveMeetingConfig = (config) => ({
  ...DEFAULT_MEETING_CONFIG,
  ...(config || {}),
  hours: { ...DEFAULT_MEETING_CONFIG.hours, ...(config?.hours || {}) },
  work_days: Array.isArray(config?.work_days) ? config.work_days : DEFAULT_MEETING_CONFIG.work_days,
});

// "10:00" → "10 AM", "19:30" → "7:30 PM" (for the card summary line).
const fmtHour = (t) => {
  const [h, m] = String(t || "").split(":").map(Number);
  if (Number.isNaN(h)) return t;
  const ap = h >= 12 ? "PM" : "AM";
  const hh = h % 12 || 12;
  return m ? `${hh}:${String(m).padStart(2, "0")} ${ap}` : `${hh} ${ap}`;
};

// Compact working-days summary: "Mon–Sat", "Mon, Wed, Fri", "Every day".
const fmtDays = (days) => {
  if (days.length === 7) return "Every day";
  const sorted = [...days].sort((a, b) => a - b);
  const contiguous = sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
  if (contiguous && sorted.length > 2) {
    return `${WORK_DAY_LABELS[sorted[0]]}–${WORK_DAY_LABELS[sorted[sorted.length - 1]]}`;
  }
  return sorted.map((d) => WORK_DAY_LABELS[d]).join(", ");
};

// Modal with Google Calendar connection + booking settings. Changes save
// instantly through the same autosave pipeline as the toggles.
function ScheduleMeetingsModal({ cfg, connection, connecting, disconnecting, onConnect, onDisconnect, onConfigChange, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleWorkDay = (idx) => {
    const has = cfg.work_days.includes(idx);
    const next = has ? cfg.work_days.filter((d) => d !== idx) : [...cfg.work_days, idx].sort((a, b) => a - b);
    if (next.length === 0) return; // keep at least one working day
    onConfigChange({ work_days: next });
  };

  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(17,24,39,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        role="dialog" aria-modal="true" aria-label="Schedule meetings settings"
        style={{
          background: "var(--surface)", borderRadius: 18, width: "100%", maxWidth: 480,
          border: "1px solid var(--hairline)",
          maxHeight: "88vh", overflowY: "auto", padding: 24,
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: "var(--accent-50)", display: "grid", placeItems: "center",
            }}>
              <CalendarDays size={20} style={{ color: "var(--accent-600)" }} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)" }}>Schedule meetings</div>
              <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>Changes save instantly.</div>
            </div>
          </div>
          <button
            type="button" onClick={onClose} aria-label="Close"
            style={{
              border: "none", background: "transparent", cursor: "pointer",
              padding: 6, borderRadius: 8, color: "var(--ink-500)", lineHeight: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Google Calendar connection */}
        <div style={{ marginTop: 18 }}>
          <label style={modalSectionLabel}>Google Calendar</label>
          {connection ? (
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px 10px", borderRadius: 10,
              background: "var(--surface-sunk)", border: "1px solid var(--hairline)",
              fontSize: 12.5, color: "var(--ink-600)",
            }}>
              <CalendarDays size={14} style={{ color: "var(--accent-600)", flexShrink: 0 }} />
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                Connected as <strong style={{ color: "var(--ink-900)" }}>{connection.name || "Google account"}</strong>
              </span>
              <Button variant="ghost" size="sm" leftIcon={Link2Off} loading={disconnecting} onClick={onDisconnect}>
                Disconnect
              </Button>
            </div>
          ) : (
            <Button
              variant="secondary" leftIcon={CalendarDays} loading={connecting} onClick={onConnect}
              style={{ width: "100%", justifyContent: "center" }}
            >
              {connecting ? "Opening Google…" : "Connect Google Calendar"}
            </Button>
          )}
        </div>

        {/* Booking settings */}
        <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--hairline)", opacity: connection ? 1 : 0.55 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={settingLabel}>Meeting duration</label>
              <select
                value={cfg.duration_min} disabled={!connection}
                onChange={(e) => onConfigChange({ duration_min: Number(e.target.value) })}
                style={selectStyle}
              >
                {DURATION_OPTIONS.map((d) => <option key={d} value={d}>{d} minutes</option>)}
              </select>
            </div>
            <div>
              <label style={settingLabel}>Book up to</label>
              <select
                value={cfg.days_ahead} disabled={!connection}
                onChange={(e) => onConfigChange({ days_ahead: Number(e.target.value) })}
                style={selectStyle}
              >
                {DAYS_AHEAD_OPTIONS.map((d) => <option key={d} value={d}>{d} days ahead</option>)}
              </select>
            </div>
            <div>
              <label style={settingLabel}>Hours from</label>
              <Input
                type="time" value={cfg.hours.start} disabled={!connection}
                onChange={(e) => onConfigChange({ hours: { ...cfg.hours, start: e.target.value } })}
                style={{ padding: "8px 10px", fontSize: 13 }}
              />
            </div>
            <div>
              <label style={settingLabel}>Hours to</label>
              <Input
                type="time" value={cfg.hours.end} disabled={!connection}
                onChange={(e) => onConfigChange({ hours: { ...cfg.hours, end: e.target.value } })}
                style={{ padding: "8px 10px", fontSize: 13 }}
              />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={settingLabel}>Working days</label>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {WORK_DAY_LABELS.map((d, i) => {
                const on = cfg.work_days.includes(i);
                return (
                  <button
                    key={d} type="button" aria-pressed={on} disabled={!connection}
                    onClick={() => toggleWorkDay(i)}
                    style={{
                      padding: "6px 12px", borderRadius: 999,
                      cursor: connection ? "pointer" : "default",
                      fontSize: 12, fontWeight: 700,
                      border: `1px solid ${on ? "transparent" : "var(--hairline-2)"}`,
                      background: on ? "var(--accent)" : "var(--surface)",
                      color: on ? "#fff" : "var(--ink-500)",
                      transition: "background 140ms ease, color 140ms ease, border-color 140ms ease",
                    }}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={settingLabel}>Meeting title</label>
            <Input
              value={cfg.title} maxLength={80} placeholder="Meeting" disabled={!connection}
              onChange={(e) => onConfigChange({ title: e.target.value })}
              style={{ padding: "8px 10px", fontSize: 13 }}
            />
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={settingLabel}>Location</label>
            <select
              value={cfg.location_type} disabled={!connection}
              onChange={(e) => onConfigChange({ location_type: e.target.value })}
              style={selectStyle}
            >
              {LOCATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {cfg.location_type === "google_meet" && (
              <div style={{ marginTop: 6, fontSize: 12, color: "var(--ink-400)" }}>
                A unique Meet link is generated for every booking and included
                in both calendar invites and the chat confirmation.
              </div>
            )}
            {cfg.location_type === "custom" && (
              <Input
                value={cfg.location} maxLength={500} disabled={!connection}
                placeholder="Office address, or a Zoom/Teams link"
                onChange={(e) => onConfigChange({ location: e.target.value })}
                style={{ marginTop: 8, padding: "8px 10px", fontSize: 13 }}
              />
            )}
          </div>

          <div style={{ marginTop: 10, fontSize: 12, color: "var(--ink-400)" }}>
            Timezone: <strong style={{ color: "var(--ink-600)" }}>Asia/Kolkata</strong>
          </div>
        </div>

        <Button onClick={onClose} style={{ marginTop: 18, width: "100%", justifyContent: "center" }}>
          Done
        </Button>
      </div>
    </div>
  );
}

function ScheduleMeetingsCard({ tool, enabled, onToggle, chatbotId, connection, config, onConfigChange, onDisconnected }) {
  const meta = META[tool.key] || { label: humanize(tool.key), icon: Sparkles, blurb: tool.description };
  const Icon = meta.icon;

  const [open, setOpen] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const cfg = resolveMeetingConfig(config);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const { auth_url } = await getGoogleCalendarAuthUrl(chatbotId);
      if (!auth_url) throw new Error("No auth_url in response.");
      // Full-page redirect to Google consent; the backend callback returns
      // to this tab with ?calendar=connected|error (handled on mount).
      window.location.href = auth_url;
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't start the Google Calendar connection.");
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!(await confirm({
      title: "Disconnect Google Calendar?",
      message: "Visitors won't be able to book meetings until you reconnect.",
      confirmLabel: "Disconnect",
    }))) return;
    setDisconnecting(true);
    try {
      await disconnectChannel(connection.id);
      toast.success("Google Calendar disconnected.");
      onDisconnected?.();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't disconnect Google Calendar.");
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div style={cardShell(enabled)}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <div style={iconChip(enabled)}>
          <Icon size={18} style={{ color: enabled ? "var(--accent-600)" : "var(--ink-500)" }} />
        </div>
        <Toggle checked={enabled} onChange={onToggle} aria-label={meta.label} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", marginTop: 14 }}>
        {meta.label}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5 }}>
        {meta.blurb}
      </div>

      {/* Status line: connected summary, or a nudge to finish setup */}
      {connection ? (
        <div style={{
          marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--hairline)",
          fontSize: 12.5, color: "var(--ink-500)", display: "flex", alignItems: "center", gap: 6,
        }}>
          <span aria-hidden="true" style={{
            width: 7, height: 7, borderRadius: "50%",
            background: "var(--green)", flexShrink: 0,
          }} />
          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {cfg.duration_min} min · {fmtDays(cfg.work_days)} · {fmtHour(cfg.hours.start)}–{fmtHour(cfg.hours.end)}
            {cfg.location_type === "google_meet" ? " · Meet" : ""}
          </span>
        </div>
      ) : enabled ? (
        <div style={{
          marginTop: 12, display: "flex", alignItems: "center", gap: 6,
          fontSize: 12.5, fontWeight: 600, color: "var(--amber)",
        }}>
          <AlertTriangle size={13} style={{ flexShrink: 0 }} />
          Connect Google Calendar to activate
        </div>
      ) : null}

      <div style={{ marginTop: "auto", paddingTop: 12 }}>
        <Button
          variant="secondary" size="sm" leftIcon={Settings2}
          onClick={() => setOpen(true)}
          style={{ width: "100%", justifyContent: "center" }}
        >
          Configure
        </Button>
      </div>

      {open && (
        <ScheduleMeetingsModal
          cfg={cfg}
          connection={connection}
          connecting={connecting}
          disconnecting={disconnecting}
          onConnect={handleConnect}
          onDisconnect={handleDisconnect}
          onConfigChange={onConfigChange}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

// ── Collect-customer-details card (capture_lead) ─────────────────────────
// Compact card + Configure modal: per-field Required/Optional/Skip control
// and (when the account has LeadSquared connected) a push-to-CRM toggle.

function ModeSegment({ value, onChange, disabled }) {
  return (
    <div style={{
      display: "inline-flex", padding: 3, borderRadius: 9, gap: 2,
      background: "var(--surface-sunk)", flexShrink: 0,
    }}>
      {FIELD_MODES.map((m) => {
        const on = value === m;
        return (
          <button
            key={m} type="button" disabled={disabled}
            aria-pressed={on} onClick={() => onChange(m)}
            style={{
              padding: "4px 10px", borderRadius: 7, border: "none",
              cursor: disabled ? "default" : "pointer",
              fontSize: 11.5, fontWeight: 700, fontFamily: "inherit",
              textTransform: "capitalize",
              background: on ? "var(--ink-900)" : "transparent",
              color: on ? "var(--surface)" : "var(--ink-500)",
              transition: "background 120ms ease, color 120ms ease",
            }}
          >
            {m}
          </button>
        );
      })}
    </div>
  );
}

function CaptureLeadModal({ cfg, crmConnected, onConfigChange, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const fieldRow = {
    display: "flex", alignItems: "center", gap: 12,
    padding: "11px 12px", borderRadius: 11,
    background: "var(--surface-sunk)", border: "1px solid var(--hairline)",
  };

  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(17,24,39,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        role="dialog" aria-modal="true" aria-label="Collect customer details settings"
        style={{
          background: "var(--surface)", borderRadius: 18, width: "100%", maxWidth: 480,
          border: "1px solid var(--hairline)",
          maxHeight: "88vh", overflowY: "auto", padding: 24,
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: "var(--accent-50)", display: "grid", placeItems: "center",
            }}>
              <UserPlus size={20} style={{ color: "var(--accent-600)" }} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)" }}>Collect customer details</div>
              <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>Changes save instantly.</div>
            </div>
          </div>
          <button
            type="button" onClick={onClose} aria-label="Close"
            style={{
              border: "none", background: "transparent", cursor: "pointer",
              padding: 6, borderRadius: 8, color: "var(--ink-500)", lineHeight: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Qualifying fields */}
        <div style={{ marginTop: 18 }}>
          <label style={modalSectionLabel}>Qualifying fields</label>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {/* Full name — always collected */}
            <div style={fieldRow}>
              <User size={16} style={{ color: "var(--accent-600)", flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>Full Name</div>
                <div style={{ fontSize: 11.5, color: "var(--ink-500)" }}>Always collected</div>
              </div>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 999,
                background: "var(--surface)", border: "1px solid var(--hairline-2)",
                color: "var(--ink-500)",
              }}>
                Required
              </span>
            </div>

            {CAPTURE_FIELDS.map(({ key, label, icon: FieldIcon }) => (
              <div key={key} style={fieldRow}>
                <FieldIcon size={16} style={{ color: "var(--accent-600)", flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>
                  {label}
                </div>
                <ModeSegment
                  value={cfg.fields[key]}
                  onChange={(mode) => onConfigChange({ fields: { [key]: mode } })}
                />
              </div>
            ))}
          </div>
        </div>

        {/* CRM push — only offered once LeadSquared is connected */}
        {crmConnected && (
          <div style={{
            ...fieldRow, marginTop: 14,
            background: "var(--accent-50)", border: "1px solid var(--accent-100)",
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              background: "var(--accent)", display: "grid", placeItems: "center",
            }}>
              <UserPlus size={15} color="#fff" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>Push to LeadSquared</div>
              <div style={{ fontSize: 11.5, color: "var(--ink-500)" }}>Create a record on every capture event</div>
            </div>
            <Toggle
              checked={cfg.push_to_crm !== false}
              onChange={(next) => onConfigChange({ push_to_crm: next })}
              aria-label="Push to LeadSquared"
            />
          </div>
        )}

        <Button onClick={onClose} style={{ marginTop: 18, width: "100%", justifyContent: "center" }}>
          Done
        </Button>
      </div>
    </div>
  );
}

function CaptureLeadCard({ tool, enabled, onToggle, config, crmConnected, onConfigChange }) {
  const meta = META[tool.key] || { label: humanize(tool.key), icon: Sparkles, blurb: tool.description };
  const Icon = meta.icon;
  const [open, setOpen] = useState(false);

  const cfg = resolveCaptureConfig(config);
  const asked = CAPTURE_FIELDS.filter(({ key }) => cfg.fields[key] !== "skip");
  const summary =
    `Name + ${asked.length} field${asked.length === 1 ? "" : "s"}` +
    (crmConnected && cfg.push_to_crm !== false ? " · Syncs to LeadSquared" : "");

  return (
    <div style={cardShell(enabled)}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <div style={iconChip(enabled)}>
          <Icon size={18} style={{ color: enabled ? "var(--accent-600)" : "var(--ink-500)" }} />
        </div>
        <Toggle checked={enabled} onChange={onToggle} aria-label={meta.label} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", marginTop: 14 }}>
        {meta.label}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5 }}>
        {meta.blurb}
      </div>

      <div style={{
        marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--hairline)",
        fontSize: 12.5, color: "var(--ink-500)", display: "flex", alignItems: "center", gap: 6,
      }}>
        <span aria-hidden="true" style={{
          width: 7, height: 7, borderRadius: "50%",
          background: "var(--green)", flexShrink: 0,
        }} />
        <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {summary}
        </span>
      </div>

      <div style={{ marginTop: "auto", paddingTop: 12 }}>
        <Button
          variant="secondary" size="sm" leftIcon={Settings2}
          onClick={() => setOpen(true)}
          style={{ width: "100%", justifyContent: "center" }}
        >
          Configure
        </Button>
      </div>

      {open && (
        <CaptureLeadModal
          cfg={cfg}
          crmConnected={crmConnected}
          onConfigChange={onConfigChange}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

// ── Suggest-from-catalog card (suggest_from_catalog) ─────────────────────
// UI PREVIEW ONLY — the backend tool doesn't exist yet. The card is injected
// client-side (see SYNTHETIC_TOOLS) and its config lives in local state, not
// tool_config. Qualifying questions are NOT hardcoded: they derive from the
// catalog's filterable fields (CATALOG_SKILL_PREVIEW), so a jewellery catalog
// shows Metal/Category rows here instead of Budget/BHK.

function AskSkipSegment({ value, onChange }) {
  return (
    <div style={{
      display: "inline-flex", padding: 3, borderRadius: 9, gap: 2,
      background: "var(--surface-sunk)", flexShrink: 0,
    }}>
      {["ask", "skip"].map((m) => {
        const on = value === m;
        return (
          <button
            key={m} type="button" aria-pressed={on} onClick={() => onChange(m)}
            style={{
              padding: "4px 12px", borderRadius: 7, border: "none", cursor: "pointer",
              fontSize: 11.5, fontWeight: 700, fontFamily: "inherit", textTransform: "capitalize",
              background: on ? "var(--ink-900)" : "transparent",
              color: on ? "var(--surface)" : "var(--ink-500)",
              transition: "background 120ms ease, color 120ms ease",
            }}
          >
            {m}
          </button>
        );
      })}
    </div>
  );
}

const CATALOG_TYPE_TINT = {
  range:  { color: "#7C3AED", tint: "rgba(124,58,237,0.12)" },
  choice: { color: "#16A34A", tint: "rgba(22,163,74,0.12)" },
  text:   { color: "var(--ink-500)", tint: "var(--surface-sunk)" },
};

const MAX_CARD_OPTIONS = [3, 6, 9];

function SuggestCatalogModal({ catalogs, catalog, cfg, onConfigChange, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(17,24,39,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        role="dialog" aria-modal="true" aria-label="Suggest from catalog settings"
        style={{
          background: "var(--surface)", borderRadius: 18, width: "100%", maxWidth: 480,
          border: "1px solid var(--hairline)",
          maxHeight: "88vh", overflowY: "auto", padding: 24,
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: "var(--accent-50)", display: "grid", placeItems: "center",
            }}>
              <Package size={20} style={{ color: "var(--accent-600)" }} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)" }}>Suggest from catalog</div>
              <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>Changes save instantly.</div>
            </div>
          </div>
          <button
            type="button" onClick={onClose} aria-label="Close"
            style={{
              border: "none", background: "transparent", cursor: "pointer",
              padding: 6, borderRadius: 8, color: "var(--ink-500)", lineHeight: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ marginTop: 18 }}>
          <label style={modalSectionLabel}>Catalog</label>
          <select
            value={catalog.id}
            // Switching catalog resets the questions — they belong to the
            // new catalog's filterable fields, not the old one's.
            onChange={(e) => onConfigChange({ catalog_id: e.target.value, questions: {} })}
            style={selectStyle}
          >
            {catalogs.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.itemCount} items)</option>
            ))}
          </select>
        </div>

        <div style={{ marginTop: 14 }}>
          <label style={modalSectionLabel}>Max cards shown</label>
          <select
            value={cfg.max_cards}
            onChange={(e) => onConfigChange({ max_cards: Number(e.target.value) })}
            style={selectStyle}
          >
            {MAX_CARD_OPTIONS.map((n) => <option key={n} value={n}>{n} cards</option>)}
          </select>
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={modalSectionLabel}>Qualifying questions</label>
          <div style={{ fontSize: 12, color: "var(--ink-400)", margin: "-2px 0 8px" }}>
            Derived from <strong style={{ color: "var(--ink-600)" }}>{catalog.templateLabel}</strong>{" "}
            template filterable fields — changes with your catalog.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {catalog.filterableFields.map((f) => {
              const t = CATALOG_TYPE_TINT[f.type] || CATALOG_TYPE_TINT.text;
              return (
                <div key={f.id} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "11px 12px", borderRadius: 11,
                  background: "var(--surface-sunk)", border: "1px solid var(--hairline)",
                }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>{f.name}</span>
                  <span style={{
                    padding: "2px 9px", borderRadius: 999, fontSize: 11, fontWeight: 700,
                    color: t.color, background: t.tint,
                  }}>
                    {f.type}
                  </span>
                  <span style={{ marginLeft: "auto" }}>
                    <AskSkipSegment
                      value={cfg.questions[f.id] || "ask"}
                      onChange={(m) => onConfigChange({ questions: { ...cfg.questions, [f.id]: m } })}
                    />
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <Button onClick={onClose} style={{ marginTop: 18, width: "100%", justifyContent: "center" }}>
          Done
        </Button>
      </div>
    </div>
  );
}

function SuggestCatalogCard({ tool, enabled, onToggle, config, onConfigChange }) {
  const meta = META[tool.key];
  const Icon = meta.icon;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [catalogs, setCatalogs] = useState(null);   // null = still loading

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await listCatalogs();
        if (!alive) return;
        setCatalogs(data.map((c) => ({
          id: c.id,
          name: c.name,
          itemCount: c.items.length,
          activeCount: c.items.filter((i) => i.active).length,
          templateLabel: (CATALOG_TEMPLATES[c.templateId] || CATALOG_TEMPLATES.custom).label,
          filterableFields: c.fields
            .filter((f) => f.filterable)
            .map((f) => ({ id: f.id, name: f.name, type: f.type })),
        })));
      } catch { if (alive) setCatalogs([]); }
    })();
    return () => { alive = false; };
  }, []);

  const cfg = {
    catalog_id: config?.catalog_id || null,
    max_cards: config?.max_cards || 3,
    questions: config?.questions || {},
  };
  const list = catalogs || [];
  const catalog = list.find((c) => c.id === cfg.catalog_id) || null;
  const hasCatalogs = list.length > 0;
  const configuredButMissing = !!cfg.catalog_id && catalogs !== null && !catalog;

  const asked = catalog
    ? catalog.filterableFields.filter((f) => (cfg.questions[f.id] || "ask") === "ask")
    : [];
  const summary = catalog
    ? `${catalog.name} · ${cfg.max_cards} cards${asked.length ? ` · asks ${asked.map((f) => f.name).join(", ")}` : ""}`
    : null;

  const openConfigure = () => {
    if (!hasCatalogs) { navigate("/catalog"); return; }
    // First configure (or healing a deleted catalog): preselect the first
    // catalog so the tool is usable the moment the user hits Done.
    if (!catalog) {
      onConfigChange({ catalog_id: list[0].id, max_cards: cfg.max_cards, questions: {} });
    }
    setOpen(true);
  };

  return (
    <div style={cardShell(enabled)}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <div style={iconChip(enabled)}>
          <Icon size={18} style={{ color: enabled ? "var(--accent-600)" : "var(--ink-500)" }} />
        </div>
        <Toggle checked={enabled} onChange={onToggle} aria-label={meta.label} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", marginTop: 14 }}>
        {meta.label}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5 }}>
        {meta.blurb}
      </div>

      {/* Status line */}
      {catalog && catalog.activeCount === 0 ? (
        <button
          type="button"
          onClick={() => navigate("/catalog")}
          style={{
            marginTop: 12, display: "flex", alignItems: "center", gap: 6,
            fontSize: 12.5, fontWeight: 600, color: "var(--amber)",
            border: "none", background: "transparent", padding: 0,
            cursor: "pointer", fontFamily: "inherit", textAlign: "left",
          }}
        >
          <AlertTriangle size={13} style={{ flexShrink: 0 }} />
          {catalog.itemCount === 0
            ? `"${catalog.name}" has no items — add or import some`
            : `"${catalog.name}" has no active items — everything is hidden`}
        </button>
      ) : catalog ? (
        <div style={{
          marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--hairline)",
          fontSize: 12.5, color: "var(--ink-500)", display: "flex", alignItems: "center", gap: 6,
        }}>
          <span aria-hidden="true" style={{
            width: 7, height: 7, borderRadius: "50%",
            background: "var(--green)", flexShrink: 0,
          }} />
          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {summary}
          </span>
        </div>
      ) : catalogs === null ? null : (
        <button
          type="button"
          onClick={openConfigure}
          style={{
            marginTop: 12, display: "flex", alignItems: "center", gap: 6,
            fontSize: 12.5, fontWeight: 600, color: "var(--amber)",
            border: "none", background: "transparent", padding: 0,
            cursor: "pointer", fontFamily: "inherit", textAlign: "left",
          }}
        >
          <AlertTriangle size={13} style={{ flexShrink: 0 }} />
          {!hasCatalogs
            ? "Create a catalog to activate"
            : configuredButMissing
              ? "Catalog was deleted — pick another"
              : "Pick a catalog in Configure"}
        </button>
      )}

      <div style={{ marginTop: "auto", paddingTop: 12 }}>
        <Button
          variant="secondary" size="sm" leftIcon={Settings2}
          onClick={openConfigure}
          style={{ width: "100%", justifyContent: "center" }}
        >
          Configure
        </Button>
      </div>

      {open && hasCatalogs && (
        <SuggestCatalogModal
          catalogs={list}
          catalog={catalog || list[0]}
          cfg={cfg}
          onConfigChange={onConfigChange}
          onClose={() => setOpen(false)}
        />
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
      background: "var(--accent-50)",
      border: "1px solid var(--accent-100)",
      borderRadius: 14, padding: 16,
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9, background: "var(--surface)",
          display: "grid", placeItems: "center",
        }}>
          <Icon size={18} style={{ color: "var(--accent-600)" }} />
        </div>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 5,
          padding: "4px 10px", borderRadius: 999,
          background: "var(--surface)", border: "1px solid var(--accent-100)",
          fontSize: 11.5, fontWeight: 700, color: "var(--accent-600)",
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
  const [channels, setChannels] = useState([]);
  const [crmConnected, setCrmConnected] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    form, loading: formLoading, saving, savedAt, error, set,
  } = useChatbotForm(chatbotId, {
    defaults: { enabled_tools: [], tool_config: {} },
    hydrate,
  });

  // Returning from the Google consent screen: the backend callback appends
  // ?calendar=connected|error. Toast once, then clean the param.
  useEffect(() => {
    const cal = searchParams.get("calendar");
    if (!cal) return;
    if (cal === "connected") toast.success("Google Calendar connected.");
    else toast.error("Google Calendar connection failed. Please try again.");
    const next = new URLSearchParams(searchParams);
    next.delete("calendar");
    setSearchParams(next, { replace: true });
    // Run once on mount — the param is consumed and removed immediately.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connections (google_calendar for the Schedule-meetings card).
  const refetchChannels = useCallback(async () => {
    if (!chatbotId) return;
    try {
      const d = await listChannels(chatbotId);
      setChannels(d?.channels || []);
    } catch { /* non-fatal — the card just shows "Connect" */ }
  }, [chatbotId]);

  useEffect(() => { refetchChannels(); }, [refetchChannels]);

  // Account-level CRM state — decides whether the capture modal offers the
  // "Push to LeadSquared" toggle. Non-fatal: on error the toggle just hides.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const d = await getIntegrations();
        if (alive) setCrmConnected(!!d?.leadsquared?.connected);
      } catch { /* ignore */ }
    })();
    return () => { alive = false; };
  }, []);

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

  const calendarConnection = useMemo(
    () => channels.find((c) => c.platform === "google_calendar") || null,
    [channels],
  );

  const handleToggle = (tool, next) => {
    const nextList = next
      ? Array.from(new Set([...form.enabled_tools, tool.key]))
      : form.enabled_tools.filter((k) => k !== tool.key);
    set("enabled_tools", nextList);
  };

  // Patch tool_config.book_meeting through the same autosave pipeline as
  // enabled_tools (defaults + server value + patch, hours deep-merged).
  const handleMeetingConfigChange = (patch) => {
    const current = {
      ...DEFAULT_MEETING_CONFIG,
      ...(form.tool_config?.book_meeting || {}),
    };
    const merged = { ...current, ...patch };
    if (patch.hours) merged.hours = { ...current.hours, ...patch.hours };
    set("tool_config", { ...(form.tool_config || {}), book_meeting: merged });
  };

  // Same pipeline for tool_config.capture_lead (fields deep-merged).
  const handleCaptureConfigChange = (patch) => {
    const current = resolveCaptureConfig(form.tool_config?.capture_lead);
    const merged = { ...current, ...patch };
    if (patch.fields) merged.fields = { ...current.fields, ...patch.fields };
    set("tool_config", { ...(form.tool_config || {}), capture_lead: merged });
  };

  // Same autosave pipeline for tool_config.suggest_from_catalog. Shallow
  // merge on purpose: the modal always sends `questions` as a full object,
  // and switching catalog_id must RESET questions, not merge them.
  const handleCatalogConfigChange = (patch) => {
    const current = form.tool_config?.suggest_from_catalog || {};
    set("tool_config", {
      ...(form.tool_config || {}),
      suggest_from_catalog: { ...current, ...patch },
    });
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
              tool.key === "book_meeting" ? (
                <ScheduleMeetingsCard
                  key={tool.key}
                  tool={tool}
                  enabled={enabledSet.has(tool.key)}
                  onToggle={(next) => handleToggle(tool, next)}
                  chatbotId={chatbotId}
                  connection={calendarConnection}
                  config={form.tool_config?.book_meeting}
                  onConfigChange={handleMeetingConfigChange}
                  onDisconnected={refetchChannels}
                />
              ) : tool.key === "suggest_from_catalog" ? (
                <SuggestCatalogCard
                  key={tool.key}
                  tool={tool}
                  enabled={enabledSet.has(tool.key)}
                  onToggle={(next) => handleToggle(tool, next)}
                  config={form.tool_config?.suggest_from_catalog}
                  onConfigChange={handleCatalogConfigChange}
                />
              ) : tool.key === "capture_lead" ? (
                <CaptureLeadCard
                  key={tool.key}
                  tool={tool}
                  enabled={enabledSet.has(tool.key)}
                  onToggle={(next) => handleToggle(tool, next)}
                  config={form.tool_config?.capture_lead}
                  crmConnected={crmConnected}
                  onConfigChange={handleCaptureConfigChange}
                />
              ) : (
                <ToolCard
                  key={tool.key}
                  tool={tool}
                  enabled={enabledSet.has(tool.key)}
                  onToggle={(next) => handleToggle(tool, next)}
                />
              )
            ))}
          </div>
        )}
      </TabBody>
    </>
  );
}
