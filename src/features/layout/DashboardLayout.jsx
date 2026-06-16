// src/features/layout/DashboardLayout.jsx
import React, { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { AlertTriangle, Save, Loader2 } from "lucide-react";
import { useNavigationGuard } from "../../context/NavigationGuardContext";
import DashboardSidebar from "./DashboardSidebar";
import DashboardNavbar from "./DashboardNavbar";
import WelcomeModal from "../../components/ui/WelcomeModal";
import AlertStrip from "../../components/ui/AlertStrip";
import { useAuth } from "../../context/AuthContext";
import { SubscriptionProvider } from "../../context/SubscriptionContext";
import kyloAPI from "../../services/apiClient";

function NavigationGuardModal() {
  const navigate = useNavigate();
  const { blockedPath, setBlockedPath, saveRef, setDirty, guardSaving, setGuardSaving } = useNavigationGuard();
  if (!blockedPath) return null;

  const proceed = (path) => { setDirty(false); setBlockedPath(null); navigate(path); };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(15,23,42,0.45)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      <div style={{ background: "#fff", borderRadius: 16, padding: "28px 28px 22px", width: 380, boxShadow: "0 24px 60px rgba(0,0,0,0.18)", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "#FEF3C7", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <AlertTriangle size={18} color="#D97706" />
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Unsaved changes</div>
        </div>
        <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.6, margin: "0 0 22px" }}>
          You have unsaved changes on this page. Save before leaving so you don't lose your work.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <button
            disabled={guardSaving}
            onClick={async () => {
              if (saveRef.current) {
                setGuardSaving(true);
                try { await saveRef.current(); } finally { setGuardSaving(false); }
              }
              proceed(blockedPath);
            }}
            style={{ padding: "9px 0", borderRadius: 9, border: "none", cursor: guardSaving ? "not-allowed" : "pointer", background: "#1e293b", color: "#fff", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, opacity: guardSaving ? 0.7 : 1 }}
          >
            {guardSaving ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Saving…</> : <><Save size={13} /> Save & continue</>}
          </button>
          <button onClick={() => proceed(blockedPath)} style={{ padding: "9px 0", borderRadius: 9, border: "1.5px solid #fee2e2", cursor: "pointer", background: "#fff", color: "#dc2626", fontSize: 13, fontWeight: 600 }}>
            Discard & continue
          </button>
          <button onClick={() => setBlockedPath(null)} style={{ padding: "9px 0", borderRadius: 9, border: "1.5px solid #e2e8f0", cursor: "pointer", background: "#fff", color: "#64748b", fontSize: 13, fontWeight: 500 }}>
            Stay on this page
          </button>
        </div>
      </div>
    </div>
  );
}

function DashboardLayoutInner() {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const { user, updateUser } = useAuth();

  useEffect(() => {
    if (user?.is_first_login === true) setShowWelcome(true);
  }, [user]);

  const handleCloseWelcome = async () => {
    setShowWelcome(false);
    updateUser({ is_first_login: false });
    try {
      await kyloAPI.post("/auth/first-login-complete/");
    } catch (err) {
      console.warn("Failed to mark first login complete:", err);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg)]">
      <DashboardSidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />
      {/* Navbar is sticky inside this flex column (no longer fixed-positioned
          across the viewport) so the sidebar's logo sits flush at top-left
          and the navbar starts to the right of it — matching the design. */}
      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <DashboardNavbar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
        {/* Consolidated alert carousel — trial status + usage soft-warning /
            hard-cap rotate through a single strip instead of stacking. */}
        <AlertStrip />
        <Outlet />
      </div>
      {showWelcome && <WelcomeModal onClose={handleCloseWelcome} user={user} />}
      <NavigationGuardModal />
    </div>
  );
}

export default function DashboardLayout() {
  return (
    <SubscriptionProvider>
      <DashboardLayoutInner />
    </SubscriptionProvider>
  );
}
