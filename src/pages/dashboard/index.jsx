// ==========================================================
// File: src/pages/dashboard/index.jsx (DESIGN SYSTEM ALIGNED)
// Tokens sourced from Kylo UI Design System v1.0
// ==========================================================
import React, { useState, useEffect } from "react";
import {
  Plus,
  BarChart3,
  Zap,
  Crown,
  X,
  ExternalLink,
  Play,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { fetchChatbots, createChatbot } from "../../api/chatbotAPI";
import { useAuth } from "../../context/AuthContext";

// ----------------------------
// 🎨 Kylo Design Tokens
// ----------------------------
const tokens = {
  // Primary brand blue (from design system)
  primary: {
    50: "#E6F4FF",
    100: "#CCE9FF",
    200: "#99D3FF",
    300: "#66BDFF",
    400: "#33A7FF",
    500: "#0D7FFF", // DEFAULT
    600: "#0A66CC",
    700: "#084D99",
    800: "#053366",
    900: "#031A33",
  },
  // Neutral grayscale
  neutral: {
    50: "#F9FAFB",
    100: "#F3F4F6",
    200: "#E5E7EB",
    300: "#D1D5DB",
    400: "#9CA3AF",
    500: "#6B7280",
    600: "#4B5563",
    700: "#374151",
    800: "#1F2937",
    900: "#111827",
  },
  // Semantic
  success: { DEFAULT: "#10B981", light: "#D1FAE5", dark: "#065F46" },
  warning: { DEFAULT: "#F59E0B", light: "#FEF3C7", dark: "#B45309" },
  error: { DEFAULT: "#EF4444", light: "#FEE2E2", dark: "#991B1B" },
  // Shadows (Elevation system — blue tinted)
  shadow: {
    sm: "0 1px 3px rgba(0,0,0,0.1)",
    md: "0 2px 8px rgba(13,127,255,0.32)",
    lg: "0 4px 12px rgba(13,127,255,0.24)",
    xl: "0 10px 20px rgba(13,127,255,0.20)",
    "2xl": "0 20px 25px rgba(13,127,255,0.15)",
  },
};

export default function Chatbots() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [chatbots, setChatbots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // ----------------------------
  // 🧩 Fetch chatbots from backend
  // ----------------------------
  useEffect(() => {
    const loadChatbots = async () => {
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
    loadChatbots();
  }, []);

  // ----------------------------
  // 💎 Plan Logic
  // ----------------------------
  const userPlan = {
    name: "Free",
    chatbotsUsed: chatbots.length,
    chatbotsLimit: 20,
  };
  const chatbotsRemaining = userPlan.chatbotsLimit - userPlan.chatbotsUsed;
  const canCreateChatbot = chatbotsRemaining > 0;
  const usagePercent = (userPlan.chatbotsUsed / userPlan.chatbotsLimit) * 100;

  // Banner state helpers
  const bannerIsError = chatbotsRemaining === 0;
  const bannerIsWarning = !bannerIsError && chatbotsRemaining <= 3;
  const bannerNormal = !bannerIsError && !bannerIsWarning;

  // ----------------------------
  // 🚀 Create Chatbot
  // ----------------------------
  const handleCreateChatbot = async () => {
    if (!canCreateChatbot) { setShowUpgradeModal(true); return; }
    setIsCreating(true);
    try {
      const newChatbot = await createChatbot({
        name: `Chatbot ${chatbots.length + 1}`,
        description: "New chatbot",
        temperature: 0.7,
        model: "gpt-4o-mini",
      });
      navigate(`/chatbots/${newChatbot.id}/train`);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to create chatbot");
    } finally {
      setIsCreating(false);
    }
  };

  // ----------------------------
  // 🌀 Loading State
  // ----------------------------
  if (loading) {
    return (
      <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            display: "inline-block",
            width: 32, height: 32,
            borderRadius: "50%",
            border: `4px solid ${tokens.primary[500]}`,
            borderRightColor: "transparent",
            animation: "spin 0.8s linear infinite",
          }} />
          {/* Keyframes injected inline via style tag */}
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ marginTop: 12, color: tokens.neutral[500], fontSize: 14 }}>
            Loading your chatbots...
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------
  // 💻 UI Rendering
  // ----------------------------
  return (
    <div style={{ width: "100%", maxWidth: 1440, margin: "0 auto", padding: "0 40px" }}>

      {/* === Page Header === */}
      {/* H1: 3rem / 700 per design system type scale */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 24,
      }}>
        <div>
          <h1 style={{
            fontSize: "2.25rem",       // H2 scale — appropriate for section title
            fontWeight: 700,
            color: tokens.neutral[800],
            lineHeight: 1.25,
            letterSpacing: "-0.01em",
          }}>
            Chatbots
          </h1>
          {/* Body Small — 14px / Regular */}
          <p style={{
            fontSize: "0.875rem",
            fontWeight: 400,
            color: tokens.neutral[500],
            marginTop: 4,
            lineHeight: 1.5,
          }}>
            Manage and monitor your AI assistants
          </p>
        </div>
      </div>

      {/* === Error Message === */}
      {error && (
        <div style={{
          marginBottom: 24,
          padding: "12px 16px",
          backgroundColor: tokens.error.light,
          border: `1px solid ${tokens.error.DEFAULT}`,
          borderRadius: 8,
          color: tokens.error.dark,
          fontSize: "0.875rem",
        }}>
          {error}
        </div>
      )}

      {/* === Plan Banner === */}
      <div style={{
        marginBottom: 24,
        borderRadius: 16,
        padding: 16,
        border: `2px solid ${bannerIsError ? tokens.error.DEFAULT :
            bannerIsWarning ? tokens.warning.DEFAULT :
              tokens.primary[200]
          }`,
        background: bannerIsError
          ? `linear-gradient(to right, ${tokens.error.light}, #FFF7ED)`
          : bannerIsWarning
            ? `linear-gradient(to right, ${tokens.warning.light}, #FFF7ED)`
            : `linear-gradient(to right, ${tokens.primary[50]}, #FFFFFF)`,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Left — icon + text */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40,
              borderRadius: "50%",
              backgroundColor: bannerIsError ? tokens.error.light : tokens.primary[100],
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Crown
                size={20}
                color={bannerIsError ? tokens.error.DEFAULT : tokens.primary[500]}
              />
            </div>
            <div>
              {/* Body Small / Semibold */}
              <p style={{ fontSize: "0.875rem", fontWeight: 600, color: tokens.neutral[900], margin: 0 }}>
                {userPlan.name} Plan &bull; {chatbotsRemaining} chatbot{chatbotsRemaining !== 1 ? "s" : ""} remaining
              </p>
              {/* Caption */}
              <p style={{ fontSize: "0.75rem", color: tokens.neutral[500], margin: "2px 0 0" }}>
                {userPlan.chatbotsUsed} of {userPlan.chatbotsLimit} chatbots used
              </p>
            </div>
          </div>

          {/* Right — progress bar */}
          <div style={{ width: 192, height: 8, backgroundColor: "white", borderRadius: 999, overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: `${usagePercent}%`,
              borderRadius: 999,
              background: bannerIsError
                ? `linear-gradient(to right, ${tokens.error.DEFAULT}, #F97316)`
                : `linear-gradient(to right, ${tokens.primary[500]}, ${tokens.primary[400]})`,
              transition: "width 500ms ease",
            }} />
          </div>
        </div>
      </div>

      {/* === Chatbots Grid === */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
        gap: 24,
        marginBottom: 40,
      }}>

        {/* Create Chatbot Card */}
        <CreateCard
          canCreate={canCreateChatbot}
          isCreating={isCreating}
          chatbotsRemaining={chatbotsRemaining}
          onClick={handleCreateChatbot}
          tokens={tokens}
        />

        {/* Existing Chatbots */}
        {chatbots.map((bot) => (
          <ChatbotCard
            key={bot.id}
            bot={bot}
            tokens={tokens}
            onClick={() => navigate(`/chatbots/${bot.id}`)}
          />
        ))}
      </div>

      {/* === Get Started Section === */}
      <div style={{ marginTop: 32 }}>
        {/* H3 scale — 1.875rem / 600 */}
        <h2 style={{
          fontSize: "1.875rem",
          fontWeight: 600,
          color: tokens.neutral[800],
          marginBottom: 24,
          lineHeight: 1.3,
        }}>
          Get Started
        </h2>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: 24,
        }}>
          <GetStartedCard
            label="A"
            gradientFrom="#FBBF24" gradientTo="#F97316"
            title="How to build your chatbot"
            description="Step-by-step video guide to get started quickly."
            action={<><Play size={14} /> Watch Video</>}
            actionColor={tokens.warning.dark}
            tokens={tokens}
          />
          <GetStartedCard
            label="B"
            gradientFrom="#10B981" gradientTo="#059669"
            title="Learn chatbot basics in minutes"
            description="Understand essential chatbot features and best practices."
            action="Start Lesson →"
            actionColor={tokens.success.dark}
            tokens={tokens}
          />
          <GetStartedCard
            label="C"
            gradientFrom={tokens.primary[500]} gradientTo={tokens.primary[700]}
            title="Help Center"
            description="Visit our Help Center to learn more about chatbot setup and customization."
            action={<><ExternalLink size={14} /> Explore</>}
            actionColor={tokens.primary[600]}
            tokens={tokens}
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------
// 🃏 Create Card Sub-component
// ----------------------------
function CreateCard({ canCreate, isCreating, chatbotsRemaining, onClick, tokens }) {
  const [hovered, setHovered] = useState(false);
  const active = canCreate && !isCreating;

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        cursor: active ? "pointer" : "not-allowed",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        // border: dashed 2px, colour shifts on hover
        border: `2px dashed ${!active ? tokens.neutral[300] :
            hovered ? tokens.primary[500] :
              tokens.primary[200]
          }`,
        borderRadius: 12, // design system: 12px
        height: 280,
        background: !active
          ? tokens.neutral[50]
          : hovered
            ? `linear-gradient(135deg, ${tokens.primary[50]}, #FFFFFF)`
            : `linear-gradient(135deg, rgba(230,244,255,0.5), #FFFFFF)`,
        opacity: active ? 1 : 0.6,
        transition: "all 200ms ease-in-out",
        // Elevation 3 on hover
        boxShadow: hovered && active ? tokens.shadow.lg : "none",
        transform: hovered && active ? "translateY(-2px)" : "none",
      }}
    >
      {/* Circle icon */}
      <div style={{
        width: 56, height: 56,
        borderRadius: "50%",
        display: "flex", alignItems: "center", justifyContent: "center",
        background: active
          ? `linear-gradient(135deg, ${tokens.primary[500]}, ${tokens.primary[600]})`
          : tokens.neutral[400],
        boxShadow: active ? tokens.shadow.md : tokens.shadow.sm,
        transform: hovered && active ? "scale(1.1)" : "scale(1)",
        transition: "all 200ms ease-in-out",
      }}>
        {isCreating ? (
          <>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <div style={{
              width: 24, height: 24,
              borderRadius: "50%",
              border: "3px solid white",
              borderTopColor: "transparent",
              animation: "spin 0.8s linear infinite",
            }} />
          </>
        ) : (
          <Plus size={24} color="white" />
        )}
      </div>

      {/* Label */}
      <div style={{ textAlign: "center", padding: "12px 16px 0" }}>
        {/* Button typography: 16px / 600 */}
        <p style={{
          fontSize: "1rem",
          fontWeight: 600,
          color: hovered && active ? tokens.primary[600] : tokens.neutral[900],
          transition: "color 200ms ease",
          margin: 0,
        }}>
          {isCreating
            ? "Creating Chatbot..."
            : active
              ? "Create New Chatbot"
              : "Chatbot limit reached"}
        </p>
        {/* Caption: 12px */}
        <p style={{
          fontSize: "0.75rem",
          color: tokens.neutral[500],
          marginTop: 4,
        }}>
          {active
            ? `${chatbotsRemaining} slot${chatbotsRemaining !== 1 ? "s" : ""} available`
            : "Upgrade to add more"}
        </p>
      </div>
    </div>
  );
}

// ----------------------------
// 🃏 Chatbot Card Sub-component
// ----------------------------
function ChatbotCard({ bot, tokens, onClick }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        background: "white",
        borderRadius: 12,            // design system: 12px
        border: `1px solid ${hovered ? tokens.primary[500] : tokens.neutral[200]}`,
        padding: 20,
        height: 280,
        display: "flex",
        flexDirection: "column",
        cursor: "pointer",
        // Elevation 1 default → Elevation 3 on hover (blue-tinted)
        boxShadow: hovered ? tokens.shadow.lg : tokens.shadow.sm,
        transform: hovered ? "translateY(-2px)" : "none",
        transition: "all 200ms ease-in-out",
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 4 }}>
          {/* H6 equivalent: 16px / 600 */}
          <h3 style={{
            fontSize: "1rem",
            fontWeight: 600,
            color: hovered ? tokens.primary[500] : tokens.neutral[800],
            margin: 0,
            transition: "color 200ms ease",
          }}>
            {bot.name}
          </h3>
          {/* Success badge — design system spec */}
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "4px 12px",
            borderRadius: 6,
            fontSize: "0.75rem",
            fontWeight: 600,
            lineHeight: 1.4,
            backgroundColor: tokens.success.light,
            color: tokens.success.dark,
          }}>
            Active
          </span>
        </div>
        {/* Body Small */}
        <p style={{
          fontSize: "0.75rem",
          color: tokens.neutral[500],
          margin: 0,
          lineHeight: 1.5,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}>
          {bot.description || "No description"}
        </p>
      </div>

      {/* Placeholder chart bar — primary-tinted */}
      <div style={{
        height: 80,
        display: "flex",
        alignItems: "flex-end",
        gap: 2,
        marginBottom: 16,
        padding: 8,
        background: `linear-gradient(to top, ${tokens.primary[50]}, transparent)`,
        borderRadius: 8,
      }}>
        <div style={{
          width: "100%",
          background: `linear-gradient(to top, ${tokens.primary[500]}, ${tokens.primary[400]})`,
          borderRadius: "4px 4px 0 0",
          height: 64,
        }} />
      </div>

      {/* Footer */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 12,
        borderTop: `1px solid ${tokens.neutral[200]}`,
        marginTop: "auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Icon badge */}
          <div style={{
            width: 32, height: 32,
            borderRadius: 8,
            backgroundColor: tokens.primary[50],
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <BarChart3 size={16} color={tokens.primary[500]} />
          </div>
          <div>
            <p style={{ fontSize: "0.75rem", color: tokens.neutral[500], margin: 0 }}>
              Knowledge Sources
            </p>
            <p style={{ fontSize: "0.875rem", fontWeight: 600, color: tokens.neutral[800], margin: 0 }}>
              {bot.source_count || 0}
            </p>
          </div>
        </div>
        {/* Tertiary button style */}
        <button style={{
          background: "transparent",
          border: "none",
          fontSize: "0.75rem",
          fontWeight: 600,
          color: tokens.primary[500],
          cursor: "pointer",
          padding: 0,
        }}>
          View Details →
        </button>
      </div>
    </div>
  );
}

// ----------------------------
// 🃏 Get Started Card Sub-component
// ----------------------------
function GetStartedCard({ label, gradientFrom, gradientTo, title, description, action, actionColor, tokens }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "white",
        borderRadius: 12,
        padding: 24,
        border: `1px solid ${tokens.neutral[200]}`,
        // Elevation 1 → Elevation 2 on hover
        boxShadow: hovered ? tokens.shadow.md : tokens.shadow.sm,
        transition: "all 200ms ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 16 }}>
        {/* Avatar circle */}
        <div style={{
          flexShrink: 0,
          width: 48, height: 48,
          borderRadius: "50%",
          background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "white",
          fontWeight: 700,
          fontSize: "1.125rem",
          boxShadow: tokens.shadow.md,
        }}>
          {label}
        </div>
        <div>
          {/* H6: 16px / 600 */}
          <h3 style={{
            fontSize: "1rem",
            fontWeight: 600,
            color: tokens.neutral[800],
            margin: 0,
            lineHeight: 1.5,
          }}>
            {title}
          </h3>
          {/* Body Small */}
          <p style={{
            fontSize: "0.875rem",
            color: tokens.neutral[500],
            marginTop: 8,
            lineHeight: 1.6,
          }}>
            {description}
          </p>
        </div>
      </div>

      {/* Tertiary button: transparent bg, brand color text */}
      <button style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        background: "transparent",
        border: "none",
        padding: 0,
        fontSize: "0.875rem",
        fontWeight: 600,
        color: actionColor,
        cursor: "pointer",
        transition: "gap 200ms ease",
      }}>
        {action}
      </button>
    </div>
  );
}