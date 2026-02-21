// src/pages/dashboard/profile/components/ProfileSidebar.jsx
import React from "react";
import { Camera, LogOut, User, Lock, Bell, CreditCard, HelpCircle } from "lucide-react";
import NavItem from "./NavItem";

export const SECTIONS = [
  { id: "profile",       label: "Profile",        icon: User },
  { id: "security",      label: "Security",        icon: Lock },
  { id: "notifications", label: "Notifications",   icon: Bell },
  { id: "subscription",  label: "Subscription",    icon: CreditCard },
  { id: "help",          label: "Help & Support",  icon: HelpCircle },
];

export default function ProfileSidebar({ user, activeSection, onSectionChange, onLogout }) {
  const userName  = user?.full_name || user?.name || "User";
  const userEmail = user?.email || "";

  const getInitials = () => {
    if (user?.full_name) {
      return user.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  return (
    <div className="w-56 flex-shrink-0">
      {/* ── Avatar Card ── */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5 mb-4 text-center">
        <div className="relative inline-block mb-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0D7FFF] to-indigo-600 text-white flex items-center justify-center text-xl font-bold uppercase shadow-lg shadow-blue-100 select-none">
            {getInitials()}
          </div>
          {/* Avatar upload trigger — wire to file input when ready */}
          <button
            className="absolute -bottom-2 -right-2 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-sm hover:bg-gray-50 transition"
            title="Change avatar"
          >
            <Camera className="w-3 h-3 text-gray-500" />
          </button>
        </div>
        <p className="text-sm font-semibold text-gray-900 truncate">{userName}</p>
        <p className="text-xs text-gray-400 truncate mt-0.5">{userEmail}</p>
        <span className="inline-flex items-center gap-1.5 mt-3 bg-indigo-50 text-indigo-700 text-[11px] font-semibold px-3 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block" />
          {user?.plan || "Free Plan"}
        </span>
      </div>

      {/* ── Nav Links ── */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-2">
        <div className="space-y-0.5">
          {SECTIONS.map(({ id, label, icon }) => (
            <NavItem
              key={id}
              icon={icon}
              label={label}
              active={activeSection === id}
              onClick={() => onSectionChange(id)}
            />
          ))}
        </div>
        <div className="border-t border-gray-100 mt-2 pt-2">
          <NavItem
            icon={LogOut}
            label="Log out"
            danger
            onClick={onLogout}
          />
        </div>
      </div>
    </div>
  );
}