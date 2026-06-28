// src/features/chatbots/list/components/OnboardingView.jsx
// ==========================================================
// Onboarding hero — shown when chatbots.length === 0.
//
// Theme-aware: all surface/text colors flow through the alias
// tokens (--surface, --text, --border, --accent) so the same JSX
// renders correctly in both light and dark via the `.dark` class
// on the root.
// ==========================================================
import React, { useEffect, useState } from "react";
import {
  ArrowRight, BookOpen, Play, Users, Database, Palette, FlaskConical,
  Globe, ExternalLink, ShoppingBag, HeartPulse, GraduationCap, Building2,
  Sparkles, Zap, Lock, Check, MessageSquare, X,
} from "lucide-react";

const ONBOARDING_STEPS = [
  { id: "connect",   Icon: Database,     title: "Connect a data source", description: "Upload PDFs and docs, or crawl your website URL.", time: "2 min" },
  { id: "customize", Icon: Palette,      title: "Customise appearance",  title2: "Customize appearance", description: "Match your brand colours, name and tone of voice.", time: "1 min" },
  { id: "test",      Icon: FlaskConical, title: "Test your agent",       description: "Try real conversations in the sandbox preview.",  time: "1 min" },
  { id: "deploy",    Icon: Globe,        title: "Deploy",                description: "Drop the widget on your site or connect WhatsApp.", time: "1 min" },
];

const RESOURCES = [
  { Icon: BookOpen, label: "Documentation",   blurb: "Quick-start guides and API reference", href: "https://docs.kylo.ai" },
  { Icon: Play,     label: "Video tutorials", blurb: "Watch 2-minute walkthroughs",          href: "https://www.youtube.com/@kylo-ai" },
  { Icon: Users,    label: "Join the community", blurb: "Chat with 5,000+ builders",         href: "https://discord.gg/kylo" },
];

// 4 popular templates shown as colourful one-click cards on the hero.
const QUICK_TEMPLATES = [
  { Icon: ShoppingBag,   label: "E-commerce",  color: "#0D7FFF", bg: "rgba(13,127,255,0.10)"  },
  { Icon: Building2,     label: "Real estate", color: "#22C55E", bg: "rgba(34,197,94,0.10)"   },
  { Icon: HeartPulse,    label: "Clinic",      color: "#06B6D4", bg: "rgba(6,182,212,0.10)"   },
  { Icon: GraduationCap, label: "Edtech",      color: "#F97316", bg: "rgba(249,115,22,0.10)"  },
];

// ─────────────────────────────────────────────────────────
// Onboarding View (root export)
// ─────────────────────────────────────────────────────────
export default function OnboardingView({
  isCreating, completedSteps, toggleStep,
  userName, onCreateChatbot, onPickTemplate, locked = false,
}) {
  const totalSteps = ONBOARDING_STEPS.length;
  const doneCount = completedSteps.length;
  const progressPercent = Math.round((doneCount / totalSteps) * 100);
  const stepsLeft = totalSteps - doneCount;
  const greeting = userName ? `${greetingPrefix()}, ${userName}` : "Welcome";

  return (
    <div className="onboard-shell">
      {/* ────────────────────────── Hero ────────────────────────── */}
      <section className="onboard-hero">
        {/* Soft accent glow + dot grid sit behind both columns */}
        <div className="onboard-hero-glow" aria-hidden />
        <div className="onboard-hero-dots" aria-hidden />

        <div className="onboard-hero-grid">
          {/* Left: copy + CTA + template chips */}
          <div className="onboard-hero-copy">
            <div className="onboard-pill">
              <Sparkles size={12} />
              Get live in under 5 minutes
            </div>

            <h1 className="onboard-headline">
              {greeting}.<br />
              Build your first{" "}
              <span className="onboard-headline-flourish">AI assistant</span>
            </h1>

            <p className="onboard-subhead">
              Point Kylo at your website or upload your docs. Our retrieval
              engine indexes everything and your AI agent answers customers in
              your voice, grounded in your content.
            </p>

            <div className="onboard-cta-row">
              <button
                type="button"
                className="onboard-cta-btn"
                disabled={isCreating || locked}
                onClick={() => onCreateChatbot()}
              >
                {locked ? (
                  <>
                    <Lock size={16} />
                    Upgrade to create an agent
                  </>
                ) : isCreating ? (
                  "Creating…"
                ) : (
                  <>
                    Create your first agent
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <span className="onboard-cta-hint">
                {locked ? (
                  <>Your free trial has ended — upgrade to keep building.</>
                ) : (
                  <>
                    <Check size={13} className="onboard-cta-check" />
                    No credit card needed
                  </>
                )}
              </span>
            </div>

            <div className="onboard-templates">
              <p className="onboard-templates-label">Or start from a template</p>
              <div className="onboard-templates-row">
                {QUICK_TEMPLATES.map((t) => (
                  <QuickTemplate key={t.label} {...t} onClick={onPickTemplate} />
                ))}
              </div>
            </div>
          </div>

          {/* Right: floating widget preview */}
          <div className="onboard-hero-preview">
            <HeroChatPreview />
          </div>
        </div>
      </section>

      {/* ────────────────────── Getting started + Resources ────────────────────── */}
      <section className="onboard-grid">
        <div className="onboard-card">
          <div className="onboard-card-header">
            <div>
              <h2 className="onboard-card-title">Getting started</h2>
              <p className="onboard-card-sub">
                {stepsLeft === 0
                  ? "All set — your assistant is ready to launch."
                  : `Four quick steps to launch — about 5 minutes total.`}
              </p>
            </div>
            <div className="onboard-progress-meter">
              <div className="onboard-progress-num">
                <span className="onboard-progress-done">{doneCount}</span>
                <span className="onboard-progress-slash">/{totalSteps}</span>
              </div>
              <div className="onboard-progress-label">DONE</div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="onboard-progress-track">
            <div
              className="onboard-progress-fill"
              style={{ width: `${Math.max(progressPercent, 3)}%` }}
            />
          </div>

          <div className="onboard-steps-grid">
            {ONBOARDING_STEPS.map((step) => (
              <StepCard
                key={step.id}
                step={step}
                done={completedSteps.includes(step.id)}
                onToggle={() => toggleStep(step.id)}
              />
            ))}
          </div>
        </div>

        <aside className="onboard-card onboard-resources">
          <h2 className="onboard-card-title">Resources</h2>
          <div className="onboard-resources-list">
            {RESOURCES.map((res) => (
              <ResourceRow key={res.label} res={res} />
            ))}
            <TalkToHumanRow />
          </div>
        </aside>
      </section>

      <OnboardStyles />
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Greeting helper — friendly time-of-day prefix
// ─────────────────────────────────────────────────────────
function greetingPrefix() {
  const h = new Date().getHours();
  if (h < 5)  return "Hey night owl";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Hi";
}

// ─────────────────────────────────────────────────────────
// Quick-start template chip
// ─────────────────────────────────────────────────────────
function QuickTemplate({ Icon, label, color, bg, onClick }) {
  return (
    <button
      onClick={onClick}
      className="onboard-template-chip"
      style={{ "--chip-color": color, "--chip-bg": bg }}
    >
      <span className="onboard-template-icon">
        <Icon size={13} color={color} />
      </span>
      {label}
    </button>
  );
}

// ─────────────────────────────────────────────────────────
// Animated chat preview — matches the embedded widget.
// Bubbles type-in one at a time on a loop.
// ─────────────────────────────────────────────────────────
const PREVIEW_THREAD = [
  { role: "bot",  text: "Hi! I'm the Sunrise Dental assistant. How can I help today?" },
  { role: "user", text: "Are you open on Sunday?" },
  { role: "bot",  text: "Yes — we're open Sundays 10 am to 2 pm at our Indiranagar clinic. Would you like to book a slot?" },
];

function HeroChatPreview() {
  const [shown, setShown]   = useState(1);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer;
    const tick = () => {
      if (cancelled) return;
      setTyping(true);
      timer = setTimeout(() => {
        if (cancelled) return;
        setTyping(false);
        setShown((s) => (s >= PREVIEW_THREAD.length ? 1 : s + 1));
        timer = setTimeout(tick, 2200);
      }, 1100);
    };
    timer = setTimeout(tick, 1600);
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);

  const items     = PREVIEW_THREAD.slice(0, shown);
  const nextIsBot = (PREVIEW_THREAD[shown] || {}).role === "bot";

  return (
    <div className="onboard-widget">
      {/* Widget header */}
      <div className="onboard-widget-header">
        <div className="onboard-widget-avatar">SD</div>
        <div className="onboard-widget-meta">
          <div className="onboard-widget-name">Sunrise Dental</div>
          <div className="onboard-widget-status">
            <span className="onboard-widget-dot" />
            Online · replies instantly
          </div>
        </div>
        <button className="onboard-widget-close" aria-hidden tabIndex={-1}>
          <X size={14} />
        </button>
      </div>

      {/* Messages */}
      <div className="onboard-widget-body">
        {items.map((m, i) => (
          <PreviewBubble key={i} role={m.role} text={m.text} />
        ))}
        {typing && <PreviewBubble role={nextIsBot ? "bot" : "user"} typing />}
      </div>

      {/* Composer */}
      <div className="onboard-widget-composer">
        <div className="onboard-widget-input">Type a message…</div>
        <button className="onboard-widget-send" aria-hidden tabIndex={-1}>
          <ArrowRight size={14} color="#fff" />
        </button>
      </div>

      <div className="onboard-widget-footer">
        <span className="onboard-widget-footer-mark">k</span>
        Powered by <strong>Kylo</strong>
      </div>
    </div>
  );
}

function PreviewBubble({ role, text, typing }) {
  const isUser = role === "user";
  return (
    <div className={`onboard-bubble-row ${isUser ? "is-user" : "is-bot"}`}>
      <div className={`onboard-bubble ${isUser ? "is-user" : "is-bot"}`}>
        {typing ? (
          <span className="onboard-typing">
            <span /><span /><span />
          </span>
        ) : text}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Getting Started step card
// ─────────────────────────────────────────────────────────
function StepCard({ step, done, onToggle }) {
  const { Icon } = step;
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`onboard-step ${done ? "is-done" : ""}`}
    >
      <span className="onboard-step-icon">
        {done ? <Check size={14} strokeWidth={2.6} /> : <Icon size={15} />}
      </span>
      <span className="onboard-step-body">
        <span className="onboard-step-head">
          <span className="onboard-step-title">{step.title}</span>
          <span className="onboard-step-time">{step.time}</span>
        </span>
        <span className="onboard-step-desc">{step.description}</span>
      </span>
    </button>
  );
}

function ResourceRow({ res }) {
  const { Icon } = res;
  return (
    <a
      href={res.href || "#"}
      target="_blank"
      rel="noopener noreferrer"
      className="onboard-resource-row"
    >
      <span className="onboard-resource-icon">
        <Icon size={15} />
      </span>
      <span className="onboard-resource-body">
        <span className="onboard-resource-label">{res.label}</span>
        <span className="onboard-resource-blurb">{res.blurb}</span>
      </span>
      <ExternalLink size={13} className="onboard-resource-arrow" />
    </a>
  );
}

function TalkToHumanRow() {
  const handleChat = () => {
    const supportEmail = "support@kylo.app";
    const subject = encodeURIComponent("Onboarding help");
    window.location.href = `mailto:${supportEmail}?subject=${subject}`;
  };

  return (
    <div className="onboard-resource-row onboard-resource-row--talk">
      <span className="onboard-resource-icon onboard-resource-icon--talk">
        <MessageSquare size={15} />
      </span>
      <span className="onboard-resource-body">
        <span className="onboard-resource-label">Talk to a human</span>
        <span className="onboard-resource-blurb">Onboarding help in English or Hindi</span>
      </span>
      <button type="button" onClick={handleChat} className="onboard-resource-chat-btn">
        Chat
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Scoped styles — alias tokens (--surface, --border, --text…)
// so the same markup renders correctly in both themes.
// ─────────────────────────────────────────────────────────
function OnboardStyles() {
  return (
    <style>{`
      .onboard-shell {
        position: relative;
        width: 100%;
        padding: 32px 32px 56px;
        font-family: var(--font-sans);
        /* Fill the remaining column height and scroll, mirroring .page.
           Without flex/min-height/overflow the hero just spilled past the
           fixed-height (overflow-hidden) dashboard column, so everything
           below the fold — Getting started, Resources — was unreachable. */
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        /* The scroll container is FULL WIDTH (so its scrollbar sits at the
           window edge, not floating mid-screen at the old 1200px column edge).
           Content is centred via the children rule below. */
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      /* Centre the hero + grid at a comfortable max width inside the
         full-width scroll area. */
      .onboard-shell > * {
        width: 100%;
        max-width: 1200px;
      }

      /* ── Hero ─────────────────────────────────────────────── */
      .onboard-hero {
        position: relative;
        border-radius: 20px;
        padding: 36px 40px 32px;
        background: var(--surface);
        border: 1px solid var(--hairline);
        overflow: hidden;
        margin-bottom: 22px;
      }
      .dark .onboard-hero {
        background: linear-gradient(180deg, #0B1226 0%, #0A0E1F 100%);
        border-color: rgba(255,255,255,0.06);
      }

      .onboard-hero-glow {
        position: absolute;
        right: -120px; top: -160px;
        width: 420px; height: 420px;
        background: radial-gradient(circle, rgba(13,127,255,0.20) 0%, transparent 70%);
        filter: blur(20px);
        pointer-events: none;
      }
      .dark .onboard-hero-glow {
        background: radial-gradient(circle, rgba(30,124,255,0.45) 0%, transparent 70%);
      }

      .onboard-hero-dots {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(15,23,42,0.06) 1px, transparent 1.5px);
        background-size: 14px 14px;
        mask-image: radial-gradient(circle at 90% 0%, black, transparent 70%);
        -webkit-mask-image: radial-gradient(circle at 90% 0%, black, transparent 70%);
        pointer-events: none;
      }
      .dark .onboard-hero-dots {
        background-image: radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1.5px);
      }

      .onboard-hero-grid {
        position: relative;
        display: grid;
        grid-template-columns: 1.25fr 360px;
        gap: 40px;
        align-items: center;
        z-index: 1;
      }
      @media (max-width: 980px) {
        .onboard-hero-grid { grid-template-columns: 1fr; }
        .onboard-hero-preview { display: none; }
      }

      .onboard-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border-radius: 999px;
        border: 1px solid var(--accent-100);
        background: var(--accent-50);
        color: var(--accent);
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.01em;
        margin-bottom: 16px;
      }
      .dark .onboard-pill {
        background: rgba(13,127,255,0.10);
        border-color: rgba(13,127,255,0.20);
        color: #6EB1FF;
      }

      .onboard-headline {
        margin: 0 0 12px;
        font-size: clamp(2rem, 2.4vw, 2.75rem);
        line-height: 1.1;
        letter-spacing: -0.025em;
        font-weight: 800;
        color: var(--ink-900);
        max-width: 540px;
      }
      .onboard-headline-flourish {
        background: linear-gradient(120deg, var(--accent), #7C5CFF 60%, #EC4899);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
        color: transparent;
        font-style: italic;
        font-weight: 800;
      }

      .onboard-subhead {
        margin: 0 0 24px;
        font-size: 15px;
        line-height: 1.55;
        color: var(--ink-500);
        max-width: 480px;
      }

      .onboard-cta-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 24px;
      }
      .onboard-cta-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 12px 22px;
        border-radius: 12px;
        border: none;
        background: linear-gradient(135deg, var(--accent), #7C5CFF);
        color: #fff;
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 6px 16px rgba(13,127,255,0.32);
        transition: transform 160ms ease, box-shadow 160ms ease, opacity 120ms;
      }
      .onboard-cta-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 10px 22px rgba(124,92,255,0.42);
      }
      .onboard-cta-btn:disabled { opacity: 0.65; cursor: not-allowed; }

      .onboard-cta-hint {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12.5px;
        color: var(--ink-500);
        font-weight: 500;
      }
      .onboard-cta-check { color: var(--accent); }

      .onboard-templates-label {
        margin: 0 0 10px;
        font-size: 11px;
        font-weight: 700;
        color: var(--ink-400);
        text-transform: uppercase;
        letter-spacing: 0.1em;
      }
      .onboard-templates-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .onboard-template-chip {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px 8px 10px;
        border-radius: 100px;
        background: var(--surface);
        border: 1.5px solid var(--hairline-2);
        color: var(--ink-800);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 140ms ease;
      }
      .onboard-template-chip:hover {
        background: var(--chip-bg);
        border-color: var(--chip-color);
        transform: translateY(-1px);
      }
      .dark .onboard-template-chip {
        background: rgba(255,255,255,0.04);
        border-color: rgba(255,255,255,0.10);
        color: var(--ink-900);
      }
      .dark .onboard-template-chip:hover {
        background: var(--chip-bg);
        border-color: var(--chip-color);
      }
      .onboard-template-icon {
        width: 22px; height: 22px;
        border-radius: 7px;
        background: var(--chip-bg);
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }

      /* ── Chat widget preview ─────────────────────────────── */
      .onboard-hero-preview {
        align-self: stretch;
        display: flex;
        align-items: center;
      }
      .onboard-widget {
        position: relative;
        width: 100%;
        max-width: 360px;
        background: #0B1226;
        color: #fff;
        border-radius: 18px;
        overflow: hidden;
        box-shadow: 0 24px 48px rgba(15,23,42,0.32), 0 8px 18px rgba(15,23,42,0.18);
        border: 1px solid rgba(255,255,255,0.08);
        display: flex;
        flex-direction: column;
        min-height: 340px;
      }

      .onboard-widget-header {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 14px 14px 12px;
        background: rgba(255,255,255,0.02);
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }
      .onboard-widget-avatar {
        width: 32px; height: 32px;
        border-radius: 8px;
        background: linear-gradient(135deg, #1E7CFF, #4FB1FF);
        display: grid; place-items: center;
        color: #fff;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.03em;
        flex-shrink: 0;
      }
      .onboard-widget-meta { flex: 1; min-width: 0; }
      .onboard-widget-name {
        font-size: 13.5px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: #fff;
      }
      .onboard-widget-status {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        color: rgba(255,255,255,0.55);
        margin-top: 2px;
      }
      .onboard-widget-dot {
        width: 6px; height: 6px; border-radius: 50%;
        background: #22C55E;
        box-shadow: 0 0 0 3px rgba(34,197,94,0.18);
      }
      .onboard-widget-close {
        width: 24px; height: 24px;
        border-radius: 6px;
        background: transparent;
        border: none;
        color: rgba(255,255,255,0.4);
        display: grid; place-items: center;
        cursor: default;
      }

      .onboard-widget-body {
        flex: 1;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        overflow: hidden;
      }
      .onboard-bubble-row {
        display: flex;
        animation: onboard-bubble-in 220ms ease-out;
      }
      .onboard-bubble-row.is-user { justify-content: flex-end; }
      .onboard-bubble-row.is-bot  { justify-content: flex-start; }
      .onboard-bubble {
        max-width: 78%;
        padding: 9px 13px;
        border-radius: 14px;
        font-size: 12.5px;
        line-height: 1.5;
      }
      .onboard-bubble.is-bot {
        background: rgba(255,255,255,0.06);
        color: rgba(255,255,255,0.92);
        border-bottom-left-radius: 5px;
      }
      .onboard-bubble.is-user {
        background: linear-gradient(135deg, #1E7CFF, #4F8DFF);
        color: #fff;
        border-bottom-right-radius: 5px;
      }
      .onboard-typing {
        display: inline-flex; gap: 4px;
      }
      .onboard-typing span {
        width: 5px; height: 5px; border-radius: 50%;
        background: rgba(255,255,255,0.55);
        animation: onboard-typing 1.1s infinite ease-in-out;
      }
      .onboard-typing span:nth-child(2) { animation-delay: 0.15s; }
      .onboard-typing span:nth-child(3) { animation-delay: 0.30s; }

      .onboard-widget-composer {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-top: 1px solid rgba(255,255,255,0.06);
      }
      .onboard-widget-input {
        flex: 1;
        padding: 9px 14px;
        border-radius: 999px;
        background: rgba(255,255,255,0.06);
        font-size: 12px;
        color: rgba(255,255,255,0.5);
        border: 1px solid rgba(255,255,255,0.06);
      }
      .onboard-widget-send {
        width: 32px; height: 32px;
        border-radius: 50%;
        border: none;
        background: linear-gradient(135deg, var(--accent), #4F8DFF);
        display: grid; place-items: center;
        cursor: default;
        flex-shrink: 0;
        box-shadow: 0 4px 10px rgba(13,127,255,0.45);
      }
      .onboard-widget-footer {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 0 0 10px;
        font-size: 10.5px;
        color: rgba(255,255,255,0.4);
      }
      .onboard-widget-footer-mark {
        display: inline-grid; place-items: center;
        width: 14px; height: 14px;
        border-radius: 4px;
        background: var(--accent);
        color: #fff;
        font-weight: 800;
        font-size: 9px;
      }

      /* ── Bottom grid: Getting started + Resources ───────── */
      .onboard-grid {
        position: relative;
        display: grid;
        grid-template-columns: 1.5fr 1fr;
        gap: 20px;
        align-items: stretch;
      }
      @media (max-width: 980px) {
        .onboard-grid { grid-template-columns: 1fr; }
      }

      .onboard-card {
        background: var(--surface);
        border: 1px solid var(--hairline);
        border-radius: 14px;
        padding: 22px 22px 18px;
        box-shadow: var(--shadow-sm);
      }
      .onboard-card-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 14px;
      }
      .onboard-card-title {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        color: var(--ink-900);
      }
      .onboard-card-sub {
        margin: 4px 0 0;
        font-size: 12.5px;
        color: var(--ink-500);
      }
      .onboard-progress-meter {
        text-align: right;
        flex-shrink: 0;
      }
      .onboard-progress-num {
        line-height: 1;
        font-weight: 800;
        font-size: 28px;
      }
      .onboard-progress-done {
        background: linear-gradient(120deg, var(--accent), #7C5CFF);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .onboard-progress-slash { color: var(--ink-400); }
      .onboard-progress-label {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.12em;
        color: var(--ink-400);
        margin-top: 4px;
      }
      .onboard-progress-track {
        height: 6px;
        border-radius: 999px;
        background: var(--surface-sunk);
        overflow: hidden;
        margin-bottom: 18px;
      }
      .onboard-progress-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, var(--accent), #7C5CFF);
        transition: width 420ms ease;
      }

      .onboard-steps-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      @media (max-width: 640px) {
        .onboard-steps-grid { grid-template-columns: 1fr; }
      }

      .onboard-step {
        display: flex;
        gap: 12px;
        align-items: flex-start;
        padding: 14px;
        border-radius: 12px;
        border: 1px solid var(--hairline);
        background: var(--surface);
        text-align: left;
        cursor: pointer;
        transition: all 180ms ease;
        width: 100%;
      }
      .onboard-step:hover {
        border-color: var(--hairline-2);
        background: var(--surface-sunk);
        transform: translateY(-1px);
      }
      .onboard-step.is-done {
        border-color: var(--accent-100);
        background: var(--accent-50);
      }
      .dark .onboard-step.is-done {
        background: rgba(13,127,255,0.08);
      }
      .onboard-step-icon {
        width: 30px; height: 30px;
        border-radius: 9px;
        background: var(--surface-sunk);
        display: grid; place-items: center;
        color: var(--ink-600);
        flex-shrink: 0;
      }
      .onboard-step.is-done .onboard-step-icon {
        background: linear-gradient(135deg, var(--accent), #7C5CFF);
        color: #fff;
        box-shadow: 0 4px 10px rgba(13,127,255,0.30);
      }
      .onboard-step-body {
        flex: 1; min-width: 0;
        display: flex; flex-direction: column; gap: 3px;
      }
      .onboard-step-head {
        display: flex; align-items: center; gap: 8px;
        justify-content: space-between;
      }
      .onboard-step-title {
        font-size: 13.5px;
        font-weight: 600;
        color: var(--ink-900);
        line-height: 1.2;
      }
      .onboard-step.is-done .onboard-step-title { color: var(--accent); }
      .onboard-step-time {
        font-size: 10.5px;
        font-weight: 700;
        color: var(--ink-400);
        background: var(--surface-sunk);
        padding: 2px 7px;
        border-radius: 100px;
        flex-shrink: 0;
        white-space: nowrap;
      }
      .onboard-step.is-done .onboard-step-time { display: none; }
      .onboard-step-desc {
        font-size: 12px;
        color: var(--ink-500);
        line-height: 1.4;
      }

      /* ── Resources ───────────────────────────────────────── */
      .onboard-resources-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 12px;
      }
      .onboard-resource-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--surface);
        border: 1px solid var(--hairline);
        text-decoration: none;
        color: inherit;
        cursor: pointer;
        transition: all 160ms ease;
      }
      .onboard-resource-row:hover {
        border-color: var(--accent-200);
        background: var(--surface-sunk);
        transform: translateY(-1px);
      }
      .onboard-resource-icon {
        width: 30px; height: 30px;
        border-radius: 8px;
        background: var(--accent-50);
        color: var(--accent);
        display: grid; place-items: center;
        flex-shrink: 0;
      }
      .onboard-resource-icon--talk {
        background: linear-gradient(135deg, rgba(13,127,255,0.15), rgba(124,92,255,0.15));
        color: var(--accent);
      }
      .onboard-resource-body {
        flex: 1; min-width: 0;
        display: flex; flex-direction: column;
      }
      .onboard-resource-label {
        font-size: 13px;
        font-weight: 600;
        color: var(--ink-900);
        line-height: 1.2;
      }
      .onboard-resource-blurb {
        font-size: 11.5px;
        color: var(--ink-500);
        margin-top: 2px;
      }
      .onboard-resource-arrow {
        color: var(--ink-400);
        flex-shrink: 0;
      }
      .onboard-resource-chat-btn {
        padding: 6px 16px;
        border-radius: 8px;
        background: var(--surface);
        border: 1px solid var(--hairline-2);
        color: var(--ink-800);
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: all 140ms;
      }
      .onboard-resource-chat-btn:hover {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
      }

      /* ── Animations ──────────────────────────────────────── */
      @keyframes onboard-bubble-in {
        from { transform: translateY(6px); opacity: 0; }
        to   { transform: translateY(0);   opacity: 1; }
      }
      @keyframes onboard-typing {
        0%, 60%, 100% { transform: translateY(0); opacity: 0.35; }
        30%           { transform: translateY(-3px); opacity: 1; }
      }
    `}</style>
  );
}
