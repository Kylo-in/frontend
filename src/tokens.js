// src/tokens.js
// ============================================================
// Kylo Design Tokens — ES Module (source of truth for values)
//
// This file is the human-editable source for all raw design
// values. Edit colors, shadows, and scales here.
//
// ⚠️  Do NOT import this file in tailwind.config.js.
//     Tailwind runs in Node/CJS and cannot require() ES Modules.
//     Instead, src/tokens.cjs mirrors this file for Tailwind.
//     When you change a value here, mirror it in tokens.cjs too.
//
// CONSUMED BY:
//   src/config/theme.js    → component className strings
//   src/tokens.cjs         → mirrors values for tailwind.config.js
// ============================================================

export const tokens = {

  // -----------------------------------------------------------
  // BRAND — Primary blue
  // -----------------------------------------------------------
  primary: {
    50:  "#E6F4FF",
    100: "#CCE9FF",
    200: "#99D3FF",
    300: "#66BDFF",
    400: "#33A7FF",
    500: "#0D7FFF",  // Brand blue — CTAs, active states, links
    600: "#0A66CC",  // Hover
    700: "#084D99",  // Active / pressed
    800: "#053366",
    900: "#031A33",
  },

  // -----------------------------------------------------------
  // NEUTRAL — Grayscale
  // -----------------------------------------------------------
  neutral: {
    50:  "#F9FAFB",  // Page background
    100: "#F3F4F6",  // Subtle section background
    200: "#E5E7EB",  // Borders, dividers
    300: "#D1D5DB",  // Input borders (default)
    400: "#9CA3AF",  // Placeholder text
    500: "#6B7280",  // Muted / secondary text
    600: "#4B5563",
    700: "#374151",  // Body text
    800: "#1F2937",  // Headings
    900: "#111827",  // Near-black (overlays, dark chrome)
  },

  // -----------------------------------------------------------
  // SEMANTIC — { DEFAULT, light, dark } shape
  //
  // Generates Tailwind classes:
  //   bg-success          → DEFAULT (#10B981)
  //   bg-success-light    → light   (#D1FAE5)
  //   text-success-dark   → dark    (#065F46)
  //
  // Usage pattern: light bg + DEFAULT border/icon + dark text
  //   className="bg-success-light text-success-dark border-success"
  // -----------------------------------------------------------
  success: { DEFAULT: "#10B981", light: "#D1FAE5", dark: "#065F46" },
  warning: { DEFAULT: "#F59E0B", light: "#FEF3C7", dark: "#B45309" },
  error:   { DEFAULT: "#EF4444", light: "#FEE2E2", dark: "#991B1B" },
  info:    { DEFAULT: "#0D7FFF", light: "#E6F4FF", dark: "#053366" },

  // -----------------------------------------------------------
  // SHADOWS — nested under tokens.shadow
  //
  // Generates Tailwind classes:
  //   shadow-sm  shadow-md  shadow-lg  shadow-xl  shadow-2xl
  //
  // Note: these extend Tailwind's built-in shadow scale, they
  // don't replace it. Tailwind's default shadow-sm (gray) is
  // still available alongside these blue-tinted variants.
  // -----------------------------------------------------------
  shadow: {
    sm:    "0 1px 3px rgba(0,0,0,0.1)",            // Neutral — use for subtle lifts
    md:    "0 2px 8px rgba(13,127,255,0.32)",       // Primary buttons, dropdowns
    lg:    "0 4px 12px rgba(13,127,255,0.24)",      // Cards on hover
    xl:    "0 10px 20px rgba(13,127,255,0.20)",     // Modals, drawers
    "2xl": "0 20px 25px rgba(13,127,255,0.15)",     // Hero elements
  },

  // -----------------------------------------------------------
  // TYPOGRAPHY
  //
  // fontFamily → font-sans, font-mono
  // fontSize   → text-caption, text-body-small, text-body-base,
  //              text-body-large, text-h6 … text-h1
  // -----------------------------------------------------------
  typography: {
    fontFamily: {
      sans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
      mono: "'Monaco', 'Courier New', monospace",
    },
    fontSize: {
      "caption":     "0.75rem",    // 12px — labels, helper text
      "body-small":  "0.875rem",   // 14px — secondary text
      "body-base":   "1rem",       // 16px — default body
      "body-large":  "1.125rem",   // 18px — intro paragraphs
      "h6": "1rem",
      "h5": "1.25rem",
      "h4": "1.5rem",              // 24px
      "h3": "1.875rem",            // 30px
      "h2": "2.25rem",             // 36px
      "h1": "3rem",                // 48px
    },
  },

  // -----------------------------------------------------------
  // ANIMATIONS
  //
  // Generates: animate-slide-in-right, animate-fade-in,
  //            animate-fade-out, animate-scale-in
  // -----------------------------------------------------------
  animations: {
    keyframes: {
      slideInRight:  { from: { transform: "translateX(100%)", opacity: "0" }, to: { transform: "translateX(0)", opacity: "1" } },
      slideOutRight: { from: { transform: "translateX(0)",    opacity: "1" }, to: { transform: "translateX(100%)", opacity: "0" } },
      fadeIn:        { from: { opacity: "0" }, to: { opacity: "1" } },
      fadeOut:       { from: { opacity: "1" }, to: { opacity: "0" } },
      scaleIn:       { from: { transform: "scale(0.95)", opacity: "0" }, to: { transform: "scale(1)", opacity: "1" } },
    },
    utilities: {
      "slide-in-right":  "slideInRight  300ms ease-out forwards",
      "slide-out-right": "slideOutRight 200ms ease-in  forwards",
      "fade-in":         "fadeIn        200ms ease-out forwards",
      "fade-out":        "fadeOut       150ms ease-in  forwards",
      "scale-in":        "scaleIn       150ms ease-out forwards",
    },
  },
};