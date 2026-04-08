// src/components/layouts/AuthLayout.jsx
//
// Migrated from hardcoded Tailwind colors → Kylo design system.
//
// BEFORE → AFTER
// ──────────────────────────────────────────────────────────────
//  bg-gradient-to-br from-blue-50 via-white to-indigo-50
//    → from-primary-50 via-white to-primary-100
//      (indigo-50 doesn't exist in tokens; primary-100 gives the
//       same subtle cool tint on the opposite corner)
//  bg-blue-400 (glow)   → bg-primary-400
//  bg-indigo-400 (glow) → bg-primary-300
//      (no indigo scale in tokens; primary-300 is a lighter blue
//       that reads as a distinct second glow at reduced opacity)
//  border-gray-100      → border-neutral-200
//  text-2xl font-bold   → text-h4 font-bold  (24px, same as text-2xl)
//  text-gray-700        → text-neutral-700
//  text-sm text-gray-500 → text-body-small text-neutral-500
//  font-semibold text-gray-700 (footer brand) → font-semibold text-neutral-800
// ──────────────────────────────────────────────────────────────
//
// No new tokens required — all classes are already covered by
// the @theme block in index.css.

import React from "react";
import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import logo from "../../assets/logo.svg";

export default function AuthLayout() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-primary-50 via-white to-primary-100">

      {/* === Background Gradient Glows === */}
      <motion.div
        animate={{ opacity: [0.08, 0.15, 0.08], scale: [1, 1.1, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-24 right-20 w-80 h-80 bg-primary-400 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ opacity: [0.08, 0.15, 0.08], scale: [1.2, 1, 1.2] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute bottom-24 left-20 w-80 h-80 bg-primary-300 rounded-full blur-3xl"
      />

      {/* === Sticky Navbar === */}
      <header className="fixed top-0 left-0 w-full z-50 bg-transparent backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl py-4 flex items-center justify-start">
          <a
            href="/"
            className="flex items-center hover:opacity-90 transition-opacity"
          >
            <img
              // src={logo}
              alt="Kylo Logo"
              className="w-20 h-11 object-contain"
            />
            <span className="text-h4 font-bold text-neutral-700">
              Kylo Platform
            </span>
          </a>
        </div>
      </header>

      {/* === Centered Main Section === */}
      <main className="relative z-10 flex-grow flex items-center justify-center w-full px-4 sm:px-6 pt-28 pb-10">
        <div className="w-full max-w-md md:max-w-lg lg:max-w-xl">
          <Outlet />
        </div>
      </main>

      {/* === Minimal Footer === */}
      <footer className="relative z-10 w-full text-center py-6 text-body-small text-neutral-500 bg-transparent">
        <p>
          © {new Date().getFullYear()}{" "}
          <span className="font-semibold text-neutral-800">Kylo</span>. All rights
          reserved.
        </p>
      </footer>

    </div>
  );
}