// src/pages/dashboard/create-chatbot/step1/Step1Website.jsx

import React, { useEffect, useCallback, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Globe, Upload, Lightbulb, ArrowRight,
  Trash2, CheckCircle2, FileText, Layers,
} from "lucide-react";
import { useChatbotErrorHandler } from "../../../../hooks/useChatbotErrorHandler";
import useWebsiteData from "./hooks/useWebsiteData";
import useCrawlPolling from "./hooks/useCrawlPolling";
import useTrainingJob from "./hooks/useTrainingJob";
import useWebsiteForm from "./hooks/useWebsiteForm";
import { tokens } from "../../../../tokens";

const primary = tokens.primary;

// ─────────────────────────────────────────────────────────────
// StatusBadge
// ─────────────────────────────────────────────────────────────
const STATUS_MAP = {
  indexed: { bg: "#ECFDF5", color: "#065F46", dot: "#10B981", label: "Indexed" },
  pending: { bg: "#FFF7ED", color: "#9A3412", dot: "#F97316", label: "Pending" },
  failed: { bg: "#FEF2F2", color: "#991B1B", dot: "#EF4444", label: "Failed" },
  crawling: { bg: "#EFF6FF", color: "#1E40AF", dot: "#3B82F6", label: "Crawling" },
  crawled: { bg: "#F0FDF4", color: "#166534", dot: "#22C55E", label: "Crawled" },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_MAP[(status || "pending").toLowerCase()] || STATUS_MAP.pending;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      fontSize: 10, fontWeight: 700, letterSpacing: "0.05em",
      padding: "3px 8px", borderRadius: 20,
      backgroundColor: cfg.bg, color: cfg.color,
    }}>
      <span style={{
        width: 5, height: 5, borderRadius: "50%",
        backgroundColor: cfg.dot, flexShrink: 0,
      }} />
      {cfg.label}
    </span>
  );
};

// ─────────────────────────────────────────────────────────────
// SectionCard — consistent card shell
// ─────────────────────────────────────────────────────────────
const SectionCard = ({ children, style = {}, animate = true }) => (
  <div style={{
    backgroundColor: "#fff",
    border: "1px solid #EAECF0",
    borderRadius: 14,
    overflow: "hidden",
    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
    animation: animate ? "fadeUp 300ms ease both" : undefined,
    ...style,
  }}>
    {children}
  </div>
);

// ─────────────────────────────────────────────────────────────
// RelevanceCard
// ─────────────────────────────────────────────────────────────
const RelevanceCard = ({ pagesCount, hasEmbeddings }) => {
  const score = pagesCount === 0 ? 0 : Math.min(70 + Math.round(pagesCount * 2.5), 98);
  const bars = [0.9, 0.65, 0.85, 0.4];

  return (
    <SectionCard style={{ padding: "18px 20px" }}>
      <p style={{
        fontSize: 10, fontWeight: 700, color: "#9CA3AF",
        letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 12px",
      }}>
        Knowledge Base
      </p>

      {pagesCount === 0 ? (
        <div style={{ textAlign: "center", padding: "12px 0" }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            backgroundColor: primary[50],
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 10px",
          }}>
            <Layers size={18} color={primary[400]} strokeWidth={2} />
          </div>
          <p style={{ fontSize: 12, color: "#9CA3AF", margin: 0, lineHeight: 1.6 }}>
            Add a website URL to start building your knowledge base.
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 4 }}>
            <span style={{
              fontSize: 40, fontWeight: 800, color: primary[600],
              lineHeight: 1, letterSpacing: "-1px",
            }}>
              {score}%
            </span>
            <span style={{ fontSize: 13, color: "#6B7280", fontWeight: 500 }}>Relevance</span>
          </div>

          <p style={{ fontSize: 12, color: "#6B7280", margin: "0 0 14px", lineHeight: 1.6 }}>
            {hasEmbeddings
              ? `${pagesCount} pages indexed and ready to answer questions.`
              : "Review and curate your pages before training."}
          </p>

          {/* Bar chart */}
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 28 }}>
            {bars.map((h, i) => (
              <div key={i} style={{
                flex: 1,
                height: `${h * 100}%`,
                borderRadius: 4,
                backgroundColor: hasEmbeddings ? "#10B981" : primary[500],
                opacity: 0.5 + h * 0.5,
                transition: "height 600ms ease, background-color 400ms ease",
              }} />
            ))}
          </div>
        </>
      )}
    </SectionCard>
  );
};

// ─────────────────────────────────────────────────────────────
// ArchitectTipCard
// ─────────────────────────────────────────────────────────────
const ArchitectTipCard = () => (
  <SectionCard style={{ padding: "14px 16px" }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
      <div style={{
        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
        background: `linear-gradient(135deg, ${primary[100]}, ${primary[200]})`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Lightbulb size={15} color={primary[600]} />
      </div>
      <div>
        <p style={{
          fontSize: 10, fontWeight: 700, color: primary[600],
          margin: "0 0 3px", letterSpacing: "0.08em", textTransform: "uppercase",
        }}>
          Architect Tip
        </p>
        <p style={{ fontSize: 12, color: "#6B7280", margin: 0, lineHeight: 1.6 }}>
          Using specific doc page URLs instead of root domains yields up to{" "}
          <strong style={{ color: "#374151" }}>40% higher accuracy</strong> in bot responses.
        </p>
      </div>
    </div>
  </SectionCard>
);

// ─────────────────────────────────────────────────────────────
// TrainedSummaryCard — replaces page list after training
// ─────────────────────────────────────────────────────────────
const TrainedSummaryCard = ({ crawledPages, embeddedPagesCount }) => (
  <SectionCard style={{ border: "1px solid #A7F3D0" }}>
    {/* Header */}
    <div style={{
      display: "flex", alignItems: "center", gap: 12,
      padding: "16px 20px", borderBottom: "1px solid #D1FAE5",
      backgroundColor: "#F0FDF4",
    }}>
      <div style={{
        width: 34, height: 34, borderRadius: 9, backgroundColor: "#10B981",
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        boxShadow: "0 2px 6px rgba(16,185,129,0.3)",
      }}>
        <CheckCircle2 size={17} color="#fff" strokeWidth={2.5} />
      </div>
      <div>
        <p style={{ fontSize: 14, fontWeight: 700, color: "#065F46", margin: 0 }}>
          Knowledge base trained
        </p>
        <p style={{ fontSize: 12, color: "#047857", margin: 0 }}>
          {embeddedPagesCount} page{embeddedPagesCount !== 1 ? "s" : ""} indexed and ready
        </p>
      </div>
    </div>

    {/* Page pills */}
    <div style={{ padding: "14px 20px" }}>
      <p style={{
        fontSize: 10, fontWeight: 700, color: "#9CA3AF",
        letterSpacing: "0.08em", textTransform: "uppercase", margin: "0 0 10px",
      }}>
        Indexed Pages
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {crawledPages.slice(0, 20).map((page, idx) => {
          const path = page.url?.replace(/^https?:\/\/[^/]+/, "") || `Page ${idx + 1}`;
          return (
            <span key={page.id || idx} style={{
              fontSize: 11, fontWeight: 500, color: "#047857",
              backgroundColor: "#DCFCE7",
              border: "1px solid #BBF7D0",
              borderRadius: 6, padding: "3px 10px",
              maxWidth: 200,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {path || "/"}
            </span>
          );
        })}
        {crawledPages.length > 20 && (
          <span style={{
            fontSize: 11, fontWeight: 700, color: "#065F46",
            backgroundColor: "#A7F3D0", border: "1px solid #6EE7B7",
            borderRadius: 6, padding: "3px 10px",
          }}>
            +{crawledPages.length - 20} more
          </span>
        )}
      </div>
    </div>
  </SectionCard>
);

// ─────────────────────────────────────────────────────────────
// PageGrid — shown during / after crawl, before training
// ─────────────────────────────────────────────────────────────
const PageGrid = ({ crawledPages, hasEmbeddings, isTraining, onDelete }) => (
  <SectionCard>
    {/* Header */}
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "13px 18px", borderBottom: "1px solid #F0F1F3",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <FileText size={14} color={primary[500]} strokeWidth={2} />
        <h3 style={{ fontSize: 13, fontWeight: 700, color: "#111827", margin: 0 }}>
          Discovered Pages
        </h3>
      </div>
      <span style={{
        fontSize: 11, fontWeight: 600,
        color: primary[600], backgroundColor: primary[50],
        border: `1px solid ${primary[100]}`,
        borderRadius: 20, padding: "2px 10px",
      }}>
        {crawledPages.length} page{crawledPages.length !== 1 ? "s" : ""}
      </span>
    </div>

    {/* Grid */}
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
      gap: 10,
      padding: "14px 16px",
    }}>
      {crawledPages.map((page, idx) => {
        const pageStatus = hasEmbeddings
          ? "indexed"
          : page.status?.toLowerCase() === "crawled"
            ? "pending"
            : page.status || "pending";

        const path = page.url?.replace(/^https?:\/\/[^/]+/, "") || `Page ${idx + 1}`;
        const date = page.created_at
          ? new Date(page.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })
          : null;

        return (
          <div
            key={page.id || idx}
            className="page-card"
            style={{
              position: "relative",
              backgroundColor: "#F9FAFB",
              border: "1px solid #F0F1F3",
              borderRadius: 10,
              padding: "11px 13px 10px",
              transition: "all 180ms ease",
              cursor: "default",
            }}
          >
            {/* URL path */}
            <p style={{
              fontSize: 12, fontWeight: 600, color: "#111827",
              margin: "0 0 3px",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              paddingRight: !isTraining && !hasEmbeddings ? 18 : 0,
            }}>
              {path || "/"}
            </p>

            {/* Date */}
            {date && (
              <p style={{ fontSize: 10, color: "#9CA3AF", margin: "0 0 8px" }}>
                {date}
              </p>
            )}

            <StatusBadge status={pageStatus} />

            {/* Delete btn — hover reveal */}
            {!isTraining && !hasEmbeddings && (
              <button
                className="del-btn"
                onClick={() => onDelete(page.id, page.url)}
                title="Remove page"
                style={{
                  position: "absolute", top: 8, right: 8,
                  background: "none", border: "none", cursor: "pointer",
                  padding: "3px", borderRadius: 5,
                  color: "#EF4444",
                  display: "flex", alignItems: "center",
                  opacity: 0,
                  transition: "opacity 150ms ease",
                }}
              >
                <Trash2 size={12} strokeWidth={2} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  </SectionCard>
);

// ─────────────────────────────────────────────────────────────
// Step1Website — main component
// ─────────────────────────────────────────────────────────────
export default function Step1Website({ onNext }) {
  const navigate = useNavigate();
  const { chatbotId } = useParams();
  const { handleError } = useChatbotErrorHandler();

  // ── Hooks ──────────────────────────────────────────────────
  const {
    crawledPages, categorizedPages,
    crawlStatus: pollCrawlStatus,
    loadingPages, isPollingActive,
    startPolling, stopPolling,
    setCrawledPages, setCategorizedPages,
    setCrawlStatus: setPollCrawlStatus,
  } = useCrawlPolling(chatbotId, false);

  const handleCrawlInProgress = useCallback(() => {
    if (!isPollingActive) startPolling();
  }, [isPollingActive, startPolling]);

  const {
    websiteData, loading,
    crawlStatus: initialCrawlStatus,
    hasEmbeddings, embeddedPagesCount, activeJobId,
    fetchWebsiteData, setHasEmbeddings,
    setCrawlStatus: setWebsiteCrawlStatus,
  } = useWebsiteData(chatbotId, handleCrawlInProgress, handleError);

  const crawlStatus = pollCrawlStatus || initialCrawlStatus;

  const {
    startTraining, isTraining,
    progress: trainingProgress,
    message: trainingMessage,
    lastError: trainingError,
    checkExistingJob,
  } = useTrainingJob(chatbotId, async () => {
    setHasEmbeddings(true);
    await fetchWebsiteData();
    if (onNext) setTimeout(() => onNext(), 1500);
  });

  const handleWebsiteSubmitted = useCallback(async () => {
    await fetchWebsiteData();
    startPolling();
    setCrawledPages([]);
    setCategorizedPages({});
    setPollCrawlStatus("pending");
    setWebsiteCrawlStatus("pending");
  }, [fetchWebsiteData, startPolling, setCrawledPages, setCategorizedPages, setPollCrawlStatus, setWebsiteCrawlStatus]);

  const {
    url, setUrl, error, setError,
    isValidUrl, isSubmitting,
    handleChange, handleSubmit,
  } = useWebsiteForm(chatbotId, websiteData, handleWebsiteSubmitted);

  const handleDeletePage = useCallback(async (pageId, pageUrl) => {
    if (!window.confirm(`Remove this page?\n\n${pageUrl}`)) return;
    try {
      const { deleteCrawledPage } = await import("../../../../api/chatbotAPI");
      await deleteCrawledPage(pageId);
      setCrawledPages((prev) => prev.filter((p) => p.id !== pageId));
    } catch (err) {
      if (!handleError(err)) setError("Failed to delete page. Please try again.");
    }
  }, [setCrawledPages, handleError, setError]);

  const handleNextStep = useCallback(() => {
    if (onNext) onNext();
    else navigate(`/chatbots/${chatbotId}/customize`);
  }, [onNext, navigate, chatbotId]);

  // ── Computed states ────────────────────────────────────────
  const isQueued = crawlStatus === "pending" && crawledPages.length === 0;
  const isActivelyCrawling = ["processing", "in_progress"].includes(crawlStatus);
  const isCrawling = isQueued || isActivelyCrawling;
  const isCrawlCompleted = crawlStatus === "completed";
  const hasCrawledPages = crawledPages?.length > 0;
  const canTrain = isCrawlCompleted && hasCrawledPages && !isTraining && !hasEmbeddings;
  const isAlreadyTrained = hasEmbeddings && isCrawlCompleted;
  const isInputDisabled = isSubmitting || isTraining || (websiteData && isCrawling);
  const isScanDisabled = isInputDisabled || !isValidUrl || !!websiteData;

  // Pages grid: only during/after crawl, and only before training
  const showPageGrid = (isCrawlCompleted || isActivelyCrawling) && hasCrawledPages && !hasEmbeddings;

  // ── Side effects ───────────────────────────────────────────
  useEffect(() => { if (trainingError) setError(trainingError); }, [trainingError, setError]);

  const hasCheckedRef = useRef(false);
  useEffect(() => {
    if (websiteData && !loading && !hasCheckedRef.current) {
      hasCheckedRef.current = true;
      const jobId = activeJobId || sessionStorage.getItem(`training_job_${chatbotId}`);
      if (jobId && !hasEmbeddings) checkExistingJob(jobId);
    }
  }, [websiteData, loading, activeJobId, hasEmbeddings, chatbotId, checkExistingJob]);

  useEffect(() => {
    return () => { if (isPollingActive) stopPolling(); };
  }, [isPollingActive, stopPolling]);

  // ── Render ─────────────────────────────────────────────────
  return (
    <div>
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0);    }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes shimmer {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(100%);  }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.5; }
        }

        .scan-btn:hover:not(:disabled)  { opacity: 0.88 !important; }
        .continue-btn:hover:not(:disabled) { filter: brightness(1.05); transform: translateY(-1px); }
        .train-btn:hover { background-color: ${primary[50]} !important; }

        .page-card:hover {
          background-color: #F3F4F6 !important;
          border-color: #E5E7EB !important;
          transform: translateY(-1px);
          box-shadow: 0 3px 10px rgba(0,0,0,0.07);
        }
        .page-card:hover .del-btn { opacity: 1 !important; }

        .upload-zone:hover {
          border-color: ${primary[300]} !important;
          background-color: ${primary[50]} !important;
        }
      `}</style>

      {/* ── Page heading ─────────────────────────────────────── */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{
          fontSize: 26, fontWeight: 800, color: "#0F172A",
          margin: "0 0 6px", letterSpacing: "-0.5px",
        }}>
          Knowledge Source
        </h1>
        <p style={{ fontSize: 14, color: "#64748B", margin: 0, lineHeight: 1.7 }}>
          Fuel your AI with intelligence. Provide URLs to scrape or upload documents
          to build a proprietary knowledge base.
        </p>
      </div>

      {/* ── Error banner ──────────────────────────────────────── */}
      {error && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          backgroundColor: "#FEF2F2", border: "1px solid #FECACA",
          borderRadius: 10, padding: "11px 16px",
          fontSize: 13, color: "#991B1B", marginBottom: 20,
          animation: "fadeUp 200ms ease both",
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: "50%",
            backgroundColor: "#EF4444", flexShrink: 0,
          }} />
          {error}
        </div>
      )}

      {/* ── Two-column layout ─────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 272px",
        gap: 20,
        alignItems: "start",
      }}>

        {/* ════ LEFT column ════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Website Indexing card */}
          <SectionCard>
            <div style={{ padding: "18px 20px" }}>

              {/* Card header */}
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  backgroundColor: hasEmbeddings ? "#ECFDF5" : primary[50],
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "background-color 400ms ease",
                  boxShadow: hasEmbeddings
                    ? "0 0 0 4px rgba(16,185,129,0.1)"
                    : `0 0 0 4px ${primary[50]}`,
                }}>
                  <Globe
                    size={18}
                    color={hasEmbeddings ? "#10B981" : primary[500]}
                    strokeWidth={2}
                    style={{ transition: "color 400ms ease" }}
                  />
                </div>
                <div>
                  <h3 style={{
                    fontSize: 15, fontWeight: 700, color: "#0F172A",
                    margin: 0, transition: "color 300ms ease",
                  }}>
                    {hasEmbeddings ? "Website Indexed" : "Website Indexing"}
                  </h3>
                  <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>
                    {hasEmbeddings
                      ? "Your website is synced and ready."
                      : "Sync with your live documentation or blog."}
                  </p>
                </div>
              </div>

              {/* URL input row */}
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ flex: 1, position: "relative" }}>
                  <input
                    type="url"
                    value={url}
                    onChange={handleChange}
                    disabled={isInputDisabled}
                    placeholder="https://example.com/docs"
                    style={{
                      width: "100%", boxSizing: "border-box",
                      padding: "10px 14px",
                      border: "1px solid #E2E8F0", borderRadius: 9,
                      fontSize: 14, color: "#374151",
                      backgroundColor: isInputDisabled ? "#F8FAFC" : "#fff",
                      outline: "none",
                      transition: "border-color 150ms ease, box-shadow 150ms ease",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = primary[400];
                      e.target.style.boxShadow = `0 0 0 3px ${primary[50]}, 0 1px 2px rgba(0,0,0,0.04)`;
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "#E2E8F0";
                      e.target.style.boxShadow = "0 1px 2px rgba(0,0,0,0.04)";
                    }}
                  />
                </div>

                <button
                  className="scan-btn"
                  onClick={handleSubmit}
                  disabled={isScanDisabled}
                  style={{
                    padding: "10px 22px",
                    borderRadius: 9,
                    border: "none",
                    backgroundColor: isScanDisabled ? "#E2E8F0" : primary[600],
                    color: isScanDisabled ? "#94A3B8" : "#fff",
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: isScanDisabled ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    whiteSpace: "nowrap",
                    boxShadow: isScanDisabled ? "none" : `0 2px 6px ${primary[200]}`,
                    transition: "opacity 150ms ease",
                  }}
                >
                  {isSubmitting || isCrawling ? (
                    <>
                      <div style={{
                        width: 13,
                        height: 13,
                        border: "2px solid rgba(255,255,255,0.35)",
                        borderTopColor: "#fff",
                        borderRadius: "50%",
                        animation: "spin 0.7s linear infinite",
                      }} />
                      {isSubmitting ? "Scanning…" : "Crawling…"}
                    </>
                  ) : "Scan"}
                </button>
              </div>
            </div>
          </SectionCard>

          {/* Crawling — waiting for first pages */}
          {isCrawling && !hasCrawledPages && (
            <SectionCard style={{ padding: "28px 20px", textAlign: "center" }}>
              <div style={{
                width: 36, height: 36, margin: "0 auto 14px",
                border: `3px solid ${primary[100]}`,
                borderTopColor: primary[500],
                borderRadius: "50%", animation: "spin 0.8s linear infinite",
              }} />
              <p style={{ fontSize: 14, fontWeight: 700, color: "#374151", margin: "0 0 4px" }}>
                {crawlStatus === "pending" ? "Queued for crawling…" : "Discovering pages…"}
              </p>
              <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>
                This usually takes 30–60 seconds.
              </p>
            </SectionCard>
          )}

          {/* Page grid — during/after crawl, before training */}
          {showPageGrid && (
            <div style={{ animation: "fadeUp 300ms ease both" }}>
              <PageGrid
                crawledPages={crawledPages}
                hasEmbeddings={hasEmbeddings}
                isTraining={isTraining}
                onDelete={handleDeletePage}
              />
            </div>
          )}

          {/* Training progress */}
          {isTraining && trainingProgress >= 0 && (
            <SectionCard style={{ padding: "18px 20px" }}>
              <div style={{
                display: "flex", justifyContent: "space-between",
                alignItems: "center", marginBottom: 10,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: "50%",
                    backgroundColor: primary[500],
                    animation: "pulse 1.5s ease-in-out infinite",
                  }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
                    {trainingMessage || "Training in progress…"}
                  </span>
                </div>
                <span style={{
                  fontSize: 13, fontWeight: 800, color: primary[600],
                  fontVariantNumeric: "tabular-nums",
                }}>
                  {trainingProgress}%
                </span>
              </div>

              {/* Track */}
              <div style={{
                height: 7, backgroundColor: "#F1F5F9",
                borderRadius: 99, overflow: "hidden",
              }}>
                <div style={{
                  height: "100%", width: `${trainingProgress}%`,
                  background: `linear-gradient(90deg, ${primary[400]}, ${primary[600]})`,
                  borderRadius: 99, transition: "width 500ms ease",
                  position: "relative", overflow: "hidden",
                }}>
                  <div style={{
                    position: "absolute", inset: 0,
                    background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)",
                    animation: "shimmer 2s infinite",
                  }} />
                </div>
              </div>

              <p style={{ fontSize: 11, color: "#94A3B8", margin: "8px 0 0" }}>
                Pages are locked during training. You can continue once complete.
              </p>
            </SectionCard>
          )}

          {/* Trained summary */}
          {isAlreadyTrained && !isTraining && (
            <div style={{ animation: "fadeUp 300ms ease both" }}>
              <TrainedSummaryCard
                crawledPages={crawledPages}
                embeddedPagesCount={embeddedPagesCount}
              />
            </div>
          )}

          {/* Upload Documents */}
          <div
            className="upload-zone"
            style={{
              border: "2px dashed #CBD5E1", borderRadius: 14,
              padding: "30px 20px", textAlign: "center",
              backgroundColor: "#FAFAFA", cursor: "pointer",
              transition: "border-color 200ms ease, background-color 200ms ease",
              animation: "fadeUp 380ms ease both",
            }}
          >
            <div style={{
              width: 46, height: 46, borderRadius: 12,
              backgroundColor: primary[50],
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 10px",
            }}>
              <Upload size={20} color={primary[500]} strokeWidth={2} />
            </div>
            <p style={{ fontSize: 14, fontWeight: 700, color: "#334155", margin: "0 0 3px" }}>
              Upload Documents
            </p>
            <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>
              PDF, DOCX, or TXT files. Max 50MB per file.
            </p>
          </div>
        </div>

        {/* ════ RIGHT column ════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <RelevanceCard
            pagesCount={crawledPages.length}
            hasEmbeddings={hasEmbeddings}
          />
          <ArchitectTipCard />
        </div>
      </div>

      {/* ── Footer actions ────────────────────────────────────── */}
      <div style={{
        display: "flex", justifyContent: "flex-end", alignItems: "center",
        gap: 10, marginTop: 28,
        paddingTop: 20, borderTop: "1px solid #F1F5F9",
      }}>
        {canTrain && (
          <button
            className="train-btn"
            onClick={startTraining}
            style={{
              padding: "10px 22px", borderRadius: 9,
              border: `1.5px solid ${primary[300]}`,
              backgroundColor: "transparent", color: primary[700],
              fontSize: 14, fontWeight: 600, cursor: "pointer",
              transition: "background-color 150ms ease",
            }}
          >
            Train Knowledge Base
          </button>
        )}

        <button
          className="continue-btn"
          onClick={handleNextStep}
          disabled={!isAlreadyTrained && !canTrain}
          style={{
            padding: "10px 26px", borderRadius: 9, border: "none",
            backgroundColor:
              !isAlreadyTrained && !canTrain ? "#E2E8F0" : primary[600],
            color: !isAlreadyTrained && !canTrain ? "#94A3B8" : "#fff",
            fontSize: 14, fontWeight: 700,
            cursor: !isAlreadyTrained && !canTrain ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", gap: 8,
            boxShadow:
              !isAlreadyTrained && !canTrain
                ? "none"
                : `0 2px 8px ${primary[200]}`,
            transition: "filter 150ms ease, transform 150ms ease",
          }}
        >
          Continue to {chatbotId ? "Customize" : "Behaviors"}
          <ArrowRight size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}