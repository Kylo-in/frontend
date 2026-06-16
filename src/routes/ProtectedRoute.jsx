// src/routes/ProtectedRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) return <div className="flex h-screen items-center justify-center text-gray-600">Loading...</div>;

  // If not authenticated → redirect to login
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
