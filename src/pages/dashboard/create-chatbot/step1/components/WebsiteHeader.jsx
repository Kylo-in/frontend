// ==========================================================
// File: src/pages/dashboard/create-chatbot/step1/components/WebsiteHeader.jsx
// Design system: Kylo UI v1.0
// ==========================================================
import React from "react";
import { Globe } from "lucide-react";
import { tokens } from "../../../../../tokens";

export default function WebsiteHeader({ isConfigured }) {
  return (
    <div style={{
      width: "100%",
      display: "flex",
      flexDirection: isConfigured ? "row" : "column",
      alignItems: isConfigured ? "center" : "center",
      gap: isConfigured ? 12 : 0,
      textAlign: isConfigured ? "left" : "center",
      marginBottom: isConfigured ? 24 : 32,
      transition: "all 500ms ease-out",
    }}>
      {/* Icon container — primary-50 background per design system */}
      <div style={{
        flexShrink: 0,
        width:  isConfigured ? 48 : 80,
        height: isConfigured ? 48 : 80,
        borderRadius: 16,
        backgroundColor: tokens.primary[50],
        border: `1px solid ${tokens.primary[200]}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        // Elevation 1 shadow
        boxShadow: tokens.shadow.sm,
        marginBottom: isConfigured ? 0 : 16,
        transition: "all 500ms ease-out",
      }}>
        <Globe
          size={isConfigured ? 24 : 40}
          color={tokens.primary[500]}
          style={{ transition: "all 500ms ease-out" }}
        />
      </div>

      <div style={{ flex: isConfigured ? 1 : "unset" }}>
        {/* H3 scale when expanded: 1.875rem / 600 */}
        {!isConfigured && (
          <h2 style={{
            fontSize: "1.875rem",
            fontWeight: 600,
            color: tokens.neutral[800],
            letterSpacing: 0,
            lineHeight: 1.3,
            margin: "0 0 12px",
          }}>
            Manage Chatbot Website
          </h2>
        )}

        {/* Body Regular when expanded / Body Small+Medium when collapsed */}
        <p style={{
          fontSize: isConfigured ? "0.875rem" : "1rem",
          fontWeight: isConfigured ? 500 : 400,
          color: isConfigured ? tokens.neutral[700] : tokens.neutral[500],
          lineHeight: 1.6,
          margin: 0,
          maxWidth: isConfigured ? "none" : 360,
        }}>
          {isConfigured
            ? "Website connected — manage and update below."
            : "Add your website to let your chatbot learn from your content."}
        </p>
      </div>
    </div>
  );
}