// ==========================================================
// File: src/pages/dashboard/create-chatbot/step1/components/ActionButtons.jsx
// Design system: Kylo UI v1.0
// ==========================================================
import React, { useState } from "react";
import { Loader2, Sparkles, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { tokens } from "../../../../../tokens";

export default function ActionButtons({
  websiteData,
  isAnyActionDisabled,
  isSubmitting,
  isCrawling,
  canTrain,
  isTraining,
  trainingProgress,
  onTrain,
  onSubmit,
  onNext,
}) {
  const navigate = useNavigate();

  return (
    <>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{
        width: "100%",
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 24,
      }}>

        {/* Back — Secondary button */}
        <SecondaryBtn
          onClick={() => navigate("/chatbots")}
          disabled={isAnyActionDisabled}
          tokens={tokens}
        >
          Back
        </SecondaryBtn>

        {/* Train or Add Website */}
        {canTrain ? (
          /* Train Model — Success-coloured primary button */
          <button
            onClick={onTrain}
            disabled={isTraining}
            style={{
              padding: "12px 24px",
              borderRadius: 12,
              fontWeight: 600,
              fontSize: "1rem",
              border: "none",
              cursor: isTraining ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              backgroundColor: isTraining ? `${tokens.success.DEFAULT}B3` : tokens.success.DEFAULT,
              color: "white",
              boxShadow: isTraining ? "none" : `0 2px 8px rgba(16,185,129,0.32)`,
              transition: "all 200ms ease-in-out",
            }}
          >
            {isTraining ? (
              <>
                <div style={{
                  width: 16, height: 16,
                  borderRadius: "50%",
                  border: "2px solid white",
                  borderTopColor: "transparent",
                  animation: "spin 0.8s linear infinite",
                }} />
                Training... {Math.round(trainingProgress)}%
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Train Model
              </>
            )}
          </button>
        ) : !websiteData && (
          /* Add Website — Primary button */
          <PrimaryBtn
            onClick={onSubmit}
            disabled={isSubmitting || isCrawling}
            tokens={tokens}
          >
            {isSubmitting ? (
              <>
                <div style={{
                  width: 16, height: 16,
                  borderRadius: "50%",
                  border: "2px solid white",
                  borderTopColor: "transparent",
                  animation: "spin 0.8s linear infinite",
                }} />
                Starting...
              </>
            ) : (
              <>Add Website →</>
            )}
          </PrimaryBtn>
        )}

        {/* Next / Skip — outlined primary (Tertiary variant) */}
        <OutlineBtn
          onClick={onNext}
          disabled={isAnyActionDisabled}
          tokens={tokens}
        >
          {websiteData ? "Next" : "Skip"}
          <ArrowRight size={16} />
        </OutlineBtn>

      </div>
    </>
  );
}

// ----------------------------
// Button sub-components
// ----------------------------

function PrimaryBtn({ children, onClick, disabled, tokens }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "12px 24px",
        borderRadius: 12,
        fontWeight: 600,
        fontSize: "1rem",
        border: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        backgroundColor: disabled
          ? tokens.neutral[200]
          : hovered ? tokens.primary[600] : tokens.primary[500],
        color: disabled ? tokens.neutral[400] : "white",
        boxShadow: disabled ? "none" : hovered ? tokens.shadow.lg : tokens.shadow.md,
        transform: hovered && !disabled ? "translateY(-2px)" : "none",
        transition: "all 200ms ease-in-out",
        opacity: disabled ? 0.7 : 1,
      }}
    >
      {children}
    </button>
  );
}

function SecondaryBtn({ children, onClick, disabled, tokens }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "12px 24px",
        borderRadius: 12,
        fontWeight: 600,
        fontSize: "1rem",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        backgroundColor: hovered && !disabled ? tokens.neutral[100] : "white",
        color: tokens.neutral[700],
        border: `1px solid ${hovered && !disabled ? tokens.neutral[300] : tokens.neutral[200]}`,
        boxShadow: tokens.shadow.sm,
        transition: "all 200ms ease-in-out",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  );
}

function OutlineBtn({ children, onClick, disabled, tokens }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "12px 24px",
        borderRadius: 12,
        fontWeight: 600,
        fontSize: "1rem",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        backgroundColor: hovered && !disabled ? tokens.primary[50] : "white",
        color: hovered && !disabled ? tokens.primary[600] : tokens.primary[500],
        border: `2px solid ${tokens.primary[500]}`,
        transition: "all 200ms ease-in-out",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  );
}