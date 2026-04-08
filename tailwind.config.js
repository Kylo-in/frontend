// tailwind.config.js
// ============================================================
// Kylo Tailwind Configuration — v1.5
// ============================================================

const { colors, shadows, typography, animations } = require('./src/tokens.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
    // ⚠️  Explicitly list theme.js — even though it matches the glob
    // above, calling it out makes it clear this file MUST be scanned.
    // JIT still won't extract template-literal classes from it, which
    // is why the safelist below exists.
    './src/config/theme.js',
  ],

  // ------------------------------------------------------------------
  // SAFELIST
  // All classes used inside template literals in src/config/theme.js
  // must be listed here. JIT's static scanner cannot see inside
  // multi-line template strings, so without this they get purged.
  // ------------------------------------------------------------------
  safelist: [

    // ── Primary color scale ───────────────────────────────────────────
    'bg-primary-50', 'bg-primary-100', 'bg-primary-500', 'bg-primary-600', 'bg-primary-700',
    'text-primary-500', 'text-primary-600', 'text-primary-700',
    'border-primary-500', 'border-primary-300',
    'hover:bg-primary-50', 'hover:bg-primary-600',
    'active:bg-primary-100', 'active:bg-primary-700',
    'focus:border-primary-500',
    'focus:ring-primary-500/10',

    // ── Neutral color scale ───────────────────────────────────────────
    'bg-white', 'bg-neutral-50', 'bg-neutral-100', 'bg-neutral-200',
    'text-neutral-700', 'text-neutral-800', 'text-neutral-400', 'text-neutral-300',
    'border-neutral-200', 'border-neutral-300', 'border-neutral-400',
    'hover:bg-neutral-100', 'hover:bg-neutral-50',
    'active:bg-neutral-200',
    'hover:border-neutral-300', 'active:border-neutral-400',
    'hover:text-neutral-800',
    'disabled:bg-neutral-200', 'disabled:bg-neutral-100', 'disabled:bg-neutral-50',
    'disabled:text-neutral-400', 'disabled:text-neutral-300',
    'disabled:border-neutral-200',

    // ── Semantic tokens ───────────────────────────────────────────────
    'bg-error-light', 'text-error', 'text-error-dark', 'border-error', 'focus:border-error', 'focus:ring-error/10',
    'bg-success-light', 'text-success-dark',
    'bg-warning-light', 'text-warning-dark',
    'bg-info-light', 'text-info-dark',
    'bg-primary-100', 'text-primary-700',

    // ── Badge base + variants ─────────────────────────────────────────
    'bg-neutral-100', 'text-neutral-700', 'border-neutral-300',

    // ── Shadows ───────────────────────────────────────────────────────
    // Keys match tokens.shadow: sm | md | lg | xl | 2xl
    'shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-xl', 'shadow-2xl',
    'hover:shadow-sm', 'hover:shadow-md', 'hover:shadow-lg', 'hover:shadow-xl',
    'disabled:shadow-none',

    // ── Typography ────────────────────────────────────────────────────
    'text-caption', 'text-body-small', 'text-body-base', 'text-body-large',
    'text-h1', 'text-h2', 'text-h3', 'text-h4', 'text-h5', 'text-h6',
    'font-semibold', 'font-medium', 'font-mono',
    'leading-loose',
    'placeholder:text-neutral-400',

    // ── Sizing ────────────────────────────────────────────────────────
    'h-9', 'h-11', 'h-13', 'h-18',
    'w-70',
    'px-4', 'px-6', 'px-8', 'px-10',
    'py-2', 'py-3', 'py-4',

    // ── Interactive states ────────────────────────────────────────────
    'hover:-translate-y-0.5',
    'active:scale-95', 'active:scale-100',
    'disabled:translate-y-0', 'disabled:scale-100',
    'disabled:cursor-not-allowed',
    'cursor-pointer',

    // ── Rounded ───────────────────────────────────────────────────────
    'rounded-xl', 'rounded-2xl', 'rounded-lg', 'rounded-b-none',

    // ── Border directional (sidebar, tabs) ────────────────────────────
    'border-l-4', 'border-b-2',
    'border-b', 'border-r',
    'border-b-primary-500', 'border-l-primary-500',
    'pl-2',

    // ── Focus ring ────────────────────────────────────────────────────
    'focus:outline-none',
    'focus:ring-2',
    'focus:bg-primary-50',
    'focus:ring-offset-2',
    'focus:ring-primary-500',

    // ── Transitions ───────────────────────────────────────────────────
    'transition-all', 'duration-100', 'duration-200', 'duration-300',
    'ease-in-out', 'ease-out',

    // ── Modal / overlay ───────────────────────────────────────────────
    'fixed', 'inset-0', 'bg-neutral-900/50',
    'top-1/2', 'left-1/2', '-translate-x-1/2', '-translate-y-1/2',
    'max-w-sm', 'max-w-md', 'max-w-lg', 'max-w-xl', 'max-w-4xl',
    'max-h-[90vh]', 'overflow-auto', 'overflow-y-auto', 'overflow-x-auto',
    'z-40', 'z-50',

    // ── Card / container ─────────────────────────────────────────────
    'max-w-[1440px]',

    // ── Navigation ────────────────────────────────────────────────────
    'sticky', 'top-0', 'h-screen',

    // ── Animations ───────────────────────────────────────────────────
    'animate-slide-in-right', 'animate-slide-out-right',
    'animate-fade-in', 'animate-fade-out', 'animate-scale-in',

    // ── Misc utilities ────────────────────────────────────────────────
    'truncate', 'line-clamp-1', 'line-clamp-2', 'line-clamp-3',
    'sr-only', 'whitespace-nowrap',
    'bg-transparent',
  ],

  theme: {
    extend: {
      colors,

      // Shadow keys: sm | md | lg | xl | 2xl
      // These override Tailwind's default gray shadows with blue-tinted variants.
      boxShadow: shadows,

      fontFamily: typography.fontFamily,
      fontSize:   typography.fontSize,

      keyframes: animations.keyframes,
      animation:  animations.utilities,

      height: {
        13: '3.25rem',  // buttons.size.lg
        18: '4.5rem',   // navigation.navbar
      },
      width: {
        70: '17.5rem',  // navigation.sidebar
      },
    },
  },

  plugins: [],
};