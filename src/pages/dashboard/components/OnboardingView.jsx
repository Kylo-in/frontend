// ==========================================================
// File: src/pages/dashboard/components/OnboardingView.jsx
// Onboarding hero — shown when chatbots.length === 0
// Includes: HeroVisualCard, StepCard, ResourceRow, HoverButton
// ==========================================================
import React, { useState } from "react";
import { ArrowRight, BookOpen, Play, Users, Bot, Palette, FlaskConical, Globe, ExternalLink } from "lucide-react";

const ONBOARDING_STEPS = [
  { id: "connect",   Icon: Bot,          title: "Connect Data Source",  description: "Upload PDFs, docs, or crawl your URL."  },
  { id: "customize", Icon: Palette,      title: "Customize Appearance", description: "Match your brand's colors and voice."    },
  { id: "test",      Icon: FlaskConical, title: "Test Bot",             description: "Try out conversations in the sandbox."  },
  { id: "deploy",    Icon: Globe,        title: "Deploy to Website",    description: "Get your embed code or API keys."       },
];

const RESOURCES = [
  { Icon: BookOpen, label: "Documentation"   },
  { Icon: Play,     label: "Video Tutorials" },
  { Icon: Users,    label: "Join Community"  },
];

// ─────────────────────────────────────────────────────────
// 🌱 Onboarding View (root export)
// ─────────────────────────────────────────────────────────
export default function OnboardingView({ isCreating, completedSteps, toggleStep, tokens, onCreateChatbot }) {
  const progressPercent = Math.round((completedSteps.length / ONBOARDING_STEPS.length) * 100);

  return (
    <div
      className="dash-fade"
      style={{
        width: "100%", maxWidth: 1200,
        margin: "0 auto", padding: "32px 40px 64px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── Hero ─────────────────────────────────────── */}
      <div style={{
        display: "grid", gridTemplateColumns: "1fr 380px",
        gap: 40, alignItems: "center", marginBottom: 48,
      }}>
        <div>
          <div style={{
            display: "inline-block", padding: "5px 14px", borderRadius: 8,
            border: `1px solid ${tokens.neutral[300]}`, background: tokens.neutral[100],
            fontSize: "0.75rem", fontWeight: 600, color: tokens.neutral[600],
            letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 24,
          }}>
            New Account
          </div>
          <h1 style={{
            fontSize: "3.25rem", fontWeight: 800, color: tokens.neutral[900],
            lineHeight: 1.1, letterSpacing: "-0.02em", margin: "0 0 20px",
          }}>
            Let's build your first{" "}
            <em style={{ color: tokens.primary[500], fontStyle: "italic" }}>AI assistant.</em>
          </h1>
          <p style={{
            fontSize: "1.0625rem", color: tokens.neutral[500],
            lineHeight: 1.7, maxWidth: 520, margin: "0 0 36px",
          }}>
            Transform your website content or documents into an intelligent chatbot
            in minutes. Our cognitive engine maps your data to natural conversation.
          </p>
          <HoverButton onClick={onCreateChatbot} disabled={isCreating} tokens={tokens}>
            {isCreating ? "Creating..." : "Create Your First Bot"}
            {!isCreating && <ArrowRight size={18} />}
          </HoverButton>
        </div>
        <HeroVisualCard tokens={tokens} />
      </div>

      {/* ── Getting Started + Resources ───────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 32, alignItems: "start" }}>
        <div style={{
          background: "white", borderRadius: 16,
          border: `1px solid ${tokens.neutral[200]}`,
          padding: 32, boxShadow: tokens.shadow.sm,
        }}>
          <div style={{
            display: "flex", alignItems: "flex-start",
            justifyContent: "space-between", marginBottom: 28,
          }}>
            <div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: tokens.neutral[800], margin: "0 0 4px" }}>
                Getting Started
              </h2>
              <p style={{ fontSize: "0.875rem", color: tokens.neutral[500], margin: 0 }}>
                Complete these steps to launch your assistant.
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "1.75rem", fontWeight: 800, color: tokens.primary[500], lineHeight: 1 }}>
                {progressPercent}%
              </div>
              <div style={{
                fontSize: "0.6875rem", fontWeight: 600, color: tokens.neutral[400],
                letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2,
              }}>
                Progress
              </div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {ONBOARDING_STEPS.map((step) => (
              <StepCard
                key={step.id} step={step}
                done={completedSteps.includes(step.id)}
                tokens={tokens}
                onToggle={() => toggleStep(step.id)}
              />
            ))}
          </div>
        </div>

        <div style={{
          background: tokens.neutral[100], borderRadius: 16,
          border: `1px solid ${tokens.neutral[200]}`,
          padding: 28, boxShadow: tokens.shadow.sm,
        }}>
          <h2 style={{ fontSize: "1.125rem", fontWeight: 700, color: tokens.neutral[800], margin: "0 0 20px" }}>
            Resources
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {RESOURCES.map((res) => <ResourceRow key={res.label} res={res} tokens={tokens} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────
function HeroVisualCard({ tokens }) {
  return (
    <div style={{
      position: "relative", borderRadius: 20, overflow: "hidden", height: 320,
      background: "linear-gradient(135deg,#0f1923 0%,#0d2137 50%,#0a1628 100%)",
      boxShadow: tokens.shadow.xl,
    }}>
      <svg viewBox="0 0 380 320" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.75 }}>
        <defs>
          <radialGradient id="heroGlow2" cx="50%" cy="45%" r="55%">
            <stop offset="0%"   stopColor="#00aaff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#001a33" stopOpacity="0"    />
          </radialGradient>
        </defs>
        <ellipse cx="190" cy="150" rx="160" ry="90" fill="url(#heroGlow2)" />
        {[[190,100],[130,130],[250,130],[100,170],[190,160],[280,165],[145,200],[240,195],[190,230],[310,130],[80,140]].map(([cx,cy],i)=>(
          <circle key={i} cx={cx} cy={cy} r={i===4?5:3.5} fill={i===4?"#33aaff":"#0D7FFF"} opacity={0.85} />
        ))}
        {[[190,100,130,130],[190,100,250,130],[130,130,100,170],[130,130,190,160],[250,130,280,165],[250,130,190,160],[100,170,145,200],[190,160,145,200],[190,160,240,195],[280,165,240,195],[145,200,190,230],[240,195,190,230],[190,100,310,130],[100,170,80,140],[250,130,310,130]].map(([x1,y1,x2,y2],i)=>(
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0D7FFF" strokeWidth="0.8" opacity="0.35" />
        ))}
      </svg>
      <div style={{
        position: "absolute", bottom: 20, left: 20, right: 20,
        background: "rgba(255,255,255,0.10)",
        backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
        borderRadius: 12, padding: "16px 18px",
        border: "1px solid rgba(255,255,255,0.15)",
      }}>
        <p style={{ fontSize: "0.9375rem", fontWeight: 700, color: "white", margin: "0 0 4px" }}>Platform Power</p>
        <p style={{ fontSize: "0.8125rem", color: "rgba(255,255,255,0.65)", margin: 0, lineHeight: 1.5 }}>
          Join 50,000+ architects building the future of conversational intelligence.
        </p>
      </div>
    </div>
  );
}

function StepCard({ step, done, tokens, onToggle }) {
  const [hovered, setHovered] = useState(false);
  const { Icon } = step;
  return (
    <div
      onClick={onToggle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex", alignItems: "flex-start", gap: 14,
        padding: "18px 16px", borderRadius: 12,
        border: `1.5px solid ${done ? tokens.primary[200] : hovered ? tokens.neutral[300] : tokens.neutral[200]}`,
        background: done ? `linear-gradient(135deg,${tokens.primary[50]},#fff)` : hovered ? tokens.neutral[50] : "white",
        cursor: "pointer", transition: "all 180ms ease",
        boxShadow: hovered ? tokens.shadow.sm : "none",
      }}
    >
      <div style={{
        flexShrink: 0, marginTop: 2, width: 20, height: 20, borderRadius: "50%",
        border: `2px solid ${done ? tokens.primary[500] : tokens.neutral[300]}`,
        background: done ? `linear-gradient(135deg,${tokens.primary[500]},${tokens.primary[600]})` : "white",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 180ms ease",
        boxShadow: done ? tokens.shadow.md : "none",
      }}>
        {done && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <div>
        <p style={{ fontSize: "0.9375rem", fontWeight: 600, margin: "0 0 3px", lineHeight: 1.3, color: done ? tokens.primary[700] : tokens.neutral[800] }}>
          {step.title}
        </p>
        <p style={{ fontSize: "0.8125rem", color: tokens.neutral[400], margin: 0, lineHeight: 1.5 }}>
          {step.description}
        </p>
      </div>
    </div>
  );
}

function ResourceRow({ res, tokens }) {
  const [hovered, setHovered] = useState(false);
  const { Icon } = res;
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 16px", borderRadius: 12, background: "white",
        border: `1px solid ${hovered ? tokens.primary[200] : tokens.neutral[200]}`,
        cursor: "pointer",
        boxShadow: hovered ? tokens.shadow.md : tokens.shadow.sm,
        transform: hovered ? "translateY(-1px)" : "none",
        transition: "all 180ms ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: tokens.primary[50], border: `1px solid ${tokens.primary[100]}`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon size={17} color={tokens.primary[500]} />
        </div>
        <span style={{ fontSize: "0.9375rem", fontWeight: 600, color: tokens.neutral[700] }}>{res.label}</span>
      </div>
      <ExternalLink size={15} color={tokens.neutral[400]} />
    </div>
  );
}

function HoverButton({ onClick, disabled, tokens, children }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick} disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "inline-flex", alignItems: "center", gap: 10,
        padding: "14px 28px", borderRadius: 12, border: "none",
        background: `linear-gradient(135deg,${tokens.primary[500]},${tokens.primary[600]})`,
        color: "white", fontSize: "1rem", fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        boxShadow: hovered && !disabled ? tokens.shadow.lg : tokens.shadow.md,
        opacity: disabled ? 0.7 : 1,
        transform: hovered && !disabled ? "translateY(-2px)" : "none",
        transition: "all 200ms ease",
      }}
    >
      {children}
    </button>
  );
}