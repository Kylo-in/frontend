import React, { useState, useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import {
  MessageSquare,
  BarChart3,
  Settings,
  ChevronLeft,
} from "lucide-react";

export default function DashboardSidebar({ sidebarOpen, setSidebarOpen, collapsed, setCollapsed }) {
  // Remove this line: const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const sidebarRef = useRef(null);

  // === Handle Responsive Resize ===
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // === Handle Click Outside (for mobile auto-close) ===
  useEffect(() => {
    if (!isMobile || !sidebarOpen) return;
    
    const handleClickOutside = (e) => {
      // Ignore clicks on the sidebar toggle button
      if (e.target.closest('[data-sidebar-toggle]')) return;
      
      // Close if clicking outside sidebar
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setSidebarOpen(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobile, sidebarOpen, setSidebarOpen]);

  const menuItems = [
    { name: "Chatbots", icon: MessageSquare, path: "/chatbots" },
    { name: "Analytics", icon: BarChart3, path: "/dashboard/analytics" },
    { name: "Settings", icon: Settings, path: "/dashboard/settings" },
  ];

  return (
    <>
      {/* === Background Overlay for Mobile === */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-sm transition-all duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* === Sidebar Container === */}
      <aside
        ref={sidebarRef}
        className={`fixed left-0 top-[60px] z-40 flex flex-col bg-white border-r border-gray-100
          transition-all duration-300 ease-in-out
          ${isMobile ? "w-64 shadow-xl" : collapsed ? "w-16" : "w-64"}
          ${isMobile ? (sidebarOpen ? "translate-x-0" : "-translate-x-full") : "translate-x-0"}
        `}
        style={{ height: "calc(100vh - 60px)" }}
      >
        {/* === Menu Section === */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto overflow-x-hidden">
          {menuItems.map(({ name, icon: Icon, path }) => (
            <NavLink
              key={name}
              to={path}
              className={({ isActive }) =>
                `group relative flex items-center px-3 h-11 rounded-lg transition-all duration-200
                ${isActive 
                  ? "bg-gray-100 text-gray-900" 
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`
              }
              onClick={() => isMobile && setSidebarOpen(false)}
            >
              <div className="w-5 flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5" strokeWidth={1.5} />
              </div>

              <span
                className={`ml-3 text-sm font-medium whitespace-nowrap transition-all duration-300 ease-in-out
                  ${collapsed && !isMobile ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'}
                `}
              >
                {name}
              </span>

              {/* Tooltip for collapsed state */}
              {collapsed && !isMobile && (
                <span className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50">
                  {name}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* === Collapse Toggle (desktop only) === */}
        {!isMobile && (
          <div className="border-t border-gray-200 p-2">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="flex items-center h-10 w-full px-3 rounded-lg text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all duration-200"
            >
              <div className="w-5 flex items-center justify-center">
                <ChevronLeft
                  className={`w-4 h-4 transition-transform duration-300 ${
                    collapsed ? "rotate-180" : ""
                  }`}
                />
              </div>
              <div
                className={`ml-3 overflow-hidden transition-all duration-300 ease-in-out`}
                style={{
                  width: collapsed ? "0px" : "100px",
                  opacity: collapsed ? 0 : 1,
                }}
              >
                <span className="text-sm font-medium whitespace-nowrap">Collapse</span>
              </div>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}