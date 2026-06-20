// src/components/common/Toast.jsx
//
// Uses the Kylo design system from src/config/theme.js.
//
// ✅  Colors     → badges token (same semantic color shape: light bg + dark text)
// ✅  Animation  → animate-slide-in-right (defined in theme.js animations, 
//                  registered in tailwind.config.js — no inline CSS needed)
// ✅  Shadow     → shadow-blue-lg (from theme.js shadows)
// ✅  Typography → text-body-small + font-medium (from theme.js fontSize)
// ✅  Transition → utils.transition (from theme.js utils)
//
// Props:
//   message   string   — text to display
//   type      'success' | 'error' | 'info' | 'warning'  (default: 'success')
//   onClose   () => void
//   duration  number   — ms before auto-dismiss; 0 = no auto-dismiss (default: 3000)

import React, { useEffect } from 'react';
import { utils } from '@/config/theme';

// ------------------------------------------------------------------
// Per-type accent + tint.
// The toast body sits on the theme-aware --surface token (white in light
// mode, near-black in dark mode) so it matches every other panel. The only
// per-type color is a saturated semantic accent (icon + left bar) and a
// muted tint behind the icon — both pulled from the CSS-variable scale,
// which the dark theme already re-maps (e.g. --green-50 → dark green). This
// is what keeps the toast on-theme instead of the old fixed light-green card.
// ------------------------------------------------------------------
const typeAccent = {
  success: 'var(--green)',
  error:   'var(--red)',
  warning: 'var(--amber)',
  info:    'var(--accent)',
};
const typeTint = {
  success: 'var(--green-50)',
  error:   'var(--red-50)',
  warning: 'var(--amber-50)',
  info:    'var(--accent-100)',
};

// ------------------------------------------------------------------
// Icons — sized to match body-small text (20×20 / w-5 h-5)
// ------------------------------------------------------------------
const icons = {
  success: (
    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  error: (
    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  info: (
    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  warning: (
    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
};

// ------------------------------------------------------------------
// Component
// ------------------------------------------------------------------
const Toast = ({ message, type = 'success', onClose, duration = 3000,
                 title, subtitle, avatar }) => {
  useEffect(() => {
    if (!duration || duration <= 0) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const accent = typeAccent[type] || typeAccent.info;
  const tint   = typeTint[type]   || typeTint.info;

  // ── Rich "card" variant ──
  // Avatar (initials chip) + title + subtitle. Used for workspace-switch
  // confirmations ("You're now in {workspace}" · "{role} · {plan}") and any
  // other event that benefits from an entity avatar over a plain line.
  if (title) {
    return (
      <div
        className="fixed top-4 right-4 z-[100000] animate-slide-in-right"
        role="alert"
        aria-live="polite"
      >
        <div
          className="rounded-xl p-3.5 flex items-center gap-3 max-w-sm w-full"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--hairline)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {avatar && (
            <span
              className="flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-lg text-white font-bold uppercase"
              style={{ background: avatar.color || 'var(--accent)', fontSize: 13 }}
            >
              {avatar.initials}
            </span>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-body-small font-semibold truncate" style={{ color: 'var(--ink-900)' }}>
              {title}
            </p>
            {subtitle && (
              <p className="text-[12px] truncate" style={{ color: 'var(--ink-500)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Dismiss notification"
            className={`flex-shrink-0 ${utils.transition} hover:opacity-100 opacity-70`}
            style={{ color: 'var(--ink-400)' }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    // Positioning wrapper — animation targets this element.
    // animate-slide-in-right comes from theme.js → tailwind.config.js.
    <div
      className="fixed top-4 right-4 z-[100000] animate-slide-in-right"
      role="alert"
      aria-live="polite"
    >
      <div
        className="rounded-xl p-4 flex items-start gap-3 max-w-md w-full backdrop-blur-sm"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--hairline)',
          borderLeft: `3px solid ${accent}`,
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {/* Icon chip — tinted circle + saturated semantic color */}
        <span
          className="flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-full"
          style={{ background: tint, color: accent }}
        >
          {icons[type]}
        </span>

        {/* Message */}
        <p
          className="flex-1 text-body-small font-medium pt-0.5"
          style={{ color: 'var(--ink-900)' }}
        >
          {message}
        </p>

        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="Dismiss notification"
          className={`flex-shrink-0 ${utils.transition} hover:opacity-100 opacity-70`}
          style={{ color: 'var(--ink-400)' }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default Toast;