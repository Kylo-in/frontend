// src/config/theme.js
// ============================================================
// Kylo Component Styles
//
// Imports raw values from tokens.js and adds component-level
// className strings on top.
//
// Shadow classes use the shape from tokens.shadow:
//   shadow-sm / shadow-md / shadow-lg / shadow-xl / shadow-2xl
// (NOT shadow-blue-* — that was a previous naming that didn't
//  match the actual tokens.shadow keys)
// ============================================================

import { tokens } from '../tokens.js';

// Re-export tokens so components can read raw values if needed
export { tokens };


// -------------------------------------------------------------------
// BUTTON STYLES
//
// Variants:  primary | secondary | ghost | danger
// Sizes:     sm | md | lg
//
//   className={`${buttons.primary} ${buttons.size.md}`}
//   className={`inline-flex items-center gap-2 ${buttons.primary} ${buttons.size.md}`}
// -------------------------------------------------------------------
export const buttons = {
  primary: `
    bg-primary-500 hover:bg-primary-600 active:bg-primary-700
    text-white font-semibold rounded-xl
    shadow-md hover:shadow-lg
    hover:-translate-y-0.5 active:scale-95
    transition-all duration-200
    disabled:bg-neutral-200 disabled:text-neutral-400
    disabled:shadow-none disabled:translate-y-0 disabled:scale-100
    disabled:cursor-not-allowed
  `,
  secondary: `
    bg-white hover:bg-neutral-100 active:bg-neutral-200
    text-neutral-700 font-semibold rounded-xl
    border border-neutral-200 hover:border-neutral-300 active:border-neutral-400
    active:scale-95 transition-all duration-200
    disabled:bg-neutral-50 disabled:text-neutral-300
    disabled:border-neutral-200 disabled:cursor-not-allowed
  `,
  ghost: `
    bg-transparent hover:bg-primary-50 active:bg-primary-100
    text-primary-500 hover:text-primary-600 active:text-primary-700
    font-semibold rounded-xl
    transition-all duration-200
    disabled:text-neutral-300 disabled:cursor-not-allowed
  `,
  danger: `
    bg-error hover:bg-[#DC2626] active:bg-error-dark
    text-white font-semibold rounded-xl
    shadow-md hover:shadow-lg active:scale-95
    transition-all duration-200
    disabled:bg-neutral-200 disabled:text-neutral-400 disabled:cursor-not-allowed
  `,
  size: {
    sm: "px-4  py-2   text-body-small h-9",
    md: "px-6  py-3   text-body-base  h-11",
    lg: "px-8  py-4   text-body-large h-13",
  },
};


// -------------------------------------------------------------------
// FORM INPUT STYLES
// -------------------------------------------------------------------
export const inputs = {
  base: `
    w-full border border-neutral-300 rounded-lg px-4 py-3
    text-body-base text-neutral-800 bg-white
    placeholder:text-neutral-400
    transition-all duration-200
    focus:outline-none focus:border-primary-500
    focus:ring-2 focus:ring-primary-500/10 focus:bg-primary-50
    disabled:bg-neutral-100 disabled:text-neutral-400
    disabled:border-neutral-200 disabled:cursor-not-allowed
  `,
  // Add alongside inputs.base when field has a validation error
  hasError: `
    border-error bg-error-light
    focus:border-error focus:ring-error/10
  `,
  checkable: `
    w-5 h-5 border-2 border-neutral-300 bg-white rounded
    cursor-pointer accent-primary-500
    transition-all duration-200
    hover:border-neutral-400
    focus:ring-2 focus:ring-primary-500/10
    disabled:bg-neutral-200 disabled:border-neutral-300 disabled:cursor-not-allowed
  `,
};


// -------------------------------------------------------------------
// CARD STYLES
// -------------------------------------------------------------------
export const cards = {
  default: `
    bg-white border border-neutral-200 rounded-xl p-6 shadow-sm
    transition-all duration-200
  `,
  interactive: `
    bg-white border border-neutral-200 rounded-xl p-6 shadow-sm
    cursor-pointer transition-all duration-200
    hover:border-primary-500 hover:shadow-lg hover:-translate-y-0.5
  `,
  featured: `
    bg-primary-50 border-2 border-primary-500 rounded-xl p-6 shadow-md
  `,
  header: `border-b border-neutral-200 pb-4 mb-4 font-semibold text-neutral-800`,
  body:   `text-neutral-700 leading-loose`,
};


// -------------------------------------------------------------------
// BADGE STYLES
//
//   className={`${badges.base} ${badges.success}`}
// -------------------------------------------------------------------
export const badges = {
  base:    "inline-block px-3 py-1 rounded-md text-caption font-semibold",
  primary: "bg-primary-100 text-primary-700 border border-primary-300",
  success: "bg-success-light text-success-dark",
  warning: "bg-warning-light text-warning-dark",
  error:   "bg-error-light text-error-dark",
  info:    "bg-info-light text-info-dark",
  neutral: "bg-neutral-100 text-neutral-700 border border-neutral-300",
};


// -------------------------------------------------------------------
// MODAL STYLES
// -------------------------------------------------------------------
export const modal = {
  overlay:   "fixed inset-0 bg-neutral-900/50 z-50 animate-fade-in",
  container: `
    fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
    bg-white rounded-2xl shadow-2xl p-8 z-50
    w-full max-h-[90vh] overflow-auto animate-scale-in
  `,
  size: {
    sm:   "max-w-sm",
    md:   "max-w-md",
    lg:   "max-w-lg",
    xl:   "max-w-xl",
    full: "max-w-4xl",
  },
  header: "border-b border-neutral-200 pb-4 mb-6 font-semibold text-neutral-800",
  body:   "text-neutral-700 mb-6 leading-loose",
  footer: "border-t border-neutral-200 pt-6 flex justify-end gap-3",
};


// -------------------------------------------------------------------
// NAVIGATION STYLES
// -------------------------------------------------------------------
export const navigation = {
  navbar: `
    bg-white border-b border-neutral-200 px-10 py-4 h-18
    sticky top-0 z-40 flex items-center justify-between shadow-sm
  `,
  navItem: `
    px-4 py-2 rounded-lg text-neutral-700 font-medium
    transition-all duration-200 hover:bg-neutral-100 hover:text-neutral-800
  `,
  navItemActive: "bg-primary-50 text-primary-500 border-b-2 border-primary-500 rounded-b-none",

  sidebar: `
    bg-white border-r border-neutral-200 p-6 w-70
    h-screen sticky top-0 overflow-y-auto
  `,
  sidebarItem: `
    flex items-center gap-3 px-3 py-3 rounded-lg mb-1
    text-neutral-700 cursor-pointer transition-all duration-200
    hover:bg-neutral-100
  `,
  sidebarItemActive: "bg-primary-50 text-primary-500 border-l-4 border-primary-500 pl-2",
};


// -------------------------------------------------------------------
// TAB STYLES
// -------------------------------------------------------------------
export const tabs = {
  container: "border-b border-neutral-200 flex overflow-x-auto",
  tab: `
    px-6 py-4 text-neutral-700 font-medium
    border-b-2 border-transparent whitespace-nowrap
    cursor-pointer transition-all duration-200
    hover:bg-neutral-50 hover:text-neutral-800
  `,
  active: "text-primary-500 border-primary-500",
  panel:  "p-6",
};


// -------------------------------------------------------------------
// UTILITY CLASSES
// -------------------------------------------------------------------
export const utils = {
  container:      "max-w-[1440px] mx-auto px-5 sm:px-10",
  focusRing:      "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2",
  transition:     "transition-all duration-200 ease-in-out",
  transitionFast: "transition-all duration-100 ease-in-out",
  transitionSlow: "transition-all duration-300 ease-out",
  truncate:       "truncate",
  lineClamp1:     "line-clamp-1",
  lineClamp2:     "line-clamp-2",
  lineClamp3:     "line-clamp-3",
  srOnly:         "sr-only",
};


// -------------------------------------------------------------------
// DARK MODE CSS VARIABLES
// Apply the relevant set to <html> on theme toggle.
// -------------------------------------------------------------------
export const darkModeVariables = {
  light: {
    "--color-bg-primary":     "#FFFFFF",
    "--color-bg-secondary":   "#F9FAFB",
    "--color-text-primary":   "#1F2937",
    "--color-text-secondary": "#6B7280",
    "--color-border":         "#E5E7EB",
    "--color-brand":          "#0D7FFF",
  },
  dark: {
    "--color-bg-primary":     "#111827",
    "--color-bg-secondary":   "#1F2937",
    "--color-text-primary":   "#F9FAFB",
    "--color-text-secondary": "#D1D5DB",
    "--color-border":         "#374151",
    "--color-brand":          "#93C5FD",
  },
};


export default {
  tokens, buttons, inputs, cards, badges,
  modal, navigation, tabs, utils, darkModeVariables,
};