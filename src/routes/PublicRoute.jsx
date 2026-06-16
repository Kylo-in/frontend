// src/routes/PublicRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PublicRoute() {
  const { user, loading } = useAuth();

  if (loading) return <div className="flex h-screen items-center justify-center text-gray-600">Loading...</div>;

  // If logged in → redirect to dashboard
  return !user ? <Outlet /> : <Navigate to="/chatbots" replace />;
}
