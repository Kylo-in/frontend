import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  LogOut,
  User,
  Flag,
  FileText,
  HelpCircle,
} from "lucide-react";
import logo from "../../assets/kylo-logo.png";
import { useAuth } from "../../context/AuthContext";

const DROPDOWN_ITEMS = [
  {
    icon: User,
    label: "Your profile",
    path: "/profile",
  },
  {
    icon: Flag,
    label: "Feature flags",
    path: "/feature-flags",
  },
  {
    icon: FileText,
    label: "Terms & policies",
    path: "/terms",
  },
  {
    icon: HelpCircle,
    label: "Help",
    path: "/help",
  },
];

export default function DashboardNavbar({ sidebarOpen, setSidebarOpen }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // === Close dropdown when clicking outside ===
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // === Get first character initial from name or email ===
  const getInitial = () => {
    if (!user) return "U";
    if (user.full_name) return user.full_name.charAt(0).toUpperCase();
    if (user.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  const userName = user?.full_name || user?.name || "User";
  const userEmail = user?.email || "user@example.com";

  const handleNavItem = (path) => {
    setDropdownOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-100">
      <div className="flex items-center justify-between px-4 sm:px-6 h-[60px]">

        {/* === Left: Sidebar Toggle + Desktop Logo === */}
        <div className="flex items-center gap-3">
          {/* Mobile Sidebar Toggle */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSidebarOpen(!sidebarOpen);
            }}
            data-sidebar-toggle
            className="relative md:hidden p-1.5 z-[100]"
            aria-label={sidebarOpen ? "Close menu" : "Open menu"}
          >
            <div
              className={`absolute transition-all duration-500 ease-in-out ${
                sidebarOpen
                  ? "opacity-0 scale-0 rotate-90"
                  : "opacity-100 scale-100 rotate-0"
              }`}
            >
              <Menu className="w-5 h-5 text-gray-700" />
            </div>
            <div
              className={`transition-all duration-500 ease-in-out ${
                sidebarOpen
                  ? "opacity-100 scale-100 rotate-0"
                  : "opacity-0 scale-0 -rotate-90"
              }`}
            >
              <X className="w-5 h-5 text-gray-700" />
            </div>
          </button>

          {/* Desktop Logo */}
          <img
            src={logo}
            alt="Kylo Logo"
            className="h-12 w-auto object-contain hidden md:block"
          />
        </div>

        {/* === Center: Mobile Logo === */}
        <div className="absolute left-1/2 -translate-x-1/2 md:hidden">
          <img src={logo} alt="Kylo Logo" className="h-8 w-auto object-contain" />
        </div>

        {/* === Right: Avatar + Dropdown === */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center hover:opacity-80 transition"
            aria-label="Open user menu"
            aria-expanded={dropdownOpen}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-sm font-medium uppercase select-none">
              {getInitial()}
            </div>
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-100 py-2 z-50">

              {/* User Info */}
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-900 truncate">{userName}</p>
                <p className="text-sm text-gray-500 truncate">{userEmail}</p>
              </div>

              {/* Nav Items */}
              <div className="py-1">
                {DROPDOWN_ITEMS.map(({ icon: Icon, label, path }) => (
                  <button
                    key={label}
                    onClick={() => handleNavItem(path)}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Logout */}
              <div className="border-t border-gray-100 pt-1">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}