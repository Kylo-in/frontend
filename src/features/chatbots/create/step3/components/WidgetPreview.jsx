// src/features/chatbots/create/step3/components/WidgetPreview.jsx
//
// Two surfaces:
//
// 1. INLINE RAIL — just the chat panel (chatbot_widget.html in ?preview=1
//    fill mode) next to the editor. Config edits sync live via postMessage so
//    the user sees changes in real time. No launcher / expand / close — it's a
//    passive chat preview.
//
// 2. "ON YOUR SITE" MODAL (extra) — opened by the header Preview button. It
//    iframes the real backend preview page (/widget/preview/<token>/), which
//    runs the actual widget.js: floating launcher, proactive teaser bubble,
//    open/close — the genuine embed experience. When the user has entered a
//    website URL we pass it as ?site= so it loads as the background; otherwise
//    the page works the same with no site behind it.
//
// widget.js applies colour/position live and forwards config to its inner
// chat iframe, so posting kylo_update_config to the page keeps the modal in
// sync with unsaved edits too.

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { fetchPreviewToken } from '../../../../../services/chatbotService';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '');
// Public widget routes live at the backend ROOT, not under /api/v1.
const ORIGIN = API_BASE.replace(/\/api\/v\d+\/?$/, '');

// Accept "example.com" as well as a full URL.
function normalizeUrl(u) {
  if (!u) return null;
  const s = String(u).trim();
  if (!s) return null;
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

const WidgetPreview = ({
  config = {},
  expanded = false,
  onExpandedChange,
}) => {
  const railIframeRef  = useRef(null);
  const modalIframeRef = useRef(null);
  const [railLoaded,  setRailLoaded]  = useState(false);
  const [modalLoaded, setModalLoaded] = useState(false);

  const token   = config.token;
  const siteUrl = normalizeUrl(config.websiteUrl);

  // Ephemeral preview token: lets these test chats run the AI without being
  // stored in the database, added to the inbox, or counted against usage.
  // Minted from an authenticated owner-only endpoint; passed to both preview
  // surfaces. If it can't be fetched the preview still works — it just falls
  // back to the normal (stored) path.
  const [previewToken, setPreviewToken] = useState(null);
  useEffect(() => {
    let cancelled = false;
    setPreviewToken(null);
    if (!config.chatbotId) return;
    fetchPreviewToken(config.chatbotId)
      .then((d) => { if (!cancelled) setPreviewToken(d?.preview_token || null); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [config.chatbotId]);

  const ptQuery = previewToken ? `&pt=${encodeURIComponent(previewToken)}` : '';

  // Rail: chat-only panel (always ephemeral preview).
  const railUrl = token ? `${ORIGIN}/api/v1/chatbots/widget/${token}/?preview=1${ptQuery}` : null;

  // Modal: the real preview page (launcher + teaser + panel). Pass the site
  // as background when we have one, and the preview token so its chats stay
  // ephemeral too.
  const previewPageUrl = token
    ? `${ORIGIN}/widget/preview/${token}/?${[
        siteUrl ? `site=${encodeURIComponent(siteUrl)}` : '',
        previewToken ? `pt=${encodeURIComponent(previewToken)}` : '',
      ].filter(Boolean).join('&')}`
    : null;

  // `?preview=1` auto-opens the modal (sidebar "Preview Bot" button).
  const [searchParams, setSearchParams] = useSearchParams();
  const previewParam = searchParams.get('preview');
  useEffect(() => {
    if (previewParam !== '1') return;
    onExpandedChange?.(true);
    const next = new URLSearchParams(searchParams);
    next.delete('preview');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewParam]);

  // Reset load flags when the source changes / the modal opens.
  useEffect(() => { setRailLoaded(false); }, [railUrl]);
  useEffect(() => { if (expanded) setModalLoaded(false); }, [expanded, previewPageUrl]);

  // Lock body scroll + ESC to close while the modal is open.
  useEffect(() => {
    if (!expanded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onExpandedChange?.(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [expanded, onExpandedChange]);

  // Live config → a widget surface.
  const configSnapshot = {
    bot_avatar:        config.bot_avatar,
    bot_name:          config.bot_name,
    primary_color:     config.primary_color,
    secondary_color:   config.secondary_color || config.primary_color,
    header_text_color: config.header_text_color,
    placeholder:       config.placeholder,
    show_branding:     config.show_branding,
    theme:             config.theme,
    position:          config.position,
    launcher_icon:     config.launcher_icon,
  };
  const postConfig = useCallback((ref) => {
    try {
      ref.current?.contentWindow?.postMessage(
        { type: 'kylo_update_config', config: configSnapshot, source: 'kylo-dashboard' },
        '*',
      );
    } catch (_) { /* iframe not ready */ }
  }, [configSnapshot]);

  // Sync to rail (chatbot_widget.html listens directly).
  useEffect(() => {
    if (railLoaded) postConfig(railIframeRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [railLoaded, ...Object.values(configSnapshot)]);

  // Sync to modal (widget.js applies it + forwards to its inner iframe).
  useEffect(() => {
    if (modalLoaded) postConfig(modalIframeRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalLoaded, ...Object.values(configSnapshot)]);

  return (
    <>
      <style>{`@keyframes wp-fade { from { opacity: 0; } to { opacity: 1; } }`}</style>

      {/* ── Inline rail: chat only ──────────────────────────────────────────── */}
      <div style={{
        background: '#f8fafc',
        borderRadius: 16,
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '12px 16px',
          borderBottom: '1px solid #e2e8f0',
          background: '#fff',
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>Live Preview</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>Updates live as you edit</div>
        </div>

        {/* The chat is shown at the widget's real size (≈380×600) and centred,
            so the proportions match the actual widget instead of stretching to
            fill the rail. */}
        <div style={{
          padding: 16,
          display: 'flex',
          justifyContent: 'center',
          background: '#eef2f7',
        }}>
          {railUrl ? (
            <div style={{
              width: 'min(380px, 100%)',
              height: 'min(600px, calc(100vh - 220px))',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
              background: '#fff',
            }}>
              <iframe
                key={railUrl}
                ref={railIframeRef}
                src={railUrl}
                title="Widget Preview"
                style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
                onLoad={() => setRailLoaded(true)}
              />
            </div>
          ) : (
            <div style={{
              height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, color: '#94a3b8',
            }}>
              Widget will appear here once saved
            </div>
          )}
        </div>
      </div>

      {/* ── "On your site" modal (extra) — the real widget.js experience ────── */}
      {/* Portaled to <body> so it covers the whole viewport. */}
      {expanded && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) onExpandedChange?.(false); }}
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(15, 23, 42, 0.7)',
            display: 'flex', flexDirection: 'column',
            padding: '4vh 4vw',
            animation: 'wp-fade 160ms ease both',
          }}
        >
          <div style={{
            background: '#fff',
            borderRadius: 16,
            border: '1px solid #e2e8f0',
            display: 'flex', flexDirection: 'column',
            flex: 1, minHeight: 0, overflow: 'hidden',
            boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
          }}>
            {/* Header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px', borderBottom: '1px solid #e2e8f0', flexShrink: 0,
            }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Preview</div>
                <div style={{
                  fontSize: 12, color: '#64748b', marginTop: 1,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 480,
                }}>
                  {siteUrl
                    ? `Your bot live on ${siteUrl}`
                    : 'Your bot in action — add a website URL to see it on your site'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onExpandedChange?.(false)}
                title="Close (Esc)"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: 28, height: 28, borderRadius: 6, flexShrink: 0,
                  border: '1px solid #cbd5e1', background: '#fff', color: '#334155', cursor: 'pointer',
                }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Body: the real preview page (site background + live widget) */}
            <div style={{ position: 'relative', flex: 1, minHeight: 0, background: '#f1f5f9' }}>
              {previewPageUrl ? (
                <iframe
                  key={previewPageUrl}
                  ref={modalIframeRef}
                  src={previewPageUrl}
                  title="Widget on your site"
                  onLoad={() => setModalLoaded(true)}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                />
              ) : (
                <div style={{
                  position: 'absolute', inset: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, color: '#94a3b8',
                }}>
                  Widget will appear here once saved
                </div>
              )}

              {/* Soft hint — we can't reliably detect a site that refuses framing. */}
              {siteUrl && (
                <div style={{
                  position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)',
                  background: 'rgba(15,23,42,0.72)', color: '#fff', fontSize: 11, fontWeight: 500,
                  padding: '4px 10px', borderRadius: 99, pointerEvents: 'none', whiteSpace: 'nowrap',
                }}>
                  If your site doesn't appear, it blocks embedding — the widget still works.
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};

export default React.memo(WidgetPreview);
