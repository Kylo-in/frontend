// ==========================================================
// File: src/pages/dashboard/create-chatbot/step1/components/AlreadyTrainedCard.jsx
// Design system: Kylo UI v1.0
// ==========================================================
import React from "react";
import { CheckCircle2 } from "lucide-react";
import { tokens } from "../../../../../tokens";

export default function AlreadyTrainedCard({ embeddedPagesCount = 0 }) {
  return (
    <div style={{ width: "100%", marginTop: 16 }}>
      {/* Card — success semantic colours */}
      <div style={{
        backgroundColor: tokens.success.light,
        border: `1px solid ${tokens.success.DEFAULT}`,
        borderRadius: 8,
        padding: 16,
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <CheckCircle2 size={24} color={tokens.success.DEFAULT} style={{ flexShrink: 0 }} />

          <div style={{ flex: 1 }}>
            {/* H6 scale: 16px / 600 */}
            <h4 style={{
              fontSize: "1rem",
              fontWeight: 600,
              color: tokens.success.dark,
              margin: "0 0 4px",
              lineHeight: 1.5,
            }}>
              Model Already Trained
            </h4>

            {/* Body Small */}
            <p style={{
              fontSize: "0.875rem",
              color: tokens.success.dark,
              margin: 0,
              lineHeight: 1.6,
              opacity: 0.85,
            }}>
              Your chatbot has been trained on{" "}
              <strong style={{ fontWeight: 600, opacity: 1 }}>{embeddedPagesCount}</strong>{" "}
              pages. The embeddings are ready and your chatbot can answer questions.
              Proceed to the next step to configure your chatbot.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}