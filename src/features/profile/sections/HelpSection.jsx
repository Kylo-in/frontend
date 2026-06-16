// src/features/profile/sections/HelpSection.jsx
import React from "react";
import {
  MessageCircle, Mail, BookOpen, Users, ArrowUpRight, ExternalLink,
} from "lucide-react";
import ContentSection from "../components/ContentSection";

const DOCS_URL     = import.meta.env.VITE_DOCS_URL     || "https://docs.kylo.app";
const SUPPORT_MAIL = import.meta.env.VITE_SUPPORT_EMAIL || "support@kylo.in";
const COMMUNITY    = import.meta.env.VITE_COMMUNITY_URL || "https://discord.gg/kylo";
const STATUS_URL   = import.meta.env.VITE_STATUS_URL   || "https://status.kylo.app";

const ACTIONS = [
  { id: "chat",  Icon: MessageCircle, title: "Chat with support", desc: "Fastest way to reach us",       onClick: "chat"    },
  { id: "mail",  Icon: Mail,          title: "Email us",          desc: SUPPORT_MAIL,                    href:  `mailto:${SUPPORT_MAIL}` },
  { id: "docs",  Icon: BookOpen,      title: "Documentation",     desc: "Guides and API reference",      href:  DOCS_URL },
  { id: "comm",  Icon: Users,         title: "Community",         desc: "Ask 5,000+ builders",           href:  COMMUNITY },
];

export default function HelpSection() {
  const openChat = () => {
    // Intercom / Crisp widget hook — falls back to mailto if the widget
    // hasn't been initialised on this page yet.
    if (typeof window !== "undefined" && window.Intercom) { window.Intercom("show"); return; }
    if (typeof window !== "undefined" && window.$crisp)   { window.$crisp.push(["do", "chat:open"]); return; }
    window.location.href = `mailto:${SUPPORT_MAIL}?subject=${encodeURIComponent("Help with Kylo")}`;
  };

  return (
    <>
      <ContentSection
        title="Get help"
        subtitle="We typically reply within a couple of hours, in English or Hindi."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
          {ACTIONS.map((a) => {
            const inner = (
              <>
                <span className="w-10 h-10 rounded-xl bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-600)] shrink-0">
                  <a.Icon className="w-4 h-4" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14px] font-semibold text-[var(--ink-900)]">{a.title}</span>
                  <span className="block text-[12.5px] text-[var(--ink-500)] truncate">{a.desc}</span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-[var(--ink-400)] group-hover:text-[var(--accent)] transition" />
              </>
            );

            const baseClass =
              "group flex items-center gap-3 px-4 py-3.5 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] hover:border-[var(--accent-200)] hover:bg-[var(--surface-sunk)] transition";

            if (a.onClick === "chat") {
              return (
                <button key={a.id} type="button" onClick={openChat} className={`${baseClass} text-left`}>
                  {inner}
                </button>
              );
            }
            return (
              <a
                key={a.id}
                href={a.href}
                target={a.href?.startsWith("mailto:") ? undefined : "_blank"}
                rel="noopener noreferrer"
                className={baseClass}
              >
                {inner}
              </a>
            );
          })}
        </div>
      </ContentSection>

      <ContentSection
        title="System status"
        subtitle="All systems operational."
      >
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2.5">
            <span className="relative inline-flex">
              <span className="w-2 h-2 rounded-full bg-[var(--green)]" />
              <span className="absolute inset-0 w-2 h-2 rounded-full bg-[var(--green)] anim-pulse opacity-60" />
            </span>
            <span className="text-[13.5px] text-[var(--ink-800)] font-medium">
              API, widget and WhatsApp delivery
            </span>
          </div>
          <a
            href={STATUS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent)] hover:underline"
          >
            Status page
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </ContentSection>
    </>
  );
}
