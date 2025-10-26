import React from "react";
import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import logo from "../../assets/logo.svg";

export default function AuthLayout() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* === Background Gradient Glows === */}
      <motion.div
        animate={{ opacity: [0.08, 0.15, 0.08], scale: [1, 1.1, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-24 right-20 w-80 h-80 bg-blue-400 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ opacity: [0.08, 0.15, 0.08], scale: [1.2, 1, 1.2] }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 2,
        }}
        className="absolute bottom-24 left-20 w-80 h-80 bg-indigo-400 rounded-full blur-3xl"
      />

      {/* === Sticky Navbar (like OpenAI) === */}
      <header className="fixed top-0 left-0 w-full z-50 bg-transparent backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl py-4 flex items-center justify-start">
          <a
            href="/"
            className="flex items-center hover:opacity-90 transition-opacity"
          >
            <img
              src={logo}
              alt="Kylo Logo"
              className="w-20 h-11 object-contain"
            />
            <span className="text-2xl font-bold text-gray-700">Kylo Platform</span>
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
      <footer className="relative z-10 w-full text-center py-6 text-sm text-gray-500 bg-transparent">
        <p>
          © {new Date().getFullYear()}{" "}
          <span className="font-semibold text-gray-700">Kylo</span>. All rights
          reserved.
        </p>
      </footer>
    </div>
  );
}
