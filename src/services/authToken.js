// src/services/authToken.js
//
// In-memory access token store.
//
// The access token is held ONLY in this module variable — never in
// localStorage/sessionStorage/cookies — so XSS can't exfiltrate a persistent
// credential. It's short-lived (30 min) and vanishes on reload. The long-lived
// refresh token lives in an httpOnly cookie the browser manages; on reload the
// app calls /auth/token/refresh/ to mint a fresh access token (see apiClient).

let accessToken = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (t) => { accessToken = t || null; };
export const clearAccessToken = () => { accessToken = null; };

// ── One-time migration cleanup ────────────────────────────────────────────────
// Older builds persisted the access + refresh tokens in localStorage. Wipe any
// leftovers on startup so a previously-issued (and still-valid) token can't keep
// sitting there, XSS-readable. This runs as a side effect when the module is
// first imported (apiClient imports it app-wide), i.e. before React mounts.
export const purgeLegacyTokens = () => {
  try {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
  } catch { /* storage unavailable — nothing to clean */ }
};

purgeLegacyTokens();
