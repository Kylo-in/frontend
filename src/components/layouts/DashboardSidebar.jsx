// src/components/layouts/DashboardSidebar.jsx
//
// Migrated from hardcoded Tailwind colors → Kylo design system.
//
// BEFORE → AFTER
// ──────────────────────────────────────────────────────────────
//  border-gray-100               → border-neutral-200
//  bg-black/20                   → bg-neutral-900/20
//  shadow-xl                     → shadow-xl  (token key unchanged)
//  bg-indigo-50 text-indigo-700  → bg-primary-50 text-primary-700
//  bg-indigo-100                 → bg-primary-100
//  bg-indigo-500 (active dot)    → bg-primary-500
//  text-gray-600                 → text-neutral-600
//  hover:bg-gray-100             → hover:bg-neutral-100
//  hover:text-gray-900           → hover:text-neutral-800
//  bg-gray-100                   → bg-neutral-100
//  group-hover:bg-gray-200       → group-hover:bg-neutral-200
//  bg-gray-900 (tooltip)         → bg-neutral-900
//  text-sm font-medium           → text-body-small font-medium
//  text-xs (tooltip)             → text-caption
// ──────────────────────────────────────────────────────────────

import React, { useState, useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { MessageSquare, BarChart3, Settings, ChevronLeft } from "lucide-react";

export default function DashboardSidebar({ sidebarOpen, setSidebarOpen, collapsed, setCollapsed }) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const sidebarRef = useRef(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!isMobile || !sidebarOpen) return;
    const handleClickOutside = (e) => {
      if (e.target.closest('[data-sidebar-toggle]')) return;
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setSidebarOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobile, sidebarOpen, setSidebarOpen]);

  const menuItems = [
    { name: "Chatbots",  icon: MessageSquare, path: "/chatbots"            },
    { name: "Analytics", icon: BarChart3,     path: "/dashboard/analytics" },
    { name: "Settings",  icon: Settings,      path: "/dashboard/settings"  },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-neutral-900/20 backdrop-blur-sm transition-all duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        ref={sidebarRef}
        className={`fixed left-0 top-[60px] z-40 flex flex-col bg-white border-r border-neutral-200
          transition-all duration-300 ease-in-out
          ${isMobile ? "w-64 shadow-xl" : collapsed ? "w-16" : "w-64"}
          ${isMobile ? (sidebarOpen ? "translate-x-0" : "-translate-x-full") : "translate-x-0"}
        `}
        style={{ height: "calc(100vh - 60px)" }}
      >

        {/* ── Nav items ─────────────────────────────────────── */}
        <nav className="flex-1 py-4 px-1 space-y-1 overflow-y-auto overflow-x-hidden">
          {menuItems.map(({ name, icon: Icon, path }) => (
            <NavLink
              key={name}
              to={path}
              onClick={() => isMobile && setSidebarOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-body-small font-medium
                 transition-all duration-150
                 ${isActive
                   ? "bg-primary-50 text-primary-700"
                   : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-800"
                 }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Icon container */}
                  <div
                    className={`flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-lg transition-colors duration-150
                      ${isActive
                        ? "bg-primary-100"
                        : "bg-neutral-100 group-hover:bg-neutral-200"
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                  </div>

                  {/* Label */}
                  <span
                    className={`flex-1 whitespace-nowrap transition-all duration-300 ease-in-out
                      ${collapsed && !isMobile ? "opacity-0 w-0 overflow-hidden" : "opacity-100"}
                    `}
                  >
                    {name}
                  </span>

                  {/* Active dot */}
                  {isActive && (!collapsed || isMobile) && (
                    <div className="w-1.5 h-1.5 rounded-full bg-primary-500 flex-shrink-0" />
                  )}

                  {/* Collapsed tooltip */}
                  {collapsed && !isMobile && (
                    <span className="absolute left-full ml-2 px-2 py-1 bg-neutral-900 text-white text-caption rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50">
                      {name}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* ── Collapse toggle ───────────────────────────────── */}
        {!isMobile && (
          <div className="border-t border-neutral-200 p-2">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="flex items-center gap-3 h-10 w-full px-3 rounded-xl text-neutral-600
                         hover:bg-neutral-100 hover:text-neutral-800 transition-all duration-150"
            >
              <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center flex-shrink-0">
                <ChevronLeft
                  className={`w-4 h-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
                />
              </div>
              <span
                className="text-body-small font-medium whitespace-nowrap overflow-hidden transition-all duration-300"
                style={{ width: collapsed ? 0 : 80, opacity: collapsed ? 0 : 1 }}
              >
                Collapse
              </span>
            </button>
          </div>
        )}

      </aside>
    </>
  );
}