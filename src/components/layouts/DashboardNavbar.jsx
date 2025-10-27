import React, { useState, useRef, useEffect } from "react";
import {
  Menu,
  X,
  LogOut,
  User,
  Flag,
  FileText,
  HelpCircle,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import logo from "../../assets/kylo-logo.png";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function DashboardNavbar({ sidebarOpen, setSidebarOpen }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [theme, setTheme] = useState("light");
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  // ✅ Auth Context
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

  // === Helper to get initials (from name or email)
  const getInitial = () => {
    if (!user) return "U";
    if (user.full_name) return user.full_name.charAt(0).toUpperCase();
    if (user.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  // === Get readable name/email from decoded token or backend fields
  const userName = user?.full_name || user?.name || "User";
  const userEmail = user?.email || "user@example.com";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      <div className="flex items-center justify-between px-4 sm:px-6 h-[60px]">
        {/* === Left Section === */}
        <div className="flex items-center gap-3">
          {/* === Mobile Sidebar Toggle === */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSidebarOpen(!sidebarOpen);
            }}
            data-sidebar-toggle
            className="relative md:hidden p-1.5 transition-transform duration-500 transform-gpu z-[100]"
            aria-label={sidebarOpen ? "Close menu" : "Open menu"}
          >
            <div
              className={`transition-all duration-500 ease-in-out absolute ${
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
            className="h-8 w-auto object-contain hidden md:block"
          />
        </div>

        {/* === Center Section (only on mobile) === */}
        <div className="absolute left-1/2 transform -translate-x-1/2 md:hidden">
          <img src={logo} alt="Kylo Logo" className="h-7 w-auto object-contain" />
        </div>

        {/* === Right Section === */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-3 hover:opacity-80 transition"
          >
            {/* ✅ Dynamic Avatar */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-sm font-medium uppercase">
              {getInitial()}
            </div>
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-100 py-2 z-50">
              {/* ✅ User Info */}
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-900">{userName}</p>
                <p className="text-sm text-gray-500 truncate">{userEmail}</p>
              </div>

              {/* === Theme Switcher === */}
              <div className="px-4 py-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  {[Sun, Moon, Monitor].map((Icon, i) => {
                    const keys = ["light", "dark", "system"];
                    const key = keys[i];
                    return (
                      <button
                        key={key}
                        onClick={() => setTheme(key)}
                        className={`flex-1 p-2 rounded-md transition-colors ${
                          theme === key ? "bg-gray-100" : "hover:bg-gray-50"
                        }`}
                      >
                        <Icon className="w-4 h-4 mx-auto text-gray-700" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* === Dropdown Links === */}
              <div className="py-1">
                {[
                  { Icon: User, label: "Your profile", path: "/profile" },
                  { Icon: Flag, label: "Feature flags" },
                  { Icon: FileText, label: "Terms & policies" },
                  { Icon: HelpCircle, label: "Help" },
                ].map(({ Icon, label, path }) => (
                  <button
                    key={label}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                    onClick={() => {
                      setDropdownOpen(false);
                      if (path) navigate(path);
                    }}
                  >
                    <Icon className="w-4 h-4" /> {label}
                  </button>
                ))}
              </div>

              {/* ✅ Logout */}
              <div className="border-t border-gray-100 pt-1">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                >
                  <LogOut className="w-4 h-4" /> Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
