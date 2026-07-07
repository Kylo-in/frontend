// src/lib/confirm.js
// Project-wide confirm dialog — the styled replacement for window.confirm.
// Same portal mechanism as src/lib/toast.js.
//
//   import { confirm } from "@/lib/confirm";
//   const ok = await confirm({
//     title: "Delete conversation?",
//     message: "Its messages are removed too. This can't be undone.",
//     confirmLabel: "Delete",          // optional, default "Confirm"
//     danger: true,                    // optional, default true (red button)
//   });
//   if (!ok) return;
//
// Also accepts a bare string for drop-in migration: confirm("Sure?").

import React from "react";
import { createRoot } from "react-dom/client";
import ConfirmDialog from "../components/common/ConfirmDialog";

const h = React.createElement;
const HOST_ID = "kylo-confirm-host";

function ensureHost() {
  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = HOST_ID;
    document.body.appendChild(host);
  }
  return host;
}

export function confirm(options) {
  const opts = typeof options === "string"
    ? { title: "Are you sure?", message: options }
    : options;

  return new Promise((resolve) => {
    const host = ensureHost();
    const slot = document.createElement("div");
    host.appendChild(slot);
    const root = createRoot(slot);

    const close = (result) => {
      try { root.unmount(); } catch { /* noop */ }
      if (slot.parentNode) slot.parentNode.removeChild(slot);
      resolve(result);
    };

    root.render(h(ConfirmDialog, {
      ...opts,
      onConfirm: () => close(true),
      onCancel:  () => close(false),
    }));
  });
}

export default confirm;
