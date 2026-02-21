// src/pages/dashboard/profile/index.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";

// Layout
import ProfileSidebar from "./components/ProfileSidebar";

// Sections
import ProfileSection      from "./sections/ProfileSection";
import SecuritySection     from "./sections/SecuritySection";
import NotificationsSection from "./sections/NotificationsSection";
import SubscriptionSection from "./sections/SubscriptionSection";
import HelpSection         from "./sections/HelpSection";

// ─── Section renderer map ─────────────────────────────────────────────────────
const SECTION_MAP = {
  profile:       ProfileSection,
  security:      SecuritySection,
  notifications: NotificationsSection,
  subscription:  SubscriptionSection,
  help:          HelpSection,
};

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("profile");
  console.log(user);
  
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Dynamically render the active section
  const ActiveSection = SECTION_MAP[activeSection] || ProfileSection;

  return (
    <div className="flex gap-6 w-full max-w-7xl mx-auto px-6 py-8">
      {/* ── Sidebar ── */}
      <ProfileSidebar
        user={user}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        onLogout={handleLogout}
      />

      {/* ── Content ── */}
      <div className="flex-1 min-w-0">
        <ActiveSection user={user} updateUser={updateUser} />
      </div>
    </div>
  );
}