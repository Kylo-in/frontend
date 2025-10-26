// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import kyloAPI from "../api/axiosClient";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const decodeToken = (token) => {
    try {
      return jwtDecode(token);
    } catch {
      return null;
    }
  };

  const logout = useCallback(() => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setUser(null);
    setTimeout(() => (window.location.href = "/login"), 100);
  }, []);

  // ✅ Fetch user details
  const fetchUserProfile = useCallback(async () => {
    const access = localStorage.getItem("access");
    if (!access) return;

    try {
      const res = await kyloAPI.get("/auth/me/");
      setUser(res.data);
    } catch (err) {
      console.warn("Failed to fetch user info, using decoded token instead.");
      const decoded = decodeToken(access);
      if (decoded && decoded.exp * 1000 > Date.now()) setUser(decoded);
      else logout();
    } finally {
      // ✅ Always stop loading, even on error
      setLoading(false);
    }
  }, [logout]);

  // ✅ Initialize user
  useEffect(() => {
    const access = localStorage.getItem("access");
    if (access) {
      const decoded = decodeToken(access);
      if (decoded && decoded.exp * 1000 > Date.now()) {
        fetchUserProfile();
      } else {
        logout();
        setLoading(false); // ✅ Stop spinner if token invalid
      }
    } else {
      setLoading(false); // ✅ Stop spinner if no token
    }
  }, [fetchUserProfile, logout]);

  const login = async (tokens) => {
    localStorage.setItem("access", tokens.access);
    localStorage.setItem("refresh", tokens.refresh);
    await fetchUserProfile();
  };

  const refreshAccessToken = useCallback(async () => {
    const refresh = localStorage.getItem("refresh");
    if (!refresh) return logout();
    try {
      const res = await kyloAPI.post("/auth/token/refresh/", { refresh });
      localStorage.setItem("access", res.data.access);
      return res.data.access;
    } catch {
      logout();
    }
  }, [logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        logout,
        refreshAccessToken,
        isAuthenticated: !!user,
      }}
    >
      {loading ? (
        <div className="w-full h-screen flex items-center justify-center bg-gray-50">
          <p className="text-gray-600 text-sm">Loading user session...</p>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
