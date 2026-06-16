// src/features/chatbots/create/CrawlingProgress.jsx
// ==========================================================
// File: src/pages/chatbot/CrawlingProgress.jsx
// Design system: Kylo UI v1.0
// ==========================================================
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Globe, CheckCircle, XCircle, Loader2, FileText } from "lucide-react";
import { getKnowledgeSourceProgress, getCrawledPages } from "@/services/chatbotService";
import { tokens } from "@/tokens";

export default function CrawlingProgress() {
  const { chatbotId, sourceId } = useParams();
  const navigate = useNavigate();

  const [progress, setProgress] = useState(null);
  const [pages, setPages]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const data = await getKnowledgeSourceProgress(sourceId);
        setProgress(data);
        if (data.is_indexed && !data.is_processing) clearInterval(intervalId);
      } catch (err) {
        console.error("❌ Failed to fetch progress:", err);
        setError("Failed to load crawling progress");
      } finally {
        setLoading(false);
      }
    };

    const fetchPages = async () => {
      try {
        const data = await getCrawledPages(sourceId);
        setPages(data);
      } catch (err) {
        console.error("❌ Failed to fetch crawled pages:", err);
      }
    };

    fetchProgress();
    fetchPages();

    const intervalId = setInterval(() => {
      fetchProgress();
      fetchPages();
    }, 2000);

    return () => clearInterval(intervalId);
  }, [sourceId]);

  // ----------------------------
  // 🌀 Loading State
  // ----------------------------
  if (loading) {
    return (
      <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{
          width: 32, height: 32,
          borderRadius: "50%",
          border: `4px solid ${tokens.primary[500]}`,
          borderRightColor: "transparent",
          animation: "spin 0.8s linear infinite",
        }} />
      </div>
    );
  }

  // ----------------------------
  // ❌ Error State
  // ----------------------------
  if (error) {
    return (
      <div style={{
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        height: "100vh", gap: 12,
      }}>
        <XCircle size={48} color={tokens.error.DEFAULT} />
        <p style={{ color: tokens.error.dark, fontSize: "0.875rem" }}>{error}</p>
        {/* Primary button — design system spec */}
        <button
          onClick={() => navigate(`/chatbots/${chatbotId}`)}
          style={{
            padding: "12px 24px",
            backgroundColor: tokens.primary[500],
            color: "white",
            border: "none",
            borderRadius: 12,
            fontWeight: 600,
            fontSize: "1rem",
            cursor: "pointer",
            boxShadow: tokens.shadow.md,
            transition: "all 200ms ease-in-out",
          }}
          onMouseEnter={e => {
            e.currentTarget.style.backgroundColor = tokens.primary[600];
            e.currentTarget.style.boxShadow = tokens.shadow.lg;
            e.currentTarget.style.transform = "translateY(-2px)";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.backgroundColor = tokens.primary[500];
            e.currentTarget.style.boxShadow = tokens.shadow.md;
            e.currentTarget.style.transform = "none";
          }}
        >
          Back to Chatbot
        </button>
      </div>
    );
  }

  const isComplete = progress?.is_indexed && !progress?.is_processing;
  const pct = progress?.progress_percentage || 0;

  // ----------------------------
  // 💻 Main Render
  // ----------------------------
  return (
    <div style={{ width: "100%", maxWidth: 1024, margin: "0 auto", padding: "24px 40px" }}>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
      `}</style>

      {/* === Header === */}
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        {/* Icon badge — primary-100 bg per design system */}
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 56, height: 56,
          borderRadius: 16,
          backgroundColor: tokens.primary[100],
          marginBottom: 12,
        }}>
          <Globe size={28} color={tokens.primary[500]} />
        </div>

        {/* H2 type scale: 2.25rem / 700 */}
        <h1 style={{
          fontSize: "2.25rem",
          fontWeight: 700,
          color: tokens.neutral[800],
          letterSpacing: "-0.01em",
          lineHeight: 1.25,
          margin: "0 0 4px",
        }}>
          {isComplete ? "Crawling Complete!" : "Crawling Website..."}
        </h1>

        {/* Body Small */}
        <p style={{ fontSize: "0.875rem", color: tokens.neutral[500], margin: 0 }}>
          {progress?.title || "Processing your website"}
        </p>
      </div>

      {/* === Progress Card === */}
      <div style={{
        backgroundColor: "white",
        borderRadius: 12,
        border: `1px solid ${tokens.neutral[200]}`,
        boxShadow: tokens.shadow.sm,
        padding: 24,
        marginBottom: 24,
      }}>
        {/* Label row */}
        <div style={{
          display: "flex", justifyContent: "space-between",
          alignItems: "center", marginBottom: 12,
        }}>
          {/* Body Small / Medium */}
          <span style={{ fontSize: "0.875rem", fontWeight: 500, color: tokens.neutral[700] }}>
            Progress
          </span>
          {/* Semibold primary */}
          <span style={{ fontSize: "0.875rem", fontWeight: 600, color: tokens.primary[500] }}>
            {pct}%
          </span>
        </div>

        {/* Track */}
        <div style={{
          width: "100%", height: 12,
          backgroundColor: tokens.neutral[200],
          borderRadius: 999, overflow: "hidden",
        }}>
          <div style={{
            height: "100%",
            width: `${pct}%`,
            borderRadius: 999,
            background: isComplete
              ? `linear-gradient(to right, ${tokens.success.DEFAULT}, #059669)`
              : `linear-gradient(to right, ${tokens.primary[500]}, ${tokens.primary[400]})`,
            transition: "width 500ms ease-in-out",
            position: "relative", overflow: "hidden",
          }}>
            {/* Shimmer overlay */}
            {!isComplete && (
              <div style={{
                position: "absolute", inset: 0,
                background: "linear-gradient(to right, transparent, rgba(255,255,255,0.3), transparent)",
                animation: "shimmer 2s infinite",
              }} />
            )}
          </div>
        </div>

        {/* Caption */}
        <p style={{ fontSize: "0.75rem", color: tokens.neutral[400], marginTop: 8, letterSpacing: "0.02em" }}>
          {isComplete ? "All pages crawled successfully" : "Discovering and crawling pages..."}
        </p>
      </div>

      {/* === Crawled Pages Card === */}
      <div style={{
        backgroundColor: "white",
        borderRadius: 12,
        border: `1px solid ${tokens.neutral[200]}`,
        boxShadow: tokens.shadow.sm,
        padding: 24,
      }}>
        {/* H4 scale: 1.5rem / 600 */}
        <h2 style={{
          fontSize: "1.5rem",
          fontWeight: 600,
          color: tokens.neutral[800],
          marginBottom: 16,
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <FileText size={20} color={tokens.primary[500]} />
          Crawled Pages ({pages.length})
        </h2>

        {pages.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0" }}>
            <div style={{
              width: 24, height: 24,
              borderRadius: "50%",
              border: `3px solid ${tokens.primary[500]}`,
              borderRightColor: "transparent",
              animation: "spin 0.8s linear infinite",
              margin: "0 auto 8px",
            }} />
            <p style={{ fontSize: "0.875rem", color: tokens.neutral[500] }}>
              Discovering pages...
            </p>
          </div>
        ) : (
          <div style={{ maxHeight: 384, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
            {pages.map((page) => (
              <PageRow key={page.id} page={page} tokens={tokens} />
            ))}
          </div>
        )}
      </div>

      {/* === Action Buttons === */}
      <div style={{
        display: "flex", justifyContent: "center",
        gap: 16, marginTop: 32,
      }}>
        {isComplete ? (
          <>
            {/* Secondary button */}
            <ActionBtn
              onClick={() => navigate("/chatbots")}
              variant="secondary"
              tokens={tokens}
            >
              Back to Chatbots
            </ActionBtn>
            {/* Primary button */}
            <ActionBtn
              onClick={() => navigate(`/chatbots/${chatbotId}`)}
              variant="primary"
              tokens={tokens}
            >
              Go to Chatbot →
            </ActionBtn>
          </>
        ) : (
          /* Disabled button */
          <button
            disabled
            style={{
              padding: "12px 32px",
              backgroundColor: tokens.neutral[200],
              color: tokens.neutral[400],
              borderRadius: 12,
              fontWeight: 600,
              fontSize: "1rem",
              border: "none",
              cursor: "not-allowed",
            }}
          >
            Please wait...
          </button>
        )}
      </div>
    </div>
  );
}

// ----------------------------
// Sub-components
// ----------------------------
function PageRow({ page, tokens }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex", alignItems: "flex-start", gap: 12,
        padding: 12,
        borderRadius: 8,
        border: `1px solid ${tokens.neutral[200]}`,
        backgroundColor: hovered ? tokens.neutral[50] : "white",
        transition: "background-color 200ms ease",
      }}
    >
      <CheckCircle size={20} color={tokens.success.DEFAULT} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{
          fontSize: "0.875rem", fontWeight: 500,
          color: tokens.neutral[800],
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          margin: 0,
        }}>
          {page.title || "Untitled Page"}
        </p>
        <p style={{
          fontSize: "0.75rem", color: tokens.neutral[500],
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          margin: "2px 0 0",
        }}>
          {page.url}
        </p>
        {/* Caption */}
        <p style={{ fontSize: "0.75rem", color: tokens.neutral[400], margin: "4px 0 0", letterSpacing: "0.02em" }}>
          {page.word_count} words &bull; Depth {page.depth}
        </p>
      </div>
    </div>
  );
}

function ActionBtn({ children, onClick, variant = "primary", tokens }) {
  const [hovered, setHovered] = useState(false);
  const isPrimary = variant === "primary";

  const base = {
    padding: "12px 32px",
    borderRadius: 12,
    fontWeight: 600,
    fontSize: "1rem",
    cursor: "pointer",
    border: "none",
    transition: "all 200ms ease-in-out",
  };

  const styles = isPrimary
    ? {
        ...base,
        backgroundColor: hovered ? tokens.primary[600] : tokens.primary[500],
        color: "white",
        boxShadow: hovered ? tokens.shadow.lg : tokens.shadow.md,
        transform: hovered ? "translateY(-2px)" : "none",
      }
    : {
        ...base,
        backgroundColor: hovered ? tokens.neutral[100] : "white",
        color: tokens.neutral[700],
        border: `1px solid ${hovered ? tokens.neutral[300] : tokens.neutral[200]}`,
        boxShadow: tokens.shadow.sm,
      };

  return (
    <button
      onClick={onClick}
      style={styles}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
    </button>
  );
}