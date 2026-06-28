// src/features/layout/AuthLayout.jsx
//
// Kylo auth shell — matches the reference design exactly.
// Left: always-dark brand panel (logo, rings, pill, headline, bullets, stats).
// Right: theme-aware form slot with top-right utility row
//   (context-aware "Create account" / "Sign in" + theme toggle).

import React from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { Sun, Moon, Globe, ShieldCheck, Zap } from "lucide-react";
import useTheme from "@/hooks/useTheme";
import logoWhite from "../../assets/kylo-logo-white.png";
import logoBlack from "../../assets/kylo-logo-black.png";

export default function AuthLayout() {
  const { isDark, toggle } = useTheme();
  const { pathname } = useLocation();

  // Top-right action is context-aware: on /login we point users to /signup
  // and vice versa. /forgot-password and /reset-password still nudge to signup.
  const isSignup = pathname.startsWith("/signup");
  const cta = isSignup
    ? { text: "Already have an account?", label: "Sign in", to: "/login" }
    : { text: "New to Kylo?", label: "Create account", to: "/signup" };

  return (
    <div className="relative min-h-screen bg-bg text-text">
      <div className="grid lg:grid-cols-2 min-h-screen">
        {/* ────────────────── Left: brand panel (always dark) ────────────────── */}
        <aside className="relative hidden lg:flex flex-col overflow-hidden bg-neutral-950 text-neutral-50">
          {/* Concentric signal rings — centered, faint */}
          <div
            className="absolute inset-0 kylo-rings opacity-90 pointer-events-none"
            style={{ "--rx": "50%", "--ry": "35%" }}
            aria-hidden
          />
          {/* Soft accent glow bottom-left */}
          <div
            className="absolute -bottom-40 -left-32 w-[520px] h-[520px] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, color-mix(in oklch, var(--color-accent-500) 22%, transparent) 0%, transparent 60%)",
            }}
            aria-hidden
          />

          {/* Navbar-style header strip — gives the logo the same kind of
              defined context the dashboard navbar provides, so it doesn't
              float in empty space. */}
          <header className="relative z-10 h-[60px] px-10 flex items-center border-b border-white/[0.06]">
            <Link
              to="/"
              className="inline-flex items-center w-fit hover:opacity-90 transition"
            >
              <img
                src={logoWhite}
                alt="Kylo"
                className="h-32 w-auto object-contain object-left"
              />
            </Link>
          </header>

          {/* Brand content is vertically centered in the available space
              (matches the form panel's centered position), with a small
              upward translate to compensate for the 60px header strip —
              that way the headline visually aligns with "Welcome back"
              on the right rather than sitting ~30px below it. */}
          <div className="relative z-10 flex-1 flex items-center px-12 py-12">
            <div className="max-w-md -translate-y-8">
              <span className="inline-flex items-center gap-2 text-[12px] font-medium tracking-tight text-neutral-100 bg-white/[0.04] ring-1 ring-white/10 rounded-full px-3 py-1.5 mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-400" />
                Built for Indian SMBs
              </span>
              <h2 className="text-4xl xl:text-[2.85rem] font-semibold tracking-tighter-num leading-[1.08] text-white">
                Your AI support team,
                <br />
                live in an afternoon.
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-neutral-400 max-w-md">
                Train an AI agent on your website and docs, deploy to your site or
                WhatsApp, and hand off to a human the moment it matters. INR
                pricing, GST invoices, Razorpay checkout.
              </p>

              <ul className="mt-7 space-y-3.5 text-[14px] text-neutral-200">
                <li className="flex items-center gap-3">
                  <span className="inline-flex w-8 h-8 rounded-lg bg-white/[0.04] ring-1 ring-white/10 items-center justify-center flex-shrink-0">
                    <Globe className="w-4 h-4 text-neutral-300" />
                  </span>
                  Web widget + WhatsApp from one dashboard
                </li>
                <li className="flex items-center gap-3">
                  <span className="inline-flex w-8 h-8 rounded-lg bg-white/[0.04] ring-1 ring-white/10 items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-4 h-4 text-neutral-300" />
                  </span>
                  GST tax invoices and Razorpay billing, built in
                </li>
                <li className="flex items-center gap-3">
                  <span className="inline-flex w-8 h-8 rounded-lg bg-white/[0.04] ring-1 ring-white/10 items-center justify-center flex-shrink-0">
                    <Zap className="w-4 h-4 text-neutral-300" />
                  </span>
                  gpt-4o and gpt-4o-mini, switchable per bot
                </li>
              </ul>
            </div>
          </div>

          {/* Stats footer — absolute at the bottom of the panel so it
              doesn't compete with the centered brand content above. */}
          <div className="absolute z-10 bottom-12 left-12 right-12 flex items-center gap-10">
            <div>
              <p className="text-2xl font-semibold tnum text-white">3,200+</p>
              <p className="text-xs text-neutral-400 mt-0.5">
                businesses onboarded
              </p>
            </div>
            <div className="h-10 w-px bg-white/10" />
            <div>
              <p className="text-2xl font-semibold tnum text-white">1.4M</p>
              <p className="text-xs text-neutral-400 mt-0.5">
                conversations / month
              </p>
            </div>
          </div>
        </aside>

        {/* ────────────────── Right: form panel ────────────────── */}
        <main className="relative flex flex-col">
          {/* Top utility bar */}
          <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-end gap-3 px-6 sm:px-10 pt-6">
            {/* Mobile brand mark — only when left panel hidden */}
            <Link
              to="/"
              className="lg:hidden mr-auto flex items-center hover:opacity-80 transition"
            >
              <img
                src={isDark ? logoWhite : logoBlack}
                alt="Kylo"
                className="h-10 w-auto object-contain object-left"
              />
            </Link>

            <span className="hidden sm:inline text-sm text-text-muted">
              {cta.text}
            </span>
            <Link
              to={cta.to}
              className="inline-flex items-center text-sm font-medium px-3.5 py-1.5 rounded-lg bg-surface text-text border border-border hover:border-border-strong hover:bg-surface-muted transition"
            >
              {cta.label}
            </Link>
            <button
              type="button"
              onClick={toggle}
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface text-text-muted border border-border hover:text-text hover:border-border-strong hover:bg-surface-muted transition"
            >
              {isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Form slot — vertically centered in the full viewport */}
          <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-10 py-16">
            <div className="w-full max-w-md anim-fade-up">
              <Outlet context={{ isDark }} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
