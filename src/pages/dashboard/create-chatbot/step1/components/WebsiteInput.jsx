// ==========================================================
// File: src/pages/dashboard/create-chatbot/step1/components/WebsiteInput.jsx
// Design system: Kylo UI v1.0
// ==========================================================
import React, { useState } from "react";
import { Check, AlertCircle } from "lucide-react";
import { tokens } from "../../../../../tokens";

export default function WebsiteInput({
  url,
  setUrl,
  onChange,
  isValidUrl,
  loading,
  error,
  disabled,
}) {
  const [focused, setFocused] = useState(false);

  const handleChange = (e) => {
    onChange ? onChange(e) : setUrl(e.target.value);
  };

  // Determine border + background state
  // Priority: error > valid > focused > default
  const borderColor = error
    ? tokens.error.DEFAULT
    : isValidUrl
    ? tokens.success.DEFAULT
    : focused
    ? tokens.primary[500]
    : tokens.neutral[300];

  const backgroundColor = error
    ? tokens.error.light
    : isValidUrl
    ? tokens.success.light
    : focused
    ? tokens.primary[50]
    : "white";

  const focusRingColor = error
    ? `rgba(239,68,68,0.10)`
    : isValidUrl
    ? `rgba(16,185,129,0.10)`
    : `rgba(13,127,255,0.10)`;

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Input wrapper */}
      <div style={{ position: "relative" }}>
        <input
          type="text"
          placeholder="Enter your website URL (e.g., example.com)"
          value={url}
          onChange={handleChange}
          disabled={disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "12px 48px 12px 16px",   // right room for icon
            borderRadius: 8,                    // form input: 8px per design system
            border: `1px solid ${borderColor}`,
            backgroundColor,
            fontSize: "1rem",                  // Input: 16px / Regular
            fontWeight: 400,
            color: tokens.neutral[800],
            lineHeight: 1.5,
            outline: "none",
            cursor: disabled ? "not-allowed" : "text",
            opacity: disabled ? 0.6 : 1,
            // Focus ring — 3px offset ring per design system
            boxShadow: focused ? `0 0 0 3px ${focusRingColor}` : tokens.shadow.sm,
            transition: "all 200ms ease",
          }}
        />

        {/* Right-side status icon */}
        <div style={{
          position: "absolute",
          right: 12,
          top: "50%",
          transform: "translateY(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          pointerEvents: "none",
        }}>
          {isValidUrl && !disabled && (
            <div style={{
              backgroundColor: tokens.success.DEFAULT,
              borderRadius: "50%",
              padding: 3,
              display: "flex",
            }}>
              <Check size={12} color="white" />
            </div>
          )}
          {loading && (
            <div style={{
              width: 18, height: 18,
              borderRadius: "50%",
              border: `3px solid ${tokens.primary[500]}`,
              borderTopColor: "transparent",
              animation: "spin 0.8s linear infinite",
            }} />
          )}
          {error && <AlertCircle size={18} color={tokens.error.DEFAULT} />}
        </div>
      </div>

      {/* Error message — error semantic card */}
      {error && (
        <div style={{
          marginTop: 12,
          backgroundColor: tokens.error.light,
          border: `1px solid rgba(239,68,68,0.3)`,
          borderRadius: 8,
          padding: "12px 12px",
          display: "flex",
          alignItems: "flex-start",
          gap: 8,
        }}>
          <AlertCircle size={16} color={tokens.error.DEFAULT} style={{ flexShrink: 0, marginTop: 1 }} />
          {/* Body Small */}
          <p style={{
            fontSize: "0.875rem",
            color: tokens.error.dark,
            margin: 0,
            lineHeight: 1.6,
            flex: 1,
            minWidth: 0,
            wordBreak: "break-word",
          }}>
            {error}
          </p>
        </div>
      )}
    </div>
  );
}