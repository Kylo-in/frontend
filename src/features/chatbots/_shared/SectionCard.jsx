// src/features/chatbots/_shared/SectionCard.jsx
//
// Visual container for grouping related controls inside a tab. Replaces
// the ad-hoc divs each tab was rolling on its own.
//
//   <SectionCard title="Tone" description="How your bot sounds.">
//     <Slider .../>
//     <Personality .../>
//   </SectionCard>

import React from "react";

export default function SectionCard({
  title,
  description,
  actions,
  children,
  padding = "20px 22px",
  style,
}) {
  return (
    <section
      style={{
        background: "var(--surface)",
        border: "1px solid var(--hairline)",
        borderRadius: 12,
        marginBottom: 18,
        padding,
        ...style,
      }}
    >
      {(title || description || actions) && (
        <header
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
            marginBottom: title || description ? 14 : 0,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            {title && (
              <h2
                style={{
                  margin: 0,
                  fontSize: 14,
                  fontWeight: 700,
                  color: "var(--ink-900)",
                  letterSpacing: "-0.01em",
                }}
              >
                {title}
              </h2>
            )}
            {description && (
              <p
                style={{
                  margin: title ? "4px 0 0" : 0,
                  fontSize: 12.5,
                  color: "var(--ink-500)",
                  lineHeight: 1.5,
                }}
              >
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div style={{ flexShrink: 0, display: "flex", gap: 6 }}>
              {actions}
            </div>
          )}
        </header>
      )}
      {children}
    </section>
  );
}
