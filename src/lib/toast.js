// src/lib/toast.js
// Single project-wide toast wrapper (style guide §6).
//
// All call sites use:
//   import { toast } from "@/lib/toast";
//   toast.success("Saved.");
//   toast.error("Something went wrong.");
//
// Implementation note: we render the existing <Toast /> component
// (src/components/common/Toast.jsx) via a portal. This wrapper
// hides the rendering mechanism so we can swap in react-hot-toast,
// sonner, etc. later without touching feature code.

import React from "react";
import { createRoot } from "react-dom/client";
import Toast from "../components/common/Toast";

// JSX intentionally avoided so this file can stay `.js` (matches the path
// shown in style guide §6: `src/lib/toast.js`).
const h = React.createElement;

const HOST_ID = "kylo-toast-host";

function ensureHost() {
  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = HOST_ID;
    document.body.appendChild(host);
  }
  return host;
}

function show(props) {
  const host       = ensureHost();
  const slot       = document.createElement("div");
  host.appendChild(slot);
  const root       = createRoot(slot);

  const dismiss = () => {
    try { root.unmount(); } catch { /* noop */ }
    if (slot.parentNode) slot.parentNode.removeChild(slot);
  };

  root.render(
    h(Toast, { duration: 3000, ...props, onClose: dismiss })
  );
}

export const toast = {
  success: (msg, opts = {}) => show({ message: msg, type: "success", duration: opts.duration }),
  error:   (msg, opts = {}) => show({ message: msg, type: "error",   duration: opts.duration }),
  info:    (msg, opts = {}) => show({ message: msg, type: "info",    duration: opts.duration }),
  warning: (msg, opts = {}) => show({ message: msg, type: "warning", duration: opts.duration }),
  // Rich card alert: { title, subtitle, avatar: { initials, color }, duration }
  card:    (opts = {}) => show({ type: "info", duration: 3500, ...opts }),
};

export default toast;
