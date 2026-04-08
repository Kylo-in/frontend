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
import { badges, utils } from '@/config/theme';

// ------------------------------------------------------------------
// Per-type styles
// Reuses the badges color token — same semantic shape:
//   light background + dark text + DEFAULT border
// This keeps Toast visually consistent with Badge components.
// ------------------------------------------------------------------
const typeStyles = {
  success: `${badges.success} border-success`,
  error:   `${badges.error}   border-error`,
  info:    `${badges.info}    border-info`,
  warning: `${badges.warning} border-warning`,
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
const Toast = ({ message, type = 'success', onClose, duration = 3000 }) => {
  useEffect(() => {
    if (!duration || duration <= 0) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    // Positioning wrapper — animation targets this element.
    // animate-slide-in-right comes from theme.js → tailwind.config.js.
    // No inline <style> or CSS file needed.
    <div
      className="fixed top-4 right-4 z-[100000] animate-slide-in-right"
      role="alert"
      aria-live="polite"
    >
      <div
        className={`
          ${typeStyles[type]}
          border rounded-xl
          shadow-blue-lg
          p-4
          flex items-start gap-3
          max-w-md w-full
        `}
      >
        {/* Icon */}
        {icons[type]}

        {/* Message */}
        <p className="flex-1 text-body-small font-medium">
          {message}
        </p>

        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="Dismiss notification"
          className={`
            flex-shrink-0
            text-neutral-400
            hover:text-neutral-600
            ${utils.transition}
          `}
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