// src/features/chatbots/list/components/FleetDashboard.jsx
// ==========================================================
// File: src/pages/dashboard/components/FleetDashboard.jsx
// Fleet view — shown when chatbots.length >= 1
// Includes: StatCard, BotCard, DeployCard,
//           ArchitectureHealth, QuickInsights, button utils
// ==========================================================
import React, { useState } from "react";
import {
  Plus, BarChart3, Crown, Bot, Globe,
  Zap, AlertTriangle,
} from "lucide-react";

// ─────────────────────────────────────────────────────────
// 🚀 Fleet Dashboard (root export)
// ─────────────────────────────────────────────────────────
export default function FleetDashboard({
  chatbots, isCreating, canCreate, userPlan,
  chatbotsRemaining, usagePercent, bannerIsError, bannerIsWarning,
  tokens, onCreateChatbot, onNavigate, onOpenUpgrade,
}) {
  const [filterHovered, setFilterHovered] = useState(null);

  const totalChats     = chatbots.reduce((s, b) => s + (b.total_chats || b.chats || 0), 0);
  const activeSessions = chatbots.reduce((s, b) => s + (b.active_sessions || 0), 0);
  const fmtNum = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

  return (
    <div
      className="dash-fade"
      style={{
        width: "100%", maxWidth: 1200,
        margin: "0 auto", padding: "0 40px 64px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ══ 1. HERO BANNER ═══════════════════════════════ */}
      <div style={{
        borderRadius: 20, overflow: "hidden", marginBottom: 40,
        background: "linear-gradient(135deg, #0a1628 0%, #0d2137 55%, #0f2a4a 100%)",
        boxShadow: tokens.shadow.dark,
        padding: "40px 44px",
        display: "flex", alignItems: "center", gap: 40,
        position: "relative",
      }}>
        {/* Background grid lines */}
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.06, pointerEvents: "none" }}>
          {Array.from({ length: 10 }).map((_, i) => (
            <line key={`v${i}`} x1={`${i * 11.1}%`} y1="0" x2={`${i * 11.1}%`} y2="100%"
              stroke="white" strokeWidth="1" />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={`h${i}`} x1="0" y1={`${i * 20}%`} x2="100%" y2={`${i * 20}%`}
              stroke="white" strokeWidth="1" />
          ))}
        </svg>

        {/* Left copy */}
        <div style={{ flex: 1, position: "relative", zIndex: 1 }}>
          <h1 style={{
            fontSize: "2.5rem", fontWeight: 800, color: "white",
            margin: "0 0 12px", letterSpacing: "-0.02em", lineHeight: 1.1,
          }}>
            Your Chatbot Fleet
          </h1>
          <p style={{
            fontSize: "0.9375rem", color: "rgba(255,255,255,0.6)",
            lineHeight: 1.6, margin: 0, maxWidth: 360,
          }}>
            Monitor and manage your high-performance cognitive agents.
            Overview of cross-platform intelligence performance.
          </p>
        </div>

        <StatCard
          label="TOTAL MESSAGES"
          value={fmtNum(totalChats || 124800)}
          sub="+12.5% this week"
          subColor="#34d399"
          tokens={tokens}
        />
        <StatCard
          label="ACTIVE SESSIONS"
          value={fmtNum(activeSessions || 1204)}
          sub="● Real-time peak"
          subColor={tokens.primary[400]}
          tokens={tokens}
        />
      </div>

      {/* ══ 2. SECTION HEADER ════════════════════════════ */}
      <div style={{
        display: "flex", alignItems: "center",
        justifyContent: "space-between", marginBottom: 28,
      }}>
        <h2 style={{
          fontSize: "1.375rem", fontWeight: 700,
          color: tokens.neutral[800], margin: 0,
        }}>
          Active Intelligence Modules
        </h2>
        <div style={{ display: "flex", gap: 10 }}>
          {["All Platforms", "Sort by Performance"].map((label) => (
            <button
              key={label}
              onMouseEnter={() => setFilterHovered(label)}
              onMouseLeave={() => setFilterHovered(null)}
              style={{
                padding: "8px 16px", borderRadius: 8, cursor: "pointer",
                fontSize: "0.8125rem", fontWeight: 600,
                border: `1.5px solid ${filterHovered === label ? tokens.primary[500] : tokens.neutral[200]}`,
                background: filterHovered === label ? tokens.primary[50] : "white",
                color: filterHovered === label ? tokens.primary[600] : tokens.neutral[600],
                transition: "all 180ms ease",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ══ 3. BOT CARDS GRID ════════════════════════════ */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: 24, marginBottom: 48,
      }}>
        {chatbots.map((bot) => (
          <BotCard
            key={bot.id}
            bot={bot}
            tokens={tokens}
            onView={() => onNavigate(bot.id)}
            onManage={() => onNavigate(bot.id)}
          />
        ))}
        <DeployCard
          canCreate={canCreate}
          isCreating={isCreating}
          tokens={tokens}
          onClick={canCreate ? onCreateChatbot : onOpenUpgrade}
        />
      </div>

      {/* ══ 4. BOTTOM ROW ════════════════════════════════ */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 28 }}>
        <ArchitectureHealth tokens={tokens} />
        <QuickInsights tokens={tokens} chatbots={chatbots} />
      </div>

      {/* ══ 5. PLAN BANNER ═══════════════════════════════ */}
      <div style={{
        marginTop: 32, borderRadius: 14, padding: "14px 20px",
        border: `1.5px solid ${
          bannerIsError   ? tokens.error.DEFAULT   :
          bannerIsWarning ? tokens.warning.DEFAULT :
                            tokens.primary[200]
        }`,
        background: bannerIsError
          ? `linear-gradient(to right,${tokens.error.light},#FFF7ED)`
          : bannerIsWarning
          ? `linear-gradient(to right,${tokens.warning.light},#FFF7ED)`
          : `linear-gradient(to right,${tokens.primary[50]},#FFFFFF)`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            backgroundColor: bannerIsError ? tokens.error.light : tokens.primary[100],
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Crown size={18} color={bannerIsError ? tokens.error.DEFAULT : tokens.primary[500]} />
          </div>
          <div>
            <p style={{ fontSize: "0.875rem", fontWeight: 600, color: tokens.neutral[900], margin: 0 }}>
              {userPlan.name} Plan &bull; {chatbotsRemaining} chatbot{chatbotsRemaining !== 1 ? "s" : ""} remaining
            </p>
            <p style={{ fontSize: "0.75rem", color: tokens.neutral[500], margin: "1px 0 0" }}>
              {userPlan.chatbotsUsed} of {userPlan.chatbotsLimit} chatbots used
            </p>
          </div>
        </div>
        <div style={{ width: 160, height: 6, backgroundColor: "white", borderRadius: 999, overflow: "hidden" }}>
          <div style={{
            height: "100%", width: `${usagePercent}%`, borderRadius: 999,
            background: bannerIsError
              ? `linear-gradient(to right,${tokens.error.DEFAULT},#F97316)`
              : `linear-gradient(to right,${tokens.primary[500]},${tokens.primary[400]})`,
            transition: "width 500ms ease",
          }} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// 📊 Stat Card
// ─────────────────────────────────────────────────────────
function StatCard({ label, value, sub, subColor }) {
  return (
    <div style={{
      minWidth: 160, padding: "20px 24px", borderRadius: 14,
      background: "rgba(255,255,255,0.07)",
      border: "1px solid rgba(255,255,255,0.12)",
      backdropFilter: "blur(8px)", flexShrink: 0,
    }}>
      <p style={{
        fontSize: "0.6875rem", fontWeight: 700, color: "rgba(255,255,255,0.5)",
        letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 8px",
      }}>
        {label}
      </p>
      <p style={{
        fontSize: "2rem", fontWeight: 800, color: "white",
        margin: "0 0 6px", lineHeight: 1, letterSpacing: "-0.02em",
      }}>
        {value}
      </p>
      <p style={{ fontSize: "0.75rem", color: subColor, margin: 0, fontWeight: 500 }}>
        {sub}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// 🤖 Bot Card
// ─────────────────────────────────────────────────────────
const BOT_ICON_COLORS = [
  { bg: "#E0EEFF", color: "#0D7FFF" },
  { bg: "#FEF3C7", color: "#D97706" },
  { bg: "#D1FAE5", color: "#059669" },
  { bg: "#EDE9FE", color: "#7C3AED" },
  { bg: "#FEE2E2", color: "#DC2626" },
];

function BotCard({ bot, tokens, onView, onManage }) {
  const [hovered, setHovered] = useState(false);

  const colorIdx   = (bot.id?.charCodeAt(0) || 0) % BOT_ICON_COLORS.length;
  const iconStyle  = BOT_ICON_COLORS[colorIdx];
  const isTraining = bot.status === "training";
  const statusLabel = isTraining ? "TRAINING" : "LIVE";
  const statusColor = isTraining ? tokens.warning.DEFAULT : tokens.success.DEFAULT;
  const statusBg    = isTraining ? tokens.warning.light   : tokens.success.light;
  const totalChats  = bot.total_chats || bot.chats  || "–";
  const avgResponse = bot.avg_response || "–";
  const sentiment   = bot.sentiment ?? bot.accuracy ?? null;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "white", borderRadius: 16,
        border: `1.5px solid ${hovered ? tokens.primary[300] : tokens.neutral[200]}`,
        padding: 24, display: "flex", flexDirection: "column",
        cursor: "default",
        boxShadow: hovered ? tokens.shadow.lg : tokens.shadow.sm,
        transform: hovered ? "translateY(-3px)" : "none",
        transition: "all 220ms ease",
      }}
    >
      {/* Top row */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{
          width: 48, height: 48, borderRadius: 14, background: iconStyle.bg,
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <Bot size={22} color={iconStyle.color} />
        </div>
        <span style={{
          display: "inline-flex", alignItems: "center", gap: 5,
          padding: "4px 10px", borderRadius: 6,
          fontSize: "0.6875rem", fontWeight: 700, letterSpacing: "0.06em",
          background: statusBg, color: statusColor,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor, display: "inline-block" }} />
          {statusLabel}
        </span>
      </div>

      <h3 style={{ fontSize: "1.0625rem", fontWeight: 700, color: tokens.neutral[800], margin: "0 0 4px" }}>
        {bot.name}
      </h3>

      <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
        {[Globe, BarChart3].map((Icon, i) => <Icon key={i} size={14} color={tokens.neutral[400]} />)}
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
        <StatMini label="TOTAL CHATS"  value={typeof totalChats === "number" ? totalChats.toLocaleString() : totalChats} tokens={tokens} />
        <StatMini label="AVG RESPONSE" value={avgResponse} tokens={tokens} />
      </div>

      {/* Sentiment badge */}
      {sentiment !== null && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "8px 12px", borderRadius: 8,
          background: tokens.neutral[50], border: `1px solid ${tokens.neutral[200]}`,
          marginBottom: 20,
        }}>
          <span style={{ fontSize: "0.8125rem", color: tokens.neutral[600], fontWeight: 500 }}>
            {isTraining ? "Epoch Accuracy" : "Sentiment Analysis"}
          </span>
          <span style={{
            fontSize: "0.8125rem", fontWeight: 700,
            color: isTraining ? tokens.warning.dark : tokens.success.dark,
            background: isTraining ? tokens.warning.light : tokens.success.light,
            padding: "2px 8px", borderRadius: 5,
          }}>
            {typeof sentiment === "number" ? `${sentiment}% Positive` : sentiment}
          </span>
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginTop: "auto" }}>
        <OutlineBtn tokens={tokens} onClick={onView}>
          {isTraining ? "View Details" : "View Analytics"}
        </OutlineBtn>
        <FilledBtn tokens={tokens} onClick={onManage}>
          {isTraining ? "Configure" : "Manage"}
        </FilledBtn>
      </div>
    </div>
  );
}

function StatMini({ label, value, tokens }) {
  return (
    <div>
      <p style={{
        fontSize: "0.625rem", fontWeight: 700, color: tokens.neutral[400],
        letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 4px",
      }}>
        {label}
      </p>
      <p style={{ fontSize: "1.125rem", fontWeight: 700, color: tokens.neutral[800], margin: 0 }}>
        {value}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// ➕ Deploy New Agent Card
// ─────────────────────────────────────────────────────────
function DeployCard({ canCreate, isCreating, tokens, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? tokens.neutral[50] : "white",
        borderRadius: 16, padding: 24,
        border: `2px dashed ${hovered ? tokens.primary[400] : tokens.neutral[300]}`,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        gap: 16, minHeight: 280,
        cursor: canCreate ? "pointer" : "not-allowed",
        transition: "all 200ms ease",
        boxShadow: hovered && canCreate ? tokens.shadow.md : "none",
        transform: hovered && canCreate ? "translateY(-3px)" : "none",
      }}
    >
      <div style={{
        width: 52, height: 52, borderRadius: "50%",
        background: hovered && canCreate
          ? `linear-gradient(135deg,${tokens.primary[500]},${tokens.primary[600]})`
          : tokens.neutral[100],
        border: `2px solid ${hovered && canCreate ? "transparent" : tokens.neutral[300]}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 200ms ease",
        boxShadow: hovered && canCreate ? tokens.shadow.md : "none",
      }}>
        {isCreating
          ? <div style={{
              width: 22, height: 22, borderRadius: "50%",
              border: "3px solid white", borderTopColor: "transparent",
              animation: "spin 0.8s linear infinite",
            }} />
          : <Plus size={22} color={hovered && canCreate ? "white" : tokens.neutral[500]} />
        }
      </div>
      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: "1.0625rem", fontWeight: 700, color: tokens.neutral[800], margin: "0 0 6px" }}>
          {isCreating ? "Creating…" : "Deploy New Chatbot"}
        </p>
        <p style={{ fontSize: "0.875rem", color: tokens.neutral[400], margin: 0, lineHeight: 1.5 }}>
          {canCreate
            ? "Scale your intelligence fleet with a new specialized module."
            : "Upgrade your plan to add more agents."}
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// 🏗️ Architecture Health
// ─────────────────────────────────────────────────────────
function ArchitectureHealth({ tokens }) {
  return (
    <div style={{
      background: "white", borderRadius: 16,
      border: `1px solid ${tokens.neutral[200]}`,
      padding: 32, boxShadow: tokens.shadow.sm,
      display: "grid", gridTemplateColumns: "1fr auto",
      gap: 32, alignItems: "start",
    }}>
      <div>
        <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: tokens.neutral[800], margin: "0 0 12px" }}>
          Architecture Health
        </h3>
        <p style={{
          fontSize: "0.9rem", color: tokens.neutral[500],
          lineHeight: 1.65, margin: "0 0 28px", maxWidth: 340,
        }}>
          Your distributed chatbot nodes are performing within optimal latency
          parameters. System load is currently balanced across 4 regions.
        </p>
        <div style={{ display: "flex", gap: 32 }}>
          <HealthMetric label="GLOBAL LATENCY" value="240ms"   tokens={tokens} />
          <HealthMetric label="UPTIME"          value="99.98%" tokens={tokens} />
        </div>
      </div>

      {/* Network visual */}
      <div style={{
        width: 180, height: 140, borderRadius: 12, overflow: "hidden",
        background: "linear-gradient(135deg,#0f1923,#0d2137)",
        position: "relative", flexShrink: 0, boxShadow: tokens.shadow.dark,
      }}>
        <svg viewBox="0 0 180 140" style={{ width: "100%", height: "100%", opacity: 0.8 }}>
          <defs>
            <radialGradient id="healthGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%"   stopColor="#00aaff" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#001a33" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="90" cy="70" rx="70" ry="50" fill="url(#healthGlow)" />
          {[[90,40],[60,60],[120,60],[45,85],[90,80],[135,82],[65,105],[115,100],[90,115]].map(([cx,cy],i)=>(
            <circle key={i} cx={cx} cy={cy} r={i===4?5:3} fill={i===4?"#33aaff":"#0D7FFF"} opacity={0.9} />
          ))}
          {[[90,40,60,60],[90,40,120,60],[60,60,45,85],[60,60,90,80],[120,60,135,82],[120,60,90,80],[45,85,65,105],[90,80,65,105],[90,80,115,100],[135,82,115,100],[65,105,90,115],[115,100,90,115]].map(([x1,y1,x2,y2],i)=>(
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0D7FFF" strokeWidth="0.7" opacity="0.35" />
          ))}
        </svg>
      </div>
    </div>
  );
}

function HealthMetric({ label, value, tokens }) {
  return (
    <div>
      <p style={{
        fontSize: "0.625rem", fontWeight: 700, letterSpacing: "0.1em",
        textTransform: "uppercase", color: tokens.neutral[400], margin: "0 0 4px",
      }}>
        {label}
      </p>
      <p style={{
        fontSize: "1.625rem", fontWeight: 800,
        color: tokens.primary[600], margin: 0, letterSpacing: "-0.02em",
      }}>
        {value}
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// 💡 Quick Insights
// ─────────────────────────────────────────────────────────
function QuickInsights({ tokens, chatbots }) {
  const [hovered, setHovered] = useState(false);

  const insights = [
    {
      Icon: Zap,
      color: tokens.primary[500], bg: tokens.primary[50],
      title: "Optimization available",
      body: chatbots[0]
        ? `${chatbots[0].name} is ready for production deployment.`
        : "Your first bot is ready for production deployment.",
    },
    {
      Icon: AlertTriangle,
      color: tokens.error.DEFAULT, bg: tokens.error.light,
      title: "High Traffic Alert",
      body: chatbots[0]
        ? `${chatbots[0].name} is handling 200% normal load.`
        : "Customer Support Bot is handling 200% normal load.",
    },
  ];

  return (
    <div style={{
      background: tokens.neutral[50], borderRadius: 16,
      border: `1px solid ${tokens.neutral[200]}`,
      padding: 24, boxShadow: tokens.shadow.sm,
      display: "flex", flexDirection: "column",
    }}>
      <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: tokens.neutral[800], margin: "0 0 20px" }}>
        Quick Insights
      </h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1 }}>
        {insights.map((ins) => (
          <div key={ins.title} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8, flexShrink: 0,
              background: ins.bg, display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <ins.Icon size={15} color={ins.color} />
            </div>
            <div>
              <p style={{ fontSize: "0.875rem", fontWeight: 600, color: tokens.neutral[800], margin: "0 0 2px" }}>
                {ins.title}
              </p>
              <p style={{ fontSize: "0.8125rem", color: tokens.neutral[500], margin: 0, lineHeight: 1.5 }}>
                {ins.body}
              </p>
            </div>
          </div>
        ))}
      </div>
      <button
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          marginTop: 24, width: "100%", padding: "11px 0", borderRadius: 10,
          border: `1.5px solid ${hovered ? tokens.primary[500] : tokens.neutral[200]}`,
          background: hovered ? tokens.primary[50] : "white",
          fontSize: "0.875rem", fontWeight: 600,
          color: hovered ? tokens.primary[600] : tokens.neutral[600],
          cursor: "pointer", transition: "all 180ms ease",
        }}
      >
        View All System Logs
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Button utilities (fleet-internal)
// ─────────────────────────────────────────────────────────
function OutlineBtn({ tokens, onClick, children }) {
  const [h, setH] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        flex: 1, padding: "9px 0", borderRadius: 9,
        border: `1.5px solid ${h ? tokens.primary[400] : tokens.neutral[300]}`,
        background: h ? tokens.primary[50] : "white",
        fontSize: "0.8125rem", fontWeight: 600,
        color: h ? tokens.primary[600] : tokens.neutral[600],
        cursor: "pointer", transition: "all 160ms ease",
      }}
    >
      {children}
    </button>
  );
}

function FilledBtn({ tokens, onClick, children }) {
  const [h, setH] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        flex: 1, padding: "9px 0", borderRadius: 9, border: "none",
        background: h
          ? `linear-gradient(135deg,${tokens.primary[600]},${tokens.primary[700]})`
          : `linear-gradient(135deg,${tokens.primary[500]},${tokens.primary[600]})`,
        color: "white", fontSize: "0.8125rem", fontWeight: 600,
        cursor: "pointer", transition: "all 160ms ease",
        boxShadow: h ? tokens.shadow.md : "none",
        transform: h ? "translateY(-1px)" : "none",
      }}
    >
      {children}
    </button>
  );
}