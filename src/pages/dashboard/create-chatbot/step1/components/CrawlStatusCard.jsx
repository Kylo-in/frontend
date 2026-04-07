// ==========================================================
// File: src/pages/dashboard/create-chatbot/step1/components/CrawlStatusCard.jsx
// Design system: Kylo UI v1.0
// ==========================================================
import React from "react";
import { Globe } from "lucide-react";
import { tokens } from "../../../../../tokens";

export default function CrawlStatusCard({
  status = "pending",
  queuedMessage = "Your crawl job has been queued and will start shortly.",
}) {
  const isBusy = ["pending", "processing", "in_progress"].includes(status);

  return (
    <div style={{ width: "100%", marginTop: 16 }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Info card — primary-50 bg when busy, neutral-50 when idle */}
      <div style={{
        borderRadius: 8,
        padding: 16,
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        backgroundColor: isBusy ? tokens.primary[50] : tokens.neutral[50],
        border: `1px solid ${isBusy ? tokens.primary[200] : tokens.neutral[200]}`,
      }}>
        {/* Icon — spinning loader or globe */}
        <div style={{ flexShrink: 0 }}>
          {isBusy ? (
            <div style={{
              width: 24, height: 24,
              borderRadius: "50%",
              border: `3px solid ${tokens.primary[500]}`,
              borderTopColor: "transparent",
              animation: "spin 0.8s linear infinite",
            }} />
          ) : (
            <Globe size={24} color={tokens.neutral[500]} />
          )}
        </div>

        <div style={{ flex: 1 }}>
          {/* H6: 16px / 600 */}
          <h4 style={{
            fontSize: "1rem",
            fontWeight: 600,
            color: isBusy ? tokens.primary[700] : tokens.neutral[700],
            margin: "0 0 4px",
            lineHeight: 1.5,
          }}>
            {isBusy ? "Preparing to crawl your website" : "Crawl status"}
          </h4>

          {/* Body Small */}
          <p style={{
            fontSize: "0.875rem",
            color: isBusy ? tokens.primary[600] : tokens.neutral[500],
            margin: 0,
            lineHeight: 1.6,
          }}>
            {isBusy
              ? `${queuedMessage} Once started, you'll see pages appearing below in real-time.`
              : "Your crawl is idle. You can start or update a crawl by adding your website."}
          </p>
        </div>
      </div>
    </div>
  );
}