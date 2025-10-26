import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import DashboardSidebar from "./DashboardSidebar";
import DashboardNavbar from "./DashboardNavbar";
import WelcomeModal from "../ui/WelcomeModal";
import { useAuth } from "../../context/AuthContext";
import kyloAPI from "../../api/axiosClient";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const { user, setUser } = useAuth();

  // ✅ Show welcome modal on first login
  useEffect(() => {
    // Debug logging
    console.log('🔍 User data:', user);
    console.log('🔍 is_first_login:', user?.is_first_login);
    
    if (user?.is_first_login === true) {
      console.log('✅ Showing welcome modal');
      setShowWelcome(true);
    }
  }, [user]);

  const handleCloseWelcome = async () => {
    setShowWelcome(false);
    
    // Update local state immediately
    setUser((prev) => ({ ...prev, is_first_login: false }));

    // Tell backend the modal was shown
    try {
      await kyloAPI.post("/auth/first-login-complete/");
      console.log('✅ First login marked complete on backend');
    } catch (err) {
      console.warn("Failed to mark first login complete:", err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNavbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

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

      {/* 🌟 Welcome Modal */}
      {showWelcome && <WelcomeModal onClose={handleCloseWelcome} user={user} />}
    </div>
  );
}