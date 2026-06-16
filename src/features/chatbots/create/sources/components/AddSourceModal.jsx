// src/features/chatbots/create/sources/components/AddSourceModal.jsx
//
// Add a knowledge source — Website crawl or document upload (PDF / DOCX /
// TXT). Text-only snippets aren't supported by the backend yet (see
// KnowledgeSource.SOURCE_TYPES), so we don't pretend to offer them.
//
// The modal is a dumb collector: it validates input client-side, calls the
// passed-in onSubmit, then closes. Polling + list refresh is the parent's
// job (handled by useChatbotSources).

import React, { useRef, useState } from "react";
import { X, Link as LinkIcon, Upload, Globe, FileText } from "lucide-react";

import { Button, Field, Input, ChoiceCard, ChoiceGrid } from "../../../_shared/forms";
import { tokens } from "@/tokens";

const PRIMARY = tokens.primary[500];

const TABS = [
  { id: "website",  label: "Website",  icon: Globe,    description: "Crawl all pages under a URL" },
  { id: "document", label: "Document", icon: FileText, description: "Upload a PDF, DOCX, or TXT" },
];

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;     // matches backend MAX_UPLOAD_BYTES
const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt"];

function isValidUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch { return false; }
}

function ext(name) {
  return (name.split(".").pop() || "").toLowerCase();
}

export default function AddSourceModal({ onClose, onAddWebsite, onAddDocument, initialTab }) {
  const [tab,    setTab]    = useState(initialTab === "document" ? "document" : "website");
  const [url,    setUrl]    = useState("");
  const [busy,   setBusy]   = useState(false);
  const [error,  setError]  = useState("");
  const [progress, setProgress] = useState(0);
  const [file,   setFile]   = useState(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const canSubmit =
    tab === "website" ? isValidUrl(url.trim()) :
    !!file;

  const submit = async () => {
    if (!canSubmit || busy) return;
    setBusy(true);
    setError("");
    setProgress(0);
    try {
      if (tab === "website") {
        await onAddWebsite({ url: url.trim() });
      } else {
        await onAddDocument(file, {
          title: file.name,
          onProgress: (e) => {
            if (e?.total) setProgress(Math.round((e.loaded / e.total) * 100));
          },
        });
      }
      onClose();
    } catch (err) {
      const data = err?.response?.data;
      setError(
        data?.detail ||
        data?.base_url?.[0] ||
        data?.file?.[0] ||
        err?.message ||
        "Couldn't add this source. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const pickFile = (f) => {
    if (!f) return;
    if (!ALLOWED_EXTENSIONS.includes(ext(f.name))) {
      setError(`Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ").toUpperCase()}.`);
      return;
    }
    if (f.size > MAX_UPLOAD_BYTES) {
      setError(`File too large (max ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB).`);
      return;
    }
    setError("");
    setFile(f);
  };

  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center",
        padding: 24,
      }}
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
    >
      <div style={{
        background: "var(--surface)", borderRadius: 16,
        width: "100%", maxWidth: 560,
        boxShadow: "var(--shadow-lg)", overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{
          padding: "18px 22px", borderBottom: "1px solid var(--hairline)",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>
              Add Knowledge Source
            </h3>
            <p style={{ margin: 0, fontSize: 12, color: "var(--ink-500)" }}>
              Connect a website or upload a document.
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            style={{
              marginLeft: "auto", background: "none", border: "none",
              cursor: busy ? "not-allowed" : "pointer",
              color: "var(--ink-400)", padding: 4,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab choice */}
        <div style={{ padding: "16px 22px 0" }}>
          <ChoiceGrid columns={2}>
            {TABS.map((t) => (
              <ChoiceCard
                key={t.id}
                icon={t.icon}
                label={t.label}
                description={t.description}
                selected={tab === t.id}
                onSelect={() => { setTab(t.id); setError(""); }}
              />
            ))}
          </ChoiceGrid>
        </div>

        {/* Body */}
        <div style={{ padding: "16px 22px" }}>
          {tab === "website" && (
            <Field label="Website URL" hint="We'll crawl pages under this path.">
              <div style={{ position: "relative" }}>
                <LinkIcon size={14} style={{
                  position: "absolute", left: 12, top: "50%",
                  transform: "translateY(-50%)", color: "var(--ink-400)", pointerEvents: "none",
                }} />
                <Input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://yourdomain.com/docs"
                  style={{ paddingLeft: 34 }}
                  disabled={busy}
                  invalid={!!url && !isValidUrl(url)}
                />
              </div>
            </Field>
          )}

          {tab === "document" && (
            <div
              onDragOver={(e) => { e.preventDefault(); if (!busy) setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault(); setDragging(false);
                if (busy) return;
                pickFile(e.dataTransfer.files?.[0]);
              }}
              style={{
                border: `2px dashed ${dragging ? PRIMARY : "var(--hairline-2, #CBD5E1)"}`,
                borderRadius: 12, padding: "30px 22px", textAlign: "center",
                background: dragging ? tokens.primary[50] : "var(--surface-sunk)",
                transition: "all 150ms",
              }}
            >
              <Upload size={28} style={{ color: "var(--ink-400)", marginBottom: 10 }} />
              {file ? (
                <div>
                  <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 600, color: "var(--ink-800)" }}>{file.name}</p>
                  <p style={{ margin: 0, fontSize: 11, color: "var(--ink-400)" }}>
                    {(file.size / 1024).toFixed(0)} KB · {ext(file.name).toUpperCase()}
                  </p>
                  {busy && progress > 0 && (
                    <div style={{
                      marginTop: 10, height: 4, borderRadius: 2,
                      background: "var(--hairline)", overflow: "hidden",
                    }}>
                      <div style={{
                        width: `${progress}%`, height: "100%",
                        background: PRIMARY, transition: "width 200ms ease",
                      }} />
                    </div>
                  )}
                  {!busy && (
                    <button
                      onClick={() => setFile(null)}
                      style={{
                        marginTop: 8, fontSize: 11, color: "var(--red, #DC2626)",
                        background: "none", border: "none", cursor: "pointer",
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <p style={{ margin: "0 0 6px", fontSize: 13, fontWeight: 600, color: "var(--ink-700)" }}>
                    Drop file here, or{" "}
                    <button
                      onClick={() => fileRef.current?.click()}
                      style={{
                        background: "none", border: "none", padding: 0,
                        color: tokens.primary[600], textDecoration: "underline",
                        cursor: "pointer", font: "inherit", fontWeight: 600,
                      }}
                    >
                      browse
                    </button>
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: "var(--ink-400)" }}>
                    PDF · DOCX · TXT · max 25 MB
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.docx,.txt"
                    hidden
                    onChange={(e) => pickFile(e.target.files?.[0])}
                  />
                </>
              )}
            </div>
          )}

          {error && (
            <p style={{
              margin: "12px 0 0", fontSize: 12, color: "var(--red, #DC2626)",
              background: "var(--red-50, #FEF2F2)",
              border: "1px solid var(--red-100, #FECACA)",
              borderRadius: 8, padding: "8px 10px",
            }}>{error}</p>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: "14px 22px", borderTop: "1px solid var(--hairline)",
          display: "flex", justifyContent: "flex-end", gap: 8,
          background: "var(--surface)",
        }}>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" size="sm" loading={busy} onClick={submit} disabled={!canSubmit}>
            {busy ? "Adding…" : "Add source"}
          </Button>
        </div>
      </div>
    </div>
  );
}
