// src/features/layout/DashboardNavbar.jsx

import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  LogOut,
  User,
  Flag,
  FileText,
  HelpCircle,
  BookOpen,
  Mail,
  Sun,
  Moon,
  Check,
  Plus,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNavigationGuard } from "../../context/NavigationGuardContext";
import useTheme from "../../hooks/useTheme";
import { IconSearch, IconBell, IconHelp } from "../../components/ui/KyloIcons";
import { getWorkspaces, switchWorkspace } from "@/services/teamService";
import { toast } from "@/lib/toast";

// ── Workspace switcher helpers ──────────────────────────────────────────────
const WS_PALETTE = ["#6366F1", "#3B82F6", "#22C55E", "#8B5CF6", "#EC4899", "#F59E0B", "#14B8A6", "#EF4444"];
const wsColor = (key = "") => {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return WS_PALETTE[h % WS_PALETTE.length];
};
const wsInitials = (name = "") => {
  const parts = (name || "?").trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
};
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const WS_ALERT_KEY = "kylo:ws-alert";

// ── Breadcrumb title from current path ──────────────────────────────────────
function useBreadcrumb() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/chatbots")) return "Agents";
  if (pathname.includes("/analytics")) return "Analytics";
  if (pathname.includes("/conversations")) return "Conversations";
  if (pathname.includes("/sources")) return "Sources";
  if (pathname.includes("/integrations")) return "Integrations";
  if (pathname.includes("/team")) return "Team";
  if (pathname.includes("/settings") || pathname.includes("/profile"))
    return "Settings";
  return "Dashboard";
}

const DROPDOWN_ITEMS = [
  { icon: User, label: "Your profile", path: "/profile" },
  { icon: Flag, label: "Feature flags", path: "/feature-flags" },
  { icon: FileText, label: "Terms & policies", path: "/terms" },
  { icon: HelpCircle, label: "Help", path: "/help" },
];

// Where docs live (override via env if you change hosting later).
const DOCS_URL = import.meta.env.VITE_DOCS_URL || "https://docs.kylo.app";
// Support inbox. Pre-fills user email + page they're on into the subject so
// the reply lands with context already attached.
const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "support@kylo.app";

export default function DashboardNavbar({ sidebarOpen, setSidebarOpen }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState([]);
  const [switchingId, setSwitchingId] = useState(null);
  const dropdownRef = useRef(null);
  const helpRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const guard = useNavigationGuard();
  const { pathname } = useLocation();
  const { isDark, toggle: toggleTheme } = useTheme();
  useBreadcrumb();

  // Load the workspaces the user can switch into.
  useEffect(() => {
    getWorkspaces()
      .then((d) => setWorkspaces(d.workspaces || []))
      .catch(() => setWorkspaces([]));
  }, []);

  // After a switch we reload the app (so all workspace-scoped data refetches);
  // the confirmation alert is stashed and fired here on the fresh page.
  useEffect(() => {
    const raw = sessionStorage.getItem(WS_ALERT_KEY);
    if (!raw) return;
    sessionStorage.removeItem(WS_ALERT_KEY);
    try {
      const a = JSON.parse(raw);
      toast.card({ title: a.title, subtitle: a.subtitle, avatar: { initials: a.initials, color: a.color } });
    } catch { /* noop */ }
  }, []);

  const handleSwitchWorkspace = async (ws) => {
    if (ws.is_active) { setDropdownOpen(false); return; }
    setSwitchingId(ws.id);
    try {
      const res = await switchWorkspace(ws.id);
      sessionStorage.setItem(WS_ALERT_KEY, JSON.stringify({
        title: `You're now in ${res?.active?.name || ws.name}`,
        subtitle: [cap(ws.role), res?.active?.plan || ws.plan].filter(Boolean).join(" · "),
        initials: wsInitials(ws.name),
        color: wsColor(ws.slug || ws.name),
      }));
      // Hard reload so every page re-scopes to the new active workspace.
      window.location.assign("/chatbots");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't switch workspace.");
      setSwitchingId(null);
    }
  };

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (helpRef.current && !helpRef.current.contains(e.target)) {
        setHelpOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ── Help menu actions ────────────────────────────────────────────────
  const openDocs = () => {
    setHelpOpen(false);
    window.open(DOCS_URL, "_blank", "noopener,noreferrer");
  };

  const contactSupport = () => {
    setHelpOpen(false);
    // Prefilling the subject + a one-line body with context (user email,
    // current path) means whoever reads the email already knows what page
    // the user was on when they clicked. Saves a "what were you trying to
    // do?" round trip.
    const subject = encodeURIComponent("Kylo support request");
    const body = encodeURIComponent(
      `\n\n— sent from ${pathname}\n${user?.email ? `User: ${user.email}` : ""}`,
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
  };

  const getInitial = () => {
    if (!user) return "U";
    if (user.full_name) return user.full_name.charAt(0).toUpperCase();
    if (user.first_name) return user.first_name.charAt(0).toUpperCase();
    if (user.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  const userName = user?.full_name || user?.first_name || user?.name || "User";
  const userEmail = user?.email || "user@example.com";

  const handleNavItem = (path) => {
    setDropdownOpen(false);
    if (guard?.dirty) {
      guard.setBlockedPath(path);
    } else {
      navigate(path);
    }
  };
  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-50 bg-[var(--surface)] border-b border-[var(--hairline)] shrink-0">
      <div className="flex items-center justify-between px-4 sm:px-6 h-[60px]">
        {/* ── Left: mobile sidebar toggle (logo lives in sidebar) ── */}
        <div className="flex items-center gap-3">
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
              <Menu className="w-5 h-5 text-[var(--ink-700)]" />
            </div>
            <div
              className={`transition-all duration-500 ease-in-out ${
                sidebarOpen
                  ? "opacity-100 scale-100 rotate-0"
                  : "opacity-0 scale-0 -rotate-90"
              }`}
            >
              <X className="w-5 h-5 text-[var(--ink-700)]" />
            </div>
          </button>
        </div>

        {/* ── Center: search bar ──
            Visual placeholder for the upcoming ⌘K command palette.
            Wired in a future slice — until then it doesn't intercept
            clicks or keys. */}
        <div className="absolute left-1/2 -translate-x-1/2">
          <div className="hidden md:flex items-center gap-2 px-4 h-9 w-[420px] rounded-lg border border-[var(--hairline)] bg-[var(--surface-sunk)] text-[var(--ink-500)] text-body-small cursor-pointer hover:border-[var(--hairline-2)] hover:bg-[var(--surface)] transition">
            <IconSearch size={14} className="shrink-0 text-[var(--ink-400)]" />
            <span className="flex-1 text-[var(--ink-400)] select-none">Search agents, conversations, settings…</span>
            <kbd className="text-[11px] font-mono bg-[var(--surface)] border border-[var(--hairline)] rounded px-1.5 py-0.5 leading-none text-[var(--ink-400)]">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* ── Right: theme toggle + bell + help dropdown + avatar ── */}
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-md text-[var(--ink-500)] hover:bg-[var(--surface-sunk)] hover:text-[var(--ink-800)] transition"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            className="relative p-1.5 rounded-md text-[var(--ink-500)] hover:bg-[var(--surface-sunk)] hover:text-[var(--ink-800)] transition"
            title="Notifications"
            aria-label="Notifications"
          >
            <IconBell size={16} />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
          </button>

          {/* Help dropdown — Documentation + Contact support. Cheap to
              add, instantly useful. Keyboard shortcuts + What's New can
              join the menu later once they're worth surfacing. */}
          <div className="relative" ref={helpRef}>
            <button
              onClick={() => setHelpOpen((v) => !v)}
              className="p-1.5 rounded-md text-[var(--ink-500)] hover:bg-[var(--surface-sunk)] hover:text-[var(--ink-800)] transition"
              title="Help"
              aria-label="Help"
              aria-haspopup="menu"
              aria-expanded={helpOpen}
            >
              <IconHelp size={16} />
            </button>

            {helpOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 bg-[var(--surface)] rounded-lg shadow-lg border border-[var(--hairline)] py-1 z-50"
              >
                <button
                  onClick={openDocs}
                  className="w-full flex items-center gap-3 px-4 py-2 text-body-small text-[var(--ink-700)] hover:bg-[var(--surface-sunk)] transition-all duration-200"
                  role="menuitem"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <div className="flex flex-col items-start">
                    <span>Documentation</span>
                    <span className="text-[10.5px] text-[var(--ink-400)]">
                      Opens in a new tab
                    </span>
                  </div>
                </button>
                <button
                  onClick={contactSupport}
                  className="w-full flex items-center gap-3 px-4 py-2 text-body-small text-[var(--ink-700)] hover:bg-[var(--surface-sunk)] transition-all duration-200"
                  role="menuitem"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <div className="flex flex-col items-start">
                    <span>Contact support</span>
                    <span className="text-[10.5px] text-[var(--ink-400)]">
                      {SUPPORT_EMAIL}
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Avatar + dropdown */}
          <div className="relative ml-1" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center hover:opacity-80 transition"
              aria-label="Open user menu"
              aria-expanded={dropdownOpen}
            >
              {/* Use Google profile picture when available; fall back to
                  initials for email-signup users. We never expose an upload
                  control — avatars come from Google. */}
              {user?.profile_picture_url ? (
                <img
                  src={user.profile_picture_url}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover select-none"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-body-small font-medium uppercase select-none">
                  {getInitial()}
                </div>
              )}
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-[var(--surface)] rounded-lg shadow-lg border border-[var(--hairline)] py-2 z-50">
                {/* User info */}
                <div className="px-4 py-3 border-b border-[var(--hairline)]">
                  <p className="text-body-small font-semibold text-[var(--ink-800)] truncate">
                    {userName}
                  </p>
                  <p className="text-body-small text-[var(--ink-500)] truncate">
                    {userEmail}
                  </p>
                </div>

                {/* Workspaces switcher — only shown when the user can reach
                    more than one workspace (Story 4.3 keeps it out of the way
                    for solo users). */}
                {workspaces.length > 1 && (
                  <div className="px-2 py-2 border-b border-[var(--hairline)]">
                    <p className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-wide text-[var(--ink-400)]">
                      Workspaces
                    </p>
                    {workspaces.map((ws) => (
                      <button
                        key={ws.id}
                        onClick={() => handleSwitchWorkspace(ws)}
                        disabled={switchingId !== null}
                        className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[var(--surface-sunk)] transition text-left"
                      >
                        <span
                          className="w-7 h-7 rounded-md flex items-center justify-center text-white text-[11px] font-bold uppercase shrink-0"
                          style={{ background: wsColor(ws.slug || ws.name) }}
                        >
                          {wsInitials(ws.name)}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-body-small font-medium text-[var(--ink-800)] truncate">
                            {ws.name}
                          </span>
                          <span className="block text-[11px] text-[var(--ink-500)] truncate">
                            {[cap(ws.role), ws.plan].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        {ws.is_active ? (
                          <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        ) : switchingId === ws.id ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[var(--ink-400)] shrink-0" />
                        ) : null}
                      </button>
                    ))}
                    <button
                      onClick={() => { setDropdownOpen(false); toast.info("Creating additional workspaces is coming soon."); }}
                      className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[var(--surface-sunk)] transition text-[var(--ink-600)]"
                    >
                      <span className="w-7 h-7 rounded-md border border-dashed border-[var(--hairline-2,#CBD5E1)] flex items-center justify-center shrink-0">
                        <Plus className="w-4 h-4" />
                      </span>
                      <span className="text-body-small">Create workspace</span>
                    </button>
                  </div>
                )}

                {/* Nav items */}
                <div className="py-1">
                  {DROPDOWN_ITEMS.map(({ icon: Icon, label, path }) => (
                    <button
                      key={label}
                      onClick={() => handleNavItem(path)}
                      className="w-full flex items-center gap-3 px-4 py-2 text-body-small text-[var(--ink-700)] hover:bg-[var(--surface-sunk)] transition-all duration-200"
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {/* Logout */}
                <div className="border-t border-[var(--hairline)] pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-body-small text-error hover:bg-error-light transition-all duration-200"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Log out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
