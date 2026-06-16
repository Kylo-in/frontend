// src/components/ui/KyloAtoms.jsx
// Small, reusable UI atoms: Sparkline, BotAvatar, StatusPill, fmt helper.
import React from "react";

// ── Sparkline (compact area chart) ────────────────────────────────────────────
export function Sparkline({ data, width = 84, height = 28, color = "var(--accent)" }) {
  if (!data || !data.length || Math.max(...data) === 0) {
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <line
          x1="0" y1={height - 2} x2={width} y2={height - 2}
          stroke="var(--ink-200)" strokeWidth="2"
          strokeDasharray="3 4" strokeLinecap="round"
        />
      </svg>
    );
  }
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const stepX = width / (data.length - 1);
  const pts = data.map((v, i) => [
    i * stepX,
    height - 4 - ((v - min) / range) * (height - 8),
  ]);
  const linePath = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  // Stable gradient id based on data fingerprint (avoids collision between cards)
  const gradId = "sg-" + Math.abs(data.reduce((a, v) => (a * 31 + v) | 0, 0)).toString(36);
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block" }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ── Bot avatar (gradient square with initials) ─────────────────────────────────
export function BotAvatar({ bot, size = 40 }) {
  const radius = size <= 28 ? 8 : 10;
  return (
    <div
      className="bot-avatar"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `linear-gradient(135deg, ${bot.palette.from}, ${bot.palette.to})`,
        fontSize: size <= 28 ? 11 : 14,
      }}
    >
      {bot.initials}
    </div>
  );
}

// ── Status pill ────────────────────────────────────────────────────────────────
export function StatusPill({ status }) {
  const cls = {
    live: "pill-live",
    training: "pill-training",
    draft: "pill-draft",
    paused: "pill-paused",
  }[status] || "pill-draft";
  const label = {
    live: "Live",
    training: "Training",
    draft: "Draft",
    paused: "Paused",
  }[status] || status;
  return (
    <span className={`pill ${cls}`}>
      <span className="dot" />
      {label}
    </span>
  );
}

// ── Number formatter ───────────────────────────────────────────────────────────
export function fmt(n) {
  if (n == null || n === 0) return "0";
  if (n < 1000) return String(n);
  if (n < 1_000_000)
    return (n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "") + "K";
  return (n / 1_000_000).toFixed(1) + "M";
}

// ── Palette set used to colour bot avatars ─────────────────────────────────────
export const BOT_PALETTES = [
  { from: "#1E7CFF", to: "#7C5CFF" },
  { from: "#10B981", to: "#059669" },
  { from: "#F59E0B", to: "#D97706" },
  { from: "#E5484D", to: "#C82626" },
  { from: "#7C5CFF", to: "#1E7CFF" },
  { from: "#06B6D4", to: "#0891B2" },
  { from: "#EC4899", to: "#BE185D" },
  { from: "#84CC16", to: "#4D7C0F" },
];

// ── Map a raw API chatbot → enriched card data ─────────────────────────────────
export function enrichBot(bot, idx) {
  const palette = BOT_PALETTES[idx % BOT_PALETTES.length];
  const words   = (bot.name || "").split(" ").filter(Boolean);
  const initials = words.slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
  // The list API has no explicit status enum — only `is_active`. Honour an
  // explicit status if one is ever sent, otherwise derive it: active → live,
  // inactive → paused. (No reliable "draft"/"training" signal exists yet.)
  const statusMap = { live: "live", training: "training", draft: "draft", paused: "paused", active: "live" };
  const status = statusMap[bot.status] || (bot.is_active === false ? "paused" : "live");

  // Deterministic sparkline seeded from bot id / index
  const seed = bot.id ? (typeof bot.id === "string" ? bot.id.charCodeAt(0) : bot.id) : idx + 1;
  const spark = Array.from({ length: 12 }, (_, i) =>
    Math.max(10, Math.round(((seed * (i + 1) * 137) % 180) + 40))
  );

  return {
    ...bot,
    initials,
    palette,
    status,
    spark,
    msgsMo:    bot.total_chats  || bot.chats || 0,
    resolved:  bot.resolved_rate != null ? bot.resolved_rate : null,
    csat:      bot.csat          != null ? bot.csat          : null,
    lastActive: bot.updated_at
      ? new Date(bot.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })
      : "—",
    channels:  bot.channels || [],
    descr:     bot.description || "AI-powered chatbot",
    // Human-readable category from the linked template (e.g. "real_estate").
    // Displayed with CSS capitalize; underscores/hyphens → spaces.
    type:      (bot.template?.category || "").replace(/[_-]+/g, " ").trim(),
  };
}
