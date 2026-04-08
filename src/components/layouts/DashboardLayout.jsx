// src/components/layouts/DashboardLayout.jsx
//
// Migrated from hardcoded Tailwind colors → Kylo design system.
//
// BEFORE → AFTER
// ──────────────────────────────────────────────────────────────
//  bg-gray-50  → bg-neutral-50
// ──────────────────────────────────────────────────────────────
//
// md:ml-16 / md:ml-64 are layout spacing values, not color
// tokens — they stay as-is.

import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import DashboardSidebar from "./DashboardSidebar";
import DashboardNavbar from "./DashboardNavbar";
import WelcomeModal from "../ui/WelcomeModal";
import { useAuth } from "../../context/AuthContext";
import kyloAPI from "../../api/axiosClient";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen]   = useState(false);
  const [collapsed, setCollapsed]       = useState(false);
  const [showWelcome, setShowWelcome]   = useState(false);
  const { user, setUser }               = useAuth();

  useEffect(() => {
    console.log('🔍 User data:', user);
    console.log('🔍 is_first_login:', user?.is_first_login);

    if (user?.is_first_login === true) {
      console.log('✅ Showing welcome modal');
      setShowWelcome(true);
    }
  }, [user]);

  const handleCloseWelcome = async () => {
    setShowWelcome(false);
    setUser((prev) => ({ ...prev, is_first_login: false }));

    try {
      await kyloAPI.post("/auth/first-login-complete/");
      console.log('✅ First login marked complete on backend');
    } catch (err) {
      console.warn("Failed to mark first login complete:", err);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <DashboardNavbar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div className="flex">
        <DashboardSidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
        />

        <main
          className={`flex-1 p-6 mt-[60px] transition-all duration-300 ${
            collapsed ? "md:ml-16" : "md:ml-64"
          }`}
        >
          <Outlet />
        </main>
      </div>

      {showWelcome && (
        <WelcomeModal onClose={handleCloseWelcome} user={user} />
      )}
    </div>
  );
}