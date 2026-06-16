// src/context/AuthContext.jsx
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { jwtDecode } from "jwt-decode";
import kyloAPI, { refreshAccess } from "../services/apiClient";
import { getAccessToken, setAccessToken, clearAccessToken } from "../services/authToken";

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Merge partial fields into user state ────────────────────────────────────
  const updateUser = useCallback((updatedFields) => {
    setUser((prev) => (prev ? { ...prev, ...updatedFields } : prev));
  }, []);

  // ── Logout ──────────────────────────────────────────────────────────────────
  // Tells the server to blacklist + clear the refresh cookie, then drops the
  // in-memory access token and redirects.
  const logout = useCallback(async () => {
    try { await kyloAPI.post("/auth/logout/"); } catch { /* best-effort */ }
    clearAccessToken();
    setUser(null);
    window.location.href = "/login";
  }, []);

  // ── Refresh access token (reads the httpOnly refresh cookie) ────────────────
  // Delegates to the single-flight refresh in apiClient so concurrent callers
  // share one request. Returns the new access token, or null on failure.
  const refreshAccessToken = useCallback(async () => {
    try {
      return await refreshAccess();
    } catch (err) {
      console.error("❌ Token refresh failed:", err);
      return null;
    }
  }, []);

  // ── Fetch full user profile from backend ────────────────────────────────────
  const fetchUserProfile = useCallback(async () => {
    try {
      const { data } = await kyloAPI.get("/users/me/");
      setUser(data);
      return data;
    } catch (err) {
      console.error("❌ Failed to fetch user profile:", err);

      // Fallback: hydrate minimal user from the in-memory access token.
      const access = getAccessToken();
      if (access) {
        try {
          const decoded = jwtDecode(access);
          setUser({ email: decoded.email, id: decoded.user_id });
          return;
        } catch { /* fall through */ }
      }
      setUser(null);
    }
  }, []);

  // ── Login — store access in memory then load profile ────────────────────────
  // The refresh token was set as an httpOnly cookie by the server; we only get
  // the access token in the body.
  const login = useCallback(async (tokens) => {
    setAccessToken(tokens?.access);
    await fetchUserProfile();
  }, [fetchUserProfile]);

  // ── Boot: restore session from the refresh cookie on app mount ──────────────
  useEffect(() => {
    const initialize = async () => {
      try {
        // No access token in memory after a reload — try to mint one from the
        // httpOnly refresh cookie. Throws (and we stay logged out) if there's
        // no valid cookie.
        const access = await refreshAccess();
        if (access) await fetchUserProfile();
      } catch {
        // No valid session — remain unauthenticated; route guards send to /login.
        clearAccessToken();
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, []); // intentionally empty — runs once on mount only

  // ── Context value ───────────────────────────────────────────────────────────
  const value = {
    user,
    loading,
    login,
    logout,
    updateUser,
    fetchUserProfile,
    refreshAccessToken,
    isAuthenticated: !!user,
  };

  // ── Loading screen ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent mb-4" />
          <p className="text-gray-600 text-sm">Loading your session...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return context;
};