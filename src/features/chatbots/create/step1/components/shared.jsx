// src/features/chatbots/create/step1/components/shared.jsx
// shared.jsx — primitives reused across Step1 sub-components
import React from "react";
import { tokens } from "@/tokens";

export const primary = tokens.primary;

// ── Shared card shell ────────────────────────────────────────
export const SectionCard = ({ children, style = {} }) => (
  <div style={{
    backgroundColor: "#fff",
    border: "1px solid #EAECF0",
    borderRadius: 14,
    overflow: "hidden",
    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
    animation: "fadeUp 300ms ease both",
    minWidth: 0,
    ...style,
  }}>
    {children}
  </div>
);

// ── Card header row ──────────────────────────────────────────
export const CardHeader = ({ icon: Icon, title, subtitle, iconBg, iconColor }) => (
  <div style={{
    display: "flex", alignItems: "center", gap: 12,
    padding: "18px 20px", borderBottom: "1px solid #F0F1F3",
  }}>
    <div style={{
      width: 38, height: 38, borderRadius: 10, flexShrink: 0,
      backgroundColor: iconBg || primary[50],
      display: "flex", alignItems: "center", justifyContent: "center",
      boxShadow: `0 0 0 4px ${iconBg || primary[50]}`,
    }}>
      <Icon size={17} color={iconColor || primary[500]} strokeWidth={2} />
    </div>
    <div style={{ minWidth: 0 }}>
      <h3 style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", margin: 0 }}>{title}</h3>
      <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>{subtitle}</p>
    </div>
  </div>
);

// ── Input base styles ────────────────────────────────────────
export const inputBase = {
  width: "100%", boxSizing: "border-box",
  border: "1px solid #E2E8F0", borderRadius: 9,
  fontSize: 14, color: "#374151",
  backgroundColor: "#fff", outline: "none",
  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
  transition: "border-color 150ms ease, box-shadow 150ms ease",
  fontFamily: "inherit",
};

export const focusStyle = (e) => {
  e.target.style.borderColor = primary[400];
  e.target.style.boxShadow   = `0 0 0 3px ${primary[50]}, 0 1px 2px rgba(0,0,0,0.04)`;
};

export const blurStyle = (e) => {
  e.target.style.borderColor = "#E2E8F0";
  e.target.style.boxShadow   = "0 1px 2px rgba(0,0,0,0.04)";
};

// ── Field label with optional hint ──────────────────────────
export const FieldLabel = ({ children, hint }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
    <label style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>{children}</label>
    {hint && <span style={{ fontSize: 11, color: "#9CA3AF" }}>{hint}</span>}
  </div>
);