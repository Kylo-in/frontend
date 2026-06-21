// src/services/apiClient.js
// Base axios instance. Auth model (Option B):
//   • access token  — in memory (authToken.js), sent as a Bearer header
//   • refresh token — httpOnly cookie the browser manages; never touched by JS
//
// 401 → single-flight refresh (reads the refresh cookie) → retry once → logout.
// The refresh is de-duplicated via a shared promise so concurrent 401s don't
// each fire a refresh (which, with refresh-token rotation, would blacklist each
// other and force spurious logouts).

import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { getAccessToken, setAccessToken, clearAccessToken } from "./authToken";
import { API_BASE_URL } from "@/config/api";

const REFRESH_PATH = "/auth/token/refresh/";

// Treat a token as expired slightly early so we refresh before it lapses
// mid-flight (clock skew + request latency).
const EXPIRY_SKEW_MS = 10_000;

function isAccessExpired(token) {
  try {
    const { exp } = jwtDecode(token);
    return Date.now() >= exp * 1000 - EXPIRY_SKEW_MS;
  } catch {
    return true;
  }
}

// ─── Instance ─────────────────────────────────────────────────
// Base URL is the single env-driven source of truth — see src/config/api.js
// (set VITE_API_URL for production; dev derives a same-site URL).
const kyloAPI = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,   // send/receive the httpOnly refresh cookie
});

// ─── Single-flight refresh ────────────────────────────────────
// Returns a promise resolving to a fresh access token. Concurrent callers
// share the one in-flight request. Uses a bare axios call (not kyloAPI) so it
// can't recurse through the interceptors below.
let refreshPromise = null;

export function refreshAccess() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${kyloAPI.defaults.baseURL}${REFRESH_PATH}`, {}, { withCredentials: true })
      .then((res) => {
        const access = res.data?.access || null;
        setAccessToken(access);
        return access;
      })
      .catch((err) => {
        clearAccessToken();
        throw err;
      })
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

// ─── Request interceptor — attach (and proactively renew) the token ──────
// If the in-memory access token is expired, refresh it BEFORE sending so a
// burst of concurrent requests doesn't each 401-then-retry. This still routes
// through the single-flight refreshAccess(), so all callers share one network
// refresh — no parallel rotation, no self-blacklisting.
kyloAPI.interceptors.request.use(async (config) => {
  let access = getAccessToken();
  if (access && isAccessExpired(access)) {
    try {
      access = await refreshAccess();
    } catch {
      access = null;   // refresh failed — let the request 401 and unwind below
    }
  }
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

// ─── Response interceptor — 402 limit event + 401 refresh/retry ─
// 402 broadcasts 'kylo:limit-reached' so any page can pop the UpgradeModal.
kyloAPI.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 402) {
      try {
        const data = error.response.data || {};
        window.dispatchEvent(new CustomEvent("kylo:limit-reached", {
          detail: {
            code:    data.code || "subscription_required",
            message: data.detail || data.message || "",
            url:     originalRequest?.url || "",
          },
        }));
      } catch (e) { /* best-effort */ }
    }

    const isRefreshCall = originalRequest?.url?.includes(REFRESH_PATH);

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isRefreshCall) {
      originalRequest._retry = true;
      try {
        const token = await refreshAccess();
        if (!token) throw new Error("No access token after refresh");
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return kyloAPI(originalRequest);
      } catch (err) {
        // Refresh failed → session is over.
        clearAccessToken();
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  }
);

export default kyloAPI;
