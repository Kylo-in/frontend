// src/tokens.cjs
// ============================================================
// Kylo Design Tokens — CommonJS mirror
// v1.1 — Fixed fontFamily from string → array (Tailwind requirement)
// ============================================================

module.exports = {
  colors: {
    primary: {
      50:  "#E6F4FF",
      100: "#CCE9FF",
      200: "#99D3FF",
      300: "#66BDFF",
      400: "#33A7FF",
      500: "#0D7FFF",
      600: "#0A66CC",
      700: "#084D99",
      800: "#053366",
      900: "#031A33",
    },
    neutral: {
      50:  "#F9FAFB",
      100: "#F3F4F6",
      200: "#E5E7EB",
      300: "#D1D5DB",
      400: "#9CA3AF",
      500: "#6B7280",
      600: "#4B5563",
      700: "#374151",
      800: "#1F2937",
      900: "#111827",
    },
    success: { DEFAULT: "#10B981", light: "#D1FAE5", dark: "#065F46" },
    warning: { DEFAULT: "#F59E0B", light: "#FEF3C7", dark: "#B45309" },
    error:   { DEFAULT: "#EF4444", light: "#FEE2E2", dark: "#991B1B" },
    info:    { DEFAULT: "#0D7FFF", light: "#E6F4FF", dark: "#053366" },
  },

  shadows: {
    sm:    "0 1px 3px rgba(0,0,0,0.1)",
    md:    "0 2px 8px rgba(13,127,255,0.32)",
    lg:    "0 4px 12px rgba(13,127,255,0.24)",
    xl:    "0 10px 20px rgba(13,127,255,0.20)",
    "2xl": "0 20px 25px rgba(13,127,255,0.15)",
  },

  typography: {
    // ⚠️  Tailwind fontFamily MUST be an array, not a string.
    //     A plain string causes tailwind.config.js to silently
    //     produce broken CSS and fall back to defaults — which
    //     means ALL custom tokens (colors, shadows, etc.) stop
    //     working even though they look correct in the config.
    fontFamily: {
      sans: [
        "-apple-system",
        "BlinkMacSystemFont",
        "'Segoe UI'",
        "Roboto",
        "'Helvetica Neue'",
        "Arial",
        "sans-serif",
      ],
      mono: [
        "'Monaco'",
        "'Courier New'",
        "monospace",
      ],
    },

    // fontSize strings are fine as-is — Tailwind accepts plain rem strings.
    fontSize: {
      "caption":    "0.75rem",
      "body-small": "0.875rem",
      "body-base":  "1rem",
      "body-large": "1.125rem",
      "h6": "1rem",
      "h5": "1.25rem",
      "h4": "1.5rem",
      "h3": "1.875rem",
      "h2": "2.25rem",
      "h1": "3rem",
    },
  },

  animations: {
    keyframes: {
      slideInRight:  { from: { transform: "translateX(100%)", opacity: "0" }, to: { transform: "translateX(0)",    opacity: "1" } },
      slideOutRight: { from: { transform: "translateX(0)",    opacity: "1" }, to: { transform: "translateX(100%)", opacity: "0" } },
      fadeIn:        { from: { opacity: "0" }, to: { opacity: "1" } },
      fadeOut:       { from: { opacity: "1" }, to: { opacity: "0" } },
      scaleIn:       { from: { transform: "scale(0.95)", opacity: "0" }, to: { transform: "scale(1)",    opacity: "1" } },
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