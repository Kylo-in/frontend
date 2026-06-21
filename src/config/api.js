// src/config/api.js
// ─────────────────────────────────────────────────────────────
// Single source of truth for the backend API base URL.
// Every service/component that talks to the API imports API_BASE_URL from here,
// so the URL is configured in ONE place (env) instead of being hardcoded in
// each file.
//
//   • Production: set VITE_API_URL in the build environment (Vite inlines
//     VITE_* at BUILD time), e.g.
//         VITE_API_URL=https://api.kylo.in/api/v1
//   • Dev (VITE_API_URL unset): we derive a SAME-HOST url. The refresh token is
//     an httpOnly SameSite=Lax cookie keyed to the registrable domain, so the
//     API must be same-site as the page — a localhost page calling a 127.0.0.1
//     API is cross-site and the browser drops the cookie, logging users out on
//     every reload. Deriving from window.location keeps dev same-site whether
//     you open the app on localhost or 127.0.0.1.
// ─────────────────────────────────────────────────────────────
function resolveApiBaseUrl() {
  const fromEnv = import.meta.env.VITE_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");   // strip trailing slash(es)
  if (typeof window !== "undefined" && window.location) {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:8000/api/v1`;
  }
  return "http://localhost:8000/api/v1";
}

export const API_BASE_URL = resolveApiBaseUrl();
