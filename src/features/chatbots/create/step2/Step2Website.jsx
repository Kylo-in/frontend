// src/features/chatbots/create/step2/Step2Website.jsx
// ==========================================================
// Step2Website — unified discover → select → build flow.
// ==========================================================
import React, { useMemo } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import {
  Globe, Lightbulb, ArrowRight, CheckCircle2,
  Layers, FileText, Search, ListChecks,
} from "lucide-react";
import useChatbotBuild from "./hooks/useChatbotBuild";
import { tokens } from "@/tokens";

const primary = tokens.primary;

// ──────────────────────────────────────────────────────────
// PRESENTATION HELPERS
// ──────────────────────────────────────────────────────────
const SectionCard = ({ children, style = {}, animate = true }) => (
  <div
    style={{
      backgroundColor: "#fff",
      border: "1px solid #EAECF0",
      borderRadius: 14,
      overflow: "hidden",
      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      animation: animate ? "fadeUp 300ms ease both" : undefined,
      ...style,
    }}
  >
    {children}
  </div>
);

const Spinner = ({ size = 13, color = "#fff", border = "rgba(255,255,255,0.35)" }) => (
  <div
    style={{
      width: size,
      height: size,
      border: `2px solid ${border}`,
      borderTopColor: color,
      borderRadius: "50%",
      animation: "spin 0.7s linear infinite",
    }}
  />
);

// Honest selection summary. We used to render a fake "Relevance %" here —
// it was literally `70 + selectedCount × 2.5`, a number with no meaning that
// looked like a real ML score. Replaced with the actual count + a progress
// bar (selected ÷ total). No fake precision.
const RelevanceCard = ({ pagesCount, selectedCount, isDone }) => {
  const pct = pagesCount === 0 ? 0 : Math.round((selectedCount / pagesCount) * 100);
  return (
    <SectionCard style={{ padding: "18px 20px" }}>
      <p
        style={{
          fontSize: 10, fontWeight: 700, color: "#9CA3AF",
          letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 12px",
        }}
      >
        Knowledge Base
      </p>
      {pagesCount === 0 ? (
        <div style={{ textAlign: "center", padding: "12px 0" }}>
          <div
            style={{
              width: 40, height: 40, borderRadius: 10,
              backgroundColor: primary[50],
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 10px",
            }}
          >
            <Layers size={18} color={primary[400]} strokeWidth={2} />
          </div>
          <p style={{ fontSize: 12, color: "#9CA3AF", margin: 0, lineHeight: 1.6 }}>
            Enter a URL to start.
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 6 }}>
            <span style={{
              fontSize: 36, fontWeight: 800,
              color: isDone ? "#10B981" : primary[600],
              lineHeight: 1, letterSpacing: "-1px",
              fontVariantNumeric: "tabular-nums",
            }}>
              {selectedCount}
            </span>
            <span style={{ fontSize: 13, color: "#6B7280", fontWeight: 500 }}>
              of {pagesCount} {pagesCount === 1 ? "page" : "pages"}
            </span>
          </div>
          <p style={{ fontSize: 12, color: "#6B7280", margin: "0 0 12px", lineHeight: 1.6 }}>
            {isDone
              ? `Indexed and ready to answer questions.`
              : `Will be crawled and indexed when you click Build.`}
          </p>
          <div style={{
            height: 6, borderRadius: 99, background: "#F1F5F9", overflow: "hidden",
          }}>
            <div style={{
              width: `${pct}%`, height: "100%",
              background: isDone
                ? "#10B981"
                : `linear-gradient(90deg, ${primary[400]}, ${primary[600]})`,
              borderRadius: 99,
              transition: "width 400ms ease, background-color 400ms ease",
            }} />
          </div>
          <p style={{
            fontSize: 11, color: "#9CA3AF", margin: "6px 0 0",
            fontVariantNumeric: "tabular-nums",
          }}>
            {pct}% selected
          </p>
        </>
      )}
    </SectionCard>
  );
};

const ArchitectTipCard = () => (
  <SectionCard style={{ padding: "14px 16px" }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
      <div
        style={{
          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
          background: `linear-gradient(135deg, ${primary[100]}, ${primary[200]})`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >
        <Lightbulb size={15} color={primary[600]} />
      </div>
      <div>
        <p
          style={{
            fontSize: 10, fontWeight: 700, color: primary[600],
            margin: "0 0 3px", letterSpacing: "0.08em", textTransform: "uppercase",
          }}
        >
          Architect Tip
        </p>
        <p style={{ fontSize: 12, color: "#6B7280", margin: 0, lineHeight: 1.6 }}>
          Deselect pages with no real content (login, cart, privacy) before
          building — fewer junk chunks means sharper answers.
        </p>
      </div>
    </div>
  </SectionCard>
);

// ──────────────────────────────────────────────────────────
// PAGE LIST WITH CHECKBOXES
// ──────────────────────────────────────────────────────────
const DiscoveredPageRow = ({ item, isSelected, onToggle, disabled }) => {
  const path = item.url.replace(/^https?:\/\/[^/]+/, "") || "/";
  return (
    <label
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 14px",
        borderBottom: "1px solid #F1F5F9",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.7 : 1,
        backgroundColor: isSelected ? primary[50] : "transparent",
        transition: "background-color 120ms ease",
      }}
    >
      <input
        type="checkbox"
        checked={isSelected}
        onChange={() => onToggle(item.url)}
        disabled={disabled}
        style={{
          width: 15, height: 15, accentColor: primary[600], cursor: "inherit",
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: 13, fontWeight: 600, color: "#0F172A",
            margin: 0, overflow: "hidden", textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={item.url}
        >
          {path}
        </p>
        {item.is_junk && (
          <p
            style={{
              fontSize: 10, color: "#B45309", margin: "2px 0 0",
              fontWeight: 600, letterSpacing: "0.02em",
            }}
          >
            ⚠ Likely low-value: {item.reason}
          </p>
        )}
      </div>
    </label>
  );
};

const DiscoveryList = ({
  discovered, selected, toggle, selectAll, selectNone, selectNonJunk,
  disabled, remaining = null, overCap = false, approx = false,
}) => (
  <SectionCard>
    <div
      style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "13px 18px", borderBottom: "1px solid #F0F1F3",
        flexWrap: "wrap", gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <ListChecks size={14} color={primary[500]} strokeWidth={2} />
        <h3 style={{ fontSize: 13, fontWeight: 700, color: "#111827", margin: 0 }}>
          Discovered Pages
        </h3>
        <span
          style={{
            fontSize: 11, fontWeight: 600, color: primary[600],
            backgroundColor: primary[50], border: `1px solid ${primary[100]}`,
            borderRadius: 20, padding: "2px 10px",
          }}
        >
          {selected.size} / {discovered.length} selected
        </span>
        {remaining != null && (
          <span
            style={{
              fontSize: 11, fontWeight: 600,
              color: overCap ? "#B42318" : "#0369A1",
              backgroundColor: overCap ? "#FEF3F2" : "#F0F9FF",
              border: `1px solid ${overCap ? "#FECDCA" : "#BAE6FD"}`,
              borderRadius: 20, padding: "2px 10px",
            }}
            title="Only the pages you select are indexed, up to your plan's limit."
          >
            {overCap
              ? `Plan allows ${approx ? "~" : ""}${remaining} — deselect ${selected.size - remaining}`
              : `Plan allows ${approx ? "~" : ""}${remaining}`}
          </span>
        )}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <button onClick={selectNonJunk} disabled={disabled} style={miniBtnStyle}>
          Smart pick
        </button>
        <button onClick={selectAll} disabled={disabled} style={miniBtnStyle}>
          All
        </button>
        <button onClick={selectNone} disabled={disabled} style={miniBtnStyle}>
          None
        </button>
      </div>
    </div>
    <div style={{ maxHeight: 380, overflowY: "auto" }}>
      {discovered.map((item) => (
        <DiscoveredPageRow
          key={item.url}
          item={item}
          isSelected={selected.has(item.url)}
          onToggle={toggle}
          disabled={disabled}
        />
      ))}
    </div>
  </SectionCard>
);

const miniBtnStyle = {
  padding: "5px 10px",
  borderRadius: 6,
  border: "1px solid #E2E8F0",
  backgroundColor: "#fff",
  color: "#475569",
  fontSize: 11,
  fontWeight: 600,
  cursor: "pointer",
};

// ──────────────────────────────────────────────────────────
// MAIN COMPONENT
// ──────────────────────────────────────────────────────────
export default function Step2Website() {
  const navigate = useNavigate();
  const { chatbotId } = useParams();
  const { onNext } = useOutletContext() || {};

  const build = useChatbotBuild(chatbotId, () => {
    // When the build completes, advance after a short pause.
    if (onNext) setTimeout(onNext, 1200);
  });

  const {
    state, STATES,
    url, setUrl,
    discovered, selected,
    progress, message, error,
    pageLimit, remaining, overCap,
    discover, build: startBuild, reset,
    toggleUrl, selectAll, selectNone, selectNonJunk,
  } = build;

  const isDiscovering = state === STATES.DISCOVERING;
  const isSelecting   = state === STATES.SELECTING;
  const isBuilding    = state === STATES.BUILDING;
  const isDone        = state === STATES.DONE;
  const isFailed      = state === STATES.FAILED;

  const isValidUrl = useMemo(() => {
    try {
      const u = url.startsWith("http") ? url : `https://${url}`;
      const p = new URL(u);
      return !!p.hostname && p.hostname.includes(".");
    } catch {
      return false;
    }
  }, [url]);

  const scanDisabled = isDiscovering || isBuilding || !isValidUrl;
  // Block build when nothing is selected OR the selection exceeds the plan cap
  // (the chip in DiscoveryList tells the user how many to deselect).
  const buildDisabled = isBuilding || selected.size === 0 || overCap;
  const inputDisabled = isDiscovering || isBuilding;

  const handleNextStep = () => {
    if (onNext) onNext();
    else navigate(`/chatbots/${chatbotId}/embed`);
  };

  return (
    <div>
      <style>{`
        @keyframes fadeUp  { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin    { to{transform:rotate(360deg)} }
        @keyframes shimmer { 0%{transform:translateX(-100%)} 100%{transform:translateX(100%)} }
        @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .scan-btn:hover:not(:disabled)     { opacity:0.88 !important; }
        .build-btn:hover:not(:disabled)    { filter:brightness(1.05); transform:translateY(-1px); }
        .continue-btn:hover:not(:disabled) { filter:brightness(1.05); transform:translateY(-1px); }
        .step2-grid { display:grid; grid-template-columns: minmax(0, 1fr) 272px; gap:20px; align-items:start; }
        @media (max-width: 960px) { .step2-grid { grid-template-columns: minmax(0, 1fr); } }
      `}</style>

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0F172A", margin: "0 0 6px", letterSpacing: "-0.5px" }}>
          Knowledge Source
        </h1>
        <p style={{ fontSize: 14, color: "#64748B", margin: 0, lineHeight: 1.7 }}>
          Point at your site. Pick the pages worth indexing. Build.
        </p>
      </div>

      {error && (
        <div
          style={{
            display: "flex", alignItems: "center", gap: 10,
            backgroundColor: "#FEF2F2", border: "1px solid #FECACA",
            borderRadius: 10, padding: "11px 16px",
            fontSize: 13, color: "#991B1B", marginBottom: 20,
            animation: "fadeUp 200ms ease both",
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#EF4444", flexShrink: 0 }} />
          {error}
          {isFailed && (
            <button
              onClick={reset}
              style={{
                marginLeft: "auto",
                padding: "4px 10px", border: "1px solid #FCA5A5",
                borderRadius: 6, background: "#fff", color: "#991B1B",
                fontWeight: 600, fontSize: 12, cursor: "pointer",
              }}
            >
              Start over
            </button>
          )}
        </div>
      )}

      <div className="step2-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          {/* INPUT CARD */}
          <SectionCard>
            <div style={{ padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                <div
                  style={{
                    width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                    backgroundColor: isDone ? "#ECFDF5" : primary[50],
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "background-color 400ms ease",
                    boxShadow: isDone
                      ? "0 0 0 4px rgba(16,185,129,0.1)"
                      : `0 0 0 4px ${primary[50]}`,
                  }}
                >
                  <Globe size={18} color={isDone ? "#10B981" : primary[500]} strokeWidth={2} />
                </div>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: 0 }}>
                    {isDone ? "Website Indexed" : "Website Indexing"}
                  </h3>
                  <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>
                    {isDone
                      ? "Your website is synced and ready."
                      : "Provide your docs or marketing site URL."}
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={inputDisabled}
                  placeholder="https://example.com/docs"
                  onKeyDown={(e) => { if (e.key === "Enter" && !scanDisabled) discover(); }}
                  style={{
                    flex: 1, boxSizing: "border-box", padding: "10px 14px",
                    border: "1px solid #E2E8F0", borderRadius: 9, fontSize: 14,
                    color: "#374151",
                    backgroundColor: inputDisabled ? "#F8FAFC" : "#fff",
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
                <button
                  className="scan-btn"
                  onClick={discover}
                  disabled={scanDisabled}
                  style={{
                    padding: "10px 22px", borderRadius: 9, border: "none",
                    backgroundColor: scanDisabled ? "#E2E8F0" : primary[600],
                    color: scanDisabled ? "#94A3B8" : "#fff",
                    fontSize: 14, fontWeight: 600,
                    cursor: scanDisabled ? "not-allowed" : "pointer",
                    display: "flex", alignItems: "center", gap: 7, whiteSpace: "nowrap",
                    boxShadow: scanDisabled ? "none" : `0 2px 6px ${primary[200]}`,
                    transition: "opacity 150ms ease",
                  }}
                >
                  {isDiscovering ? <><Spinner /> Discovering…</>
                    : <><Search size={14} /> Scan</>}
                </button>
              </div>
            </div>
          </SectionCard>

          {/* SELECTING — upfront cap alert + page list */}
          {isSelecting && discovered.length > 0 && (
            <>
              {remaining != null && discovered.length > remaining && (
                <div
                  role="status"
                  style={{
                    display: "flex", flexDirection: "column", gap: 4,
                    padding: "12px 16px", marginBottom: 12, borderRadius: 12,
                    background: "#FFFAEB", border: "1px solid #FEDF89",
                    color: "#B54708", fontSize: 13,
                  }}
                >
                  <span style={{ fontWeight: 700 }}>
                    We found {discovered.length} pages, but your plan can train{" "}
                    {pageLimit?.approx ? "~" : ""}{remaining} (shared across all your agents).
                  </span>
                  <span style={{ fontWeight: 500 }}>
                    We've pre-selected {selected.size}. Only the pages you keep selected get
                    scraped — deselect any you don't need, then Build.
                  </span>
                </div>
              )}
              <DiscoveryList
                discovered={discovered}
                selected={selected}
                toggle={toggleUrl}
                selectAll={selectAll}
                selectNone={selectNone}
                selectNonJunk={selectNonJunk}
                disabled={false}
                remaining={remaining}
                overCap={overCap}
                approx={pageLimit?.approx}
              />
            </>
          )}

          {/* DISCOVERING — placeholder */}
          {isDiscovering && (
            <SectionCard style={{ padding: "28px 20px", textAlign: "center" }}>
              <div
                style={{
                  width: 36, height: 36, margin: "0 auto 14px",
                  border: `3px solid ${primary[100]}`, borderTopColor: primary[500],
                  borderRadius: "50%", animation: "spin 0.8s linear infinite",
                }}
              />
              <p style={{ fontSize: 14, fontWeight: 700, color: "#374151", margin: "0 0 4px" }}>
                Discovering pages…
              </p>
              <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>
                {message || "This usually takes a few seconds."}
              </p>
            </SectionCard>
          )}

          {/* BUILDING — single progress bar 0..100 */}
          {isBuilding && (
            <SectionCard style={{ padding: "18px 20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      width: 8, height: 8, borderRadius: "50%",
                      backgroundColor: primary[500],
                      animation: "pulse 1.5s ease-in-out infinite",
                    }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
                    {message || "Building knowledge base…"}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: 13, fontWeight: 800, color: primary[600],
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {progress}%
                </span>
              </div>
              <div style={{ height: 7, backgroundColor: "#F1F5F9", borderRadius: 99, overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${progress}%`,
                    background: `linear-gradient(90deg, ${primary[400]}, ${primary[600]})`,
                    borderRadius: 99,
                    transition: "width 500ms ease",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "absolute", inset: 0,
                      background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)",
                      animation: "shimmer 2s infinite",
                    }}
                  />
                </div>
              </div>
              <p style={{ fontSize: 11, color: "#94A3B8", margin: "8px 0 0" }}>
                You can leave this tab — the build keeps running.
              </p>
            </SectionCard>
          )}

          {/* DONE */}
          {isDone && (
            <SectionCard
              style={{ border: "1px solid #A7F3D0", animation: "fadeUp 300ms ease both" }}
            >
              <div
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "16px 20px", borderBottom: "1px solid #D1FAE5",
                  backgroundColor: "#F0FDF4",
                }}
              >
                <div
                  style={{
                    width: 34, height: 34, borderRadius: 9,
                    backgroundColor: "#10B981",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0, boxShadow: "0 2px 6px rgba(16,185,129,0.3)",
                  }}
                >
                  <CheckCircle2 size={17} color="#fff" strokeWidth={2.5} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: "#065F46", margin: 0 }}>
                    Knowledge base built
                  </p>
                  <p style={{ fontSize: 12, color: "#047857", margin: 0 }}>
                    {selected.size} pages indexed and ready.
                  </p>
                </div>
                <button
                  onClick={reset}
                  style={{
                    padding: "6px 14px", borderRadius: 7, border: "1.5px solid #6EE7B7",
                    backgroundColor: "#fff", color: "#065F46",
                    fontSize: 12, fontWeight: 600, cursor: "pointer",
                  }}
                >
                  ↻ Rebuild
                </button>
              </div>
            </SectionCard>
          )}
        </div>

        {/* SIDEBAR */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <RelevanceCard
            pagesCount={discovered.length}
            selectedCount={selected.size}
            isDone={isDone}
          />
          <ArchitectTipCard />
        </div>
      </div>

      {/* FOOTER ACTIONS */}
      <div
        style={{
          display: "flex", justifyContent: "flex-end", alignItems: "center",
          gap: 10, marginTop: 28, paddingTop: 20, borderTop: "1px solid #F1F5F9",
          flexWrap: "wrap",
        }}
      >
        {/* Left: status hint OR skip link */}
        <div style={{ marginRight: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
          {!isDone && (
            <span style={{ fontSize: 12, color: "#94A3B8" }}>
              {isBuilding && "Building… progress keeps moving."}
              {isDiscovering && "Scanning for pages…"}
              {isSelecting && "Review the list, deselect junk, then build."}
              {state === STATES.IDLE && "Enter a URL and scan to begin."}
              {isFailed && "Something went wrong. Hit Start over."}
            </span>
          )}
          {!isBuilding && !isDiscovering && !isDone && (
            <button
              onClick={handleNextStep}
              style={{
                padding: "8px 16px", borderRadius: 8,
                border: "1.5px solid #E2E8F0", background: "#fff",
                fontSize: 13, fontWeight: 600, color: "#475569",
                cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6,
              }}
            >
              Skip for now →
            </button>
          )}
        </div>

        {isSelecting && (
          <button
            className="build-btn"
            onClick={startBuild}
            disabled={buildDisabled}
            style={{
              padding: "10px 22px", borderRadius: 9, border: "none",
              backgroundColor: buildDisabled ? "#E2E8F0" : primary[600],
              color: buildDisabled ? "#94A3B8" : "#fff",
              fontSize: 14, fontWeight: 700,
              cursor: buildDisabled ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", gap: 8,
              boxShadow: buildDisabled ? "none" : `0 2px 8px ${primary[200]}`,
              transition: "filter 150ms ease, transform 150ms ease",
            }}
          >
            Build Agent ({selected.size} {selected.size === 1 ? "page" : "pages"})
            <ArrowRight size={16} strokeWidth={2.5} />
          </button>
        )}

        {isDone && (
          <button
            className="continue-btn"
            onClick={handleNextStep}
            style={{
              padding: "10px 26px", borderRadius: 9, border: "none",
              backgroundColor: primary[600],
              color: "#fff",
              fontSize: 14, fontWeight: 700,
              cursor: "pointer",
              display: "flex", alignItems: "center", gap: 8,
              boxShadow: `0 2px 8px ${primary[200]}`,
              transition: "filter 150ms ease, transform 150ms ease",
            }}
          >
            Continue
            <ArrowRight size={16} strokeWidth={2.5} />
          </button>
        )}
      </div>
    </div>
  );
}
