// src/features/profile/ProfilePage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

// Layout
import ProfileSidebar, { SECTIONS } from "./components/ProfileSidebar";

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

// Page-level copy keyed by tab. The sidebar handles the section nav; this
// is the heading + subtitle at the top of the content column.
const PAGE_COPY = {
  profile:       { heading: "Account",       sub: "Manage your profile, security and notification preferences." },
  security:      { heading: "Security",      sub: "Password, sessions and account access." },
  notifications: { heading: "Notifications", sub: "Choose what we email you about." },
  subscription:  { heading: "Subscription",  sub: "Your plan, usage and billing history." },
  help:          { heading: "Help & support",sub: "Docs, guides and a direct line to the team." },
};

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Initialise from ?tab= query param (supports deep-linking from TrialBanner)
  const getInitialTab = () => {
    const params = new URLSearchParams(location.search);
    const tab    = params.get("tab");
    return SECTION_MAP[tab] ? tab : "profile";
  };

  const [activeSection, setActiveSection] = useState(getInitialTab);

  // Keep in sync if the URL changes (e.g. back-forward navigation)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab    = params.get("tab");
    if (tab && SECTION_MAP[tab]) {
      setActiveSection(tab);
    }
  }, [location.search]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleSectionChange = (section) => {
    setActiveSection(section);
    // Update URL without reloading
    navigate(`/profile?tab=${section}`, { replace: true });
  };

  // Dynamically render the active section
  const ActiveSection = SECTION_MAP[activeSection] || ProfileSection;
  const copy = PAGE_COPY[activeSection] || PAGE_COPY.profile;
  const activeLabel = SECTIONS.find((s) => s.id === activeSection)?.label || "Profile";

  return (
    <div className="page">
      <div className="max-w-screen-2xl mx-auto">
        {/* Breadcrumb + heading */}
        <div className="mb-6">
          <div className="flex items-center gap-1.5 text-[12.5px] text-[var(--ink-500)] mb-1">
            <span className="text-[var(--ink-500)]">Settings</span>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-400)]" />
            <span className="text-[var(--ink-800)] font-medium">{activeLabel}</span>
          </div>
          <h1 className="text-[26px] font-bold tracking-tight text-[var(--ink-900)] leading-tight">
            {copy.heading}
          </h1>
          <p className="text-[13.5px] text-[var(--ink-500)] mt-1">{copy.sub}</p>
        </div>

        <div className="flex gap-6 w-full">
          {/* ── Sidebar ── */}
          <ProfileSidebar
            user={user}
            activeSection={activeSection}
            onSectionChange={handleSectionChange}
            onLogout={handleLogout}
          />

          {/* ── Content ── */}
          <div className="flex-1 min-w-0">
            <ActiveSection user={user} updateUser={updateUser} />
          </div>
        </div>
      </div>
    </div>
  );
}
