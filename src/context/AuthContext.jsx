// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import kyloAPI from "../api/axiosClient";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // -------------------------
  // 🔓 Logout
  // -------------------------
  const logout = useCallback(() => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setUser(null);
    window.location.href = "/login";
  }, []);

  // -------------------------
  // 👤 Fetch User Profile from /auth/me/
  // -------------------------
  const fetchUserProfile = useCallback(async () => {
    try {
      const res = await kyloAPI.get("/auth/me/");
      console.log("📥 Fetched user profile:", res.data);
      setUser(res.data);
      return res.data;
    } catch (err) {
      console.error("❌ Failed to fetch user profile:", err);
      
      // Fallback to decoded token if API fails
      const access = localStorage.getItem("access");
      if (access) {
        try {
          const decoded = jwtDecode(access);
          if (decoded.exp * 1000 > Date.now()) {
            console.warn("⚠️ Using decoded token as fallback");
            setUser({ email: decoded.email, id: decoded.user_id });
            return;
          }
        } catch (decodeErr) {
          console.error("❌ Token decode failed:", decodeErr);
        }
      }
      
      logout();
    }
  }, [logout]);

  // -------------------------
  // 🔄 Refresh Access Token
  // -------------------------
  const refreshAccessToken = useCallback(async () => {
    const refresh = localStorage.getItem("refresh");
    if (!refresh) {
      logout();
      return null;
    }

    try {
      const res = await kyloAPI.post("/auth/token/refresh/", { refresh });
      localStorage.setItem("access", res.data.access);
      console.log("🔄 Token refreshed successfully");
      return res.data.access;
    } catch (err) {
      console.error("❌ Token refresh failed:", err);
      logout();
      return null;
    }
  }, [logout]);

  // -------------------------
  // 🔐 Login
  // -------------------------
  const login = useCallback(async (tokens) => {
    localStorage.setItem("access", tokens.access);
    localStorage.setItem("refresh", tokens.refresh);
    console.log("✅ Tokens stored in localStorage");

    // Fetch fresh user data from backend
    await fetchUserProfile();
  }, [fetchUserProfile]);

  // -------------------------
  // 🚀 Initialize on Mount
  // -------------------------
  useEffect(() => {
    const initializeAuth = async () => {
      const access = localStorage.getItem("access");
      
      if (!access) {
        console.log("ℹ️ No access token found");
        setLoading(false);
        return;
      }

      try {
        const decoded = jwtDecode(access);
        const isExpired = decoded.exp * 1000 <= Date.now();
        
        if (isExpired) {
          console.log("⏰ Token expired, attempting refresh...");
          await refreshAccessToken();
        }
        
        await fetchUserProfile();
      } catch (err) {
        console.error("❌ Auth initialization failed:", err);
        logout();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, [fetchUserProfile, refreshAccessToken, logout]);

  const value = {
    user,
    setUser,
    loading,
    login,
    logout,
    refreshAccessToken,
    fetchUserProfile,
    isAuthenticated: !!user,
  };

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent mb-4"></div>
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

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};