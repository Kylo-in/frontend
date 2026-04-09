// ==========================================================
// File: src/pages/dashboard/index.jsx
// Root orchestrator — data fetching, state, routing logic
// ==========================================================
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { fetchChatbots, createChatbot } from "../../api/chatbotAPI";
import { useAuth } from "../../context/AuthContext";

import { tokens } from "../../tokens";
import FleetDashboard  from "./components/FleetDashboard";
import OnboardingView  from "./components/OnboardingView";
import UpgradeModal    from "./components/UpgradeModal";

// ─────────────────────────────────────────────────────────
// Global animation keyframes (injected once at root level)
// ─────────────────────────────────────────────────────────
const GLOBAL_STYLES = `
  @keyframes spin   { to { transform: rotate(360deg); } }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0);    }
  }
  .dash-fade { animation: fadeUp 400ms ease both; }
`;

// ─────────────────────────────────────────────────────────
// 🏠 Dashboard
// ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [chatbots,         setChatbots]         = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [error,            setError]            = useState(null);
  const [isCreating,       setIsCreating]       = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [completedSteps,   setCompletedSteps]   = useState([]);

  // ── Fetch ───────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchChatbots();
        setChatbots(data);
      } catch (err) {
        console.error("❌ Failed to fetch chatbots:", err);
        setError("Failed to load chatbots. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── Plan logic ──────────────────────────────────────────
  const userPlan          = { name: "Free", chatbotsUsed: chatbots.length, chatbotsLimit: 20 };
  const chatbotsRemaining = userPlan.chatbotsLimit - userPlan.chatbotsUsed;
  const canCreateChatbot  = chatbotsRemaining > 0;
  const usagePercent      = (userPlan.chatbotsUsed / userPlan.chatbotsLimit) * 100;
  const bannerIsError     = chatbotsRemaining === 0;
  const bannerIsWarning   = !bannerIsError && chatbotsRemaining <= 3;

  // ── Create ──────────────────────────────────────────────
  const handleCreateChatbot = async () => {
    if (!canCreateChatbot) { setShowUpgradeModal(true); return; }
    setIsCreating(true);
    try {
      const newChatbot = await createChatbot({
        name:        `Chatbot ${chatbots.length + 1}`,
        description: "New chatbot",
        temperature: 0.7,
        model:       "gpt-4o-mini",
      });
      navigate(`/chatbots/${newChatbot.id}/identity`);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to create chatbot");
    } finally {
      setIsCreating(false);
    }
  };

  const toggleStep = (id) =>
    setCompletedSteps((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );

  // ── Loading ─────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <div style={{ textAlign: "center" }}>
          <div style={{
            display: "inline-block", width: 32, height: 32, borderRadius: "50%",
            border: `4px solid ${tokens.primary[500]}`, borderRightColor: "transparent",
            animation: "spin 0.8s linear infinite",
          }} />
          <p style={{ marginTop: 12, color: tokens.neutral[500], fontSize: 14 }}>Loading…</p>
        </div>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────
  const hasChats = chatbots.length > 0;

  return (
    <>
      <style>{GLOBAL_STYLES}</style>

      {error && (
        <div style={{
          margin: "0 40px 16px", padding: "12px 16px",
          backgroundColor: tokens.error.light,
          border: `1px solid ${tokens.error.DEFAULT}`,
          borderRadius: 10, color: tokens.error.dark, fontSize: "0.875rem",
        }}>
          {error}
        </div>
      )}

      {hasChats
        ? <FleetDashboard
            chatbots={chatbots}
            isCreating={isCreating}
            canCreate={canCreateChatbot}
            userPlan={userPlan}
            chatbotsRemaining={chatbotsRemaining}
            usagePercent={usagePercent}
            bannerIsError={bannerIsError}
            bannerIsWarning={bannerIsWarning}
            tokens={tokens}
            onCreateChatbot={handleCreateChatbot}
            onNavigate={(id) => navigate(`/chatbots/${id}`)}
            onOpenUpgrade={() => setShowUpgradeModal(true)}
          />
        : <OnboardingView
            isCreating={isCreating}
            completedSteps={completedSteps}
            toggleStep={toggleStep}
            tokens={tokens}
            onCreateChatbot={handleCreateChatbot}
          />
      }

      {showUpgradeModal && (
        <UpgradeModal
          tokens={tokens}
          limit={userPlan.chatbotsLimit}
          onClose={() => setShowUpgradeModal(false)}
          onUpgrade={() => navigate("/settings/billing")}
        />
      )}
    </>
  );
}