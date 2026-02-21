// src/context/AuthContext.jsx
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { jwtDecode } from "jwt-decode";
import kyloAPI from "../api/axiosClient";

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TOKEN_KEYS = { access: "access", refresh: "refresh" };

const getAccessToken  = () => localStorage.getItem(TOKEN_KEYS.access);
const getRefreshToken = () => localStorage.getItem(TOKEN_KEYS.refresh);
const setAccessToken  = (token) => localStorage.setItem(TOKEN_KEYS.access, token);
const setRefreshToken = (token) => localStorage.setItem(TOKEN_KEYS.refresh, token);
const clearTokens     = () => {
  localStorage.removeItem(TOKEN_KEYS.access);
  localStorage.removeItem(TOKEN_KEYS.refresh);
};

const isTokenExpired = (token) => {
  try {
    const { exp } = jwtDecode(token);
    return exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Merge partial fields into user state ────────────────────────────────────
  const updateUser = useCallback((updatedFields) => {
    setUser((prev) => (prev ? { ...prev, ...updatedFields } : prev));
  }, []);

  // ── Logout ──────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    window.location.href = "/login";
  }, []);

  // ── Refresh access token via refresh token ──────────────────────────────────
  const refreshAccessToken = useCallback(async () => {
    const refresh = getRefreshToken();
    if (!refresh) {
      logout();
      return null;
    }
    try {
      const { data } = await kyloAPI.post("/auth/token/refresh/", { refresh });
      setAccessToken(data.access);
      return data.access;
    } catch (err) {
      console.error("❌ Token refresh failed:", err);
      logout();
      return null;
    }
  }, [logout]);

  // ── Fetch full user profile from backend ────────────────────────────────────
  const fetchUserProfile = useCallback(async () => {
    try {
      const { data } = await kyloAPI.get("/users/me/");
      setUser(data);
      return data;
    } catch (err) {
      console.error("❌ Failed to fetch user profile:", err);

      // Fallback: hydrate minimal user from decoded token
      const access = getAccessToken();
      if (access && !isTokenExpired(access)) {
        try {
          const decoded = jwtDecode(access);
          console.warn("⚠️ Using decoded token as fallback for user state");
          setUser({ email: decoded.email, id: decoded.user_id });
          return;
        } catch {
          console.error("❌ Token decode failed");
        }
      }

      logout();
    }
  }, [logout]);

  // ── Login — store tokens then load profile ──────────────────────────────────
  const login = useCallback(async (tokens) => {
    setAccessToken(tokens.access);
    setRefreshToken(tokens.refresh);
    await fetchUserProfile();
  }, [fetchUserProfile]);

  // ── Boot: check stored token on app mount ───────────────────────────────────
  useEffect(() => {
    const initialize = async () => {
      const access = getAccessToken();

      if (!access) {
        setLoading(false);
        return;
      }

      try {
        if (isTokenExpired(access)) {
          const newToken = await refreshAccessToken();
          if (!newToken) return; // logout already called inside refreshAccessToken
        }
        await fetchUserProfile();
      } catch (err) {
        console.error("❌ Auth initialization failed:", err);
        logout();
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