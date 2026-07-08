// src/features/layout/DashboardSidebar.jsx
import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate, useLocation, Link } from "react-router-dom";
import { useNavigationGuard } from "../../context/NavigationGuardContext";
import {
  IconBots,
  IconAnalytics,
  IconInbox,
  IconTeam,
  IconSettings,
  IconChevDown,
  IconCollapseLeft,
  IconChevRight,
} from "../../components/ui/KyloIcons";
import { Layers, Rocket, Zap, UserPlus, Plug, Package, LibraryBig } from "lucide-react";
import logoSmall from "../../assets/kylo-small.png";
import { useSubscription } from "../../context/SubscriptionContext";
import { useAuth } from "../../context/AuthContext";
import {
  fetchConversationCount,
  CONVERSATION_VIEWED_EVENT,
} from "../../services/conversationsService";

// Sidebar badge shows the number of UNREAD conversations
// (latest message newer than the owner's last_viewed_at).
// Refresh on mount, on route change, on window focus, on a 30s interval,
// and immediately when the page emits a `kylo:conversation-viewed` event.
function useConversationCount() {
  const location = useLocation();
  const { subscription } = useSubscription();
  // Conversations is a paid feature — free users pull no conversation data at
  // all (not even the unread count), so the badge simply stays hidden.
  const hasConversations = !!subscription?.features?.conversations;
  const [count, setCount] = useState(null);

  useEffect(() => {
    if (!hasConversations) { setCount(null); return; }
    let cancelled = false;
    const load = () => {
      fetchConversationCount()
        .then((d) => {
          if (!cancelled) setCount(d?.unread ?? 0);
        })
        .catch(() => {
          if (!cancelled) setCount(null);
        });
    };
    load();
    const id = setInterval(load, 30_000);
    const onFocus = () => load();
    const onViewed = () => load();
    window.addEventListener("focus", onFocus);
    window.addEventListener(CONVERSATION_VIEWED_EVENT, onViewed);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(CONVERSATION_VIEWED_EVENT, onViewed);
    };
  }, [location.pathname, hasConversations]);

  return count;
}

function UsageMeter({ collapsed }) {
  const navigate = useNavigate();
  const {
    subscription,
    isTrial,
    isTrialExpired,
    daysLeft,
    planName,
    subLoading,
    usageResetDate,
    creditsLow,
  } = useSubscription();

  const resetLabel = usageResetDate
    ? new Date(usageResetDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : null;

  if (collapsed) return null;

  if (subLoading && !subscription) {
    return (
      <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--surface-sunk)] p-3 mb-1 opacity-50 animate-pulse">
        <div className="h-2.5 bg-[var(--hairline)] rounded mb-2" />
        <div className="h-1.5 bg-[var(--hairline)] rounded" />
      </div>
    );
  }

  if (!subscription) return null;

  const msgsUsed = subscription.usage?.messages_used ?? 0;
  // Backend key was renamed from `max_messages_per_month` →
  // `max_conversations_per_month` in billing migration 0004 (the underlying
  // unit changed from raw messages to whole conversations, ≈6 messages
  // each). Sidebar copy still says "messages" until the per-conversation
  // counter is wired; that's a follow-up.
  const msgsMax = subscription.limits?.max_conversations_per_month ?? null;
  const pct = msgsMax
    ? Math.min(100, Math.round((msgsUsed / msgsMax) * 100))
    : 0;
  const barColor = pct >= 90 ? "var(--red)" : pct >= 70 ? "#f59e0b" : undefined;

  const isExpiredOrHalted =
    isTrialExpired ||
    subscription.status === "cancelled" ||
    subscription.status === "halted";

  const trialDayBg =
    daysLeft <= 2
      ? "bg-red-500/10 text-[var(--red)] border-red-500/20"
      : daysLeft <= 4
        ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
        : "bg-[var(--accent)]/10 text-[var(--accent)] border-[var(--accent)]/15";

  const trialBarColor =
    daysLeft <= 2
      ? "bg-[var(--red)]"
      : daysLeft <= 4
        ? "bg-amber-400"
        : undefined;

  return (
    <div
      className={`rounded-[10px] border p-3 pb-2.5 mb-1 ${
        isExpiredOrHalted
          ? "bg-red-500/[0.07] border-red-500/25"
          : creditsLow
            ? "bg-amber-500/[0.08] border-amber-500/30"
            : "bg-[var(--surface-sunk)] border-[var(--hairline)]"
      }`}
    >
      {creditsLow && !isExpiredOrHalted && (
        <div className="flex items-center gap-1.5 mb-2 text-[11px] font-bold text-amber-600">
          <span aria-hidden>⚠️</span>
          You're almost out of credits!
        </div>
      )}
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-800)]">
          <Rocket size={12} strokeWidth={2.4} />
          <span>{planName || "Free"}</span>
        </div>
        {isTrial && !isTrialExpired && daysLeft !== null && (
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-[5px] border ${trialDayBg}`}
          >
            {daysLeft}d left
          </span>
        )}
        {isTrialExpired && (
          <span className="text-[10px] font-bold bg-red-500/10 text-[var(--red)] px-1.5 py-0.5 rounded-[5px] border border-red-500/20">
            Expired
          </span>
        )}
      </div>

      {isTrial && !isTrialExpired && daysLeft !== null && (
        <>
          <div className="flex justify-between mb-1">
            <span className="text-[11px] text-[var(--ink-500)]">
              Trial progress
            </span>
            <span className="text-[11px] text-[var(--ink-500)]">
              Day {Math.min(7, Math.max(1, 7 - daysLeft + 1))} of 7
            </span>
          </div>
          <div className="h-[5px] bg-[var(--hairline)] rounded overflow-hidden mb-2">
            <div
              className={`h-full rounded transition-[width] duration-400 ${trialBarColor ?? ""}`}
              style={{
                width: `${Math.round((Math.min(7, Math.max(1, 7 - daysLeft + 1)) / 7) * 100)}%`,
                ...(!trialBarColor
                  ? {
                      background:
                        "linear-gradient(90deg, var(--accent), #7C5CFF)",
                    }
                  : {}),
              }}
            />
          </div>
        </>
      )}

      {!isTrial && msgsMax !== null && (
        <>
          <div className="flex justify-between mb-1">
            <span className="text-[11px] text-[var(--ink-500)]">Messages</span>
            <span className="text-[11px] font-medium text-[var(--ink-500)]">
              {msgsUsed.toLocaleString()} / {msgsMax.toLocaleString()}
            </span>
          </div>
          <div className="h-[5px] bg-[var(--hairline)] rounded overflow-hidden mb-2">
            <div
              className="h-full rounded transition-[width] duration-400"
              style={{
                width: `${pct}%`,
                background:
                  barColor ?? "linear-gradient(90deg, var(--accent), #7C5CFF)",
              }}
            />
          </div>
        </>
      )}

      {!isTrial && resetLabel && (
        <div className="text-[10.5px] text-[var(--ink-400)] mb-2">
          Resets on {resetLabel}
        </div>
      )}

      <button
        onClick={() => navigate("/profile?tab=subscription&view=plans")}
        className="w-full py-[7px] rounded-[7px] text-white text-[12px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-[opacity,transform] duration-150 hover:opacity-90 hover:-translate-y-px active:translate-y-0"
        style={{
          background: isExpiredOrHalted
            ? "linear-gradient(135deg, #dc2626, #b91c1c)"
            : "linear-gradient(135deg, var(--accent), #7C5CFF)",
          boxShadow: "0 2px 8px rgba(99,102,241,0.25)",
        }}
      >
        <Zap size={13} strokeWidth={2.4} />
        {isExpiredOrHalted ? "Reactivate" : "Upgrade Plan"}
      </button>
    </div>
  );
}

const PRIMARY_NAV = [
  {
    id: "chatbots",
    label: "Agents",
    path: "/chatbots",
    icon: IconBots,
    dot: true,
  },
  {
    id: "analytics",
    label: "Analytics",
    path: "/analytics",
    icon: IconAnalytics,
  },
  {
    id: "conversations",
    label: "Conversations",
    path: "/conversations",
    icon: IconInbox,
  },
  {
    id: "leads",
    label: "Leads",
    path: "/leads",
    icon: UserPlus,
  },
  // Cross-bot Sources entry retired — knowledge is bot-scoped now and lives
  // under /chatbots/:id/sources inside each bot's edit view.
  // Integrations removed — nothing wired there yet.
];

const SECONDARY_NAV = [
  { id: "team", label: "Team", path: "/team", icon: IconTeam },
  { id: "library", label: "Library", path: "/library", icon: LibraryBig },
  { id: "catalog", label: "Catalog", path: "/catalog", icon: Package },
  { id: "integrations", label: "Integrations", path: "/integrations", icon: Plug },
  {
    id: "settings",
    label: "Settings",
    path: "/profile",
    icon: IconSettings,
  },
];

function NavItem({ item, collapsed }) {
  const ItemIcon = item.icon;
  const navigate = useNavigate();
  const location = useLocation();
  const guard = useNavigationGuard();
  const isActive =
    location.pathname === item.path ||
    location.pathname.startsWith(item.path + "/");

  const handleClick = (e) => {
    e.preventDefault();
    if (guard?.dirty) {
      guard.setBlockedPath(item.path);
    } else {
      navigate(item.path);
    }
  };

  return (
    <a
      href={item.path}
      title={collapsed ? item.label : undefined}
      onClick={handleClick}
      className={`w-full flex items-center py-[9px] rounded-[9px] text-[14px] font-medium select-none transition-colors duration-[120ms] cursor-pointer ${
        isActive
          ? "bg-[var(--accent-50)] text-[var(--accent)]"
          : "text-[var(--ink-700)] hover:bg-[var(--surface-sunk)] hover:text-[var(--ink-900)]"
      }`}
    >
      <span className="w-[44px] flex items-center justify-center shrink-0">
        <ItemIcon size={18} />
      </span>

      <span
        className={`flex items-center gap-2.5 flex-1 overflow-hidden transition-[opacity,max-width] duration-[200ms] ${
          collapsed ? "opacity-0 max-w-0" : "opacity-100 max-w-[200px]"
        }`}
      >
        <span className="whitespace-nowrap">{item.label}</span>
        {item.count != null && item.count > 0 && (
          <span
            className={`ml-auto text-[11px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap ${
              isActive
                ? "bg-[var(--accent-100)] text-[var(--accent)]"
                : "bg-[var(--surface-sunk)] text-[var(--ink-600)]"
            }`}
          >
            {item.count}
          </span>
        )}
        {item.dot && !isActive && (
          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
        )}
      </span>
    </a>
  );
}

export default function DashboardSidebar({ collapsed, setCollapsed }) {
  const conversationCount = useConversationCount();
  const { user } = useAuth();
  // Team management is owner-only — hide the nav item for members.
  const isMember = user?.team?.role === "member";
  const secondaryNav = isMember
    ? SECONDARY_NAV.filter((i) => i.id !== "team")
    : SECONDARY_NAV;
  const primaryNav = useMemo(
    () =>
      PRIMARY_NAV.map((item) =>
        item.id === "conversations" && conversationCount != null
          ? { ...item, count: conversationCount }
          : item,
      ),
    [conversationCount],
  );

  return (
    <aside
      className={`flex flex-col bg-[var(--surface)] border-r border-[var(--hairline)] shrink-0 z-10 overflow-hidden transition-[width] duration-[240ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
        collapsed ? "w-[68px]" : "w-[244px]"
      }`}
    >
      {/* Brand mark — 60px header row.
          Mark stays pinned at the same x-position as the nav icons below
          (44px fixed column + px-3 sidebar padding). Only the "Kylo"
          wordmark fades / collapses, matching the nav-item collapse
          behaviour — so the icon never shifts horizontally. */}
      <Link
        to="/chatbots"
        title="Kylo"
        className="flex items-center h-[60px] border-b border-[var(--hairline)] hover:opacity-90 transition-opacity px-3"
      >
        <span className="w-[44px] flex items-center justify-center shrink-0">
          <img
            src={logoSmall}
            alt="Kylo"
            className="h-[40px] w-[40px] object-contain"
          />
        </span>
        <span
          className={`overflow-hidden transition-[opacity,max-width] duration-[200ms] ${
            collapsed ? "opacity-0 max-w-0" : "opacity-100 max-w-[180px]"
          }`}
        >
          <span className="block text-[30px] font-extrabold tracking-tight leading-none text-[var(--ink-900)] whitespace-nowrap">
            Kylo
          </span>
        </span>
      </Link>

      {/* Content area — pads everything below the logo header */}
      <div className="flex flex-col flex-1 min-h-0 gap-1.5 px-3 pt-3 pb-[14px] overflow-hidden">
        {/* Primary nav */}
        {primaryNav.map((item) => (
          <NavItem key={item.id} item={item} collapsed={collapsed} />
        ))}

        {/* Section divider */}
        <div
          className={`overflow-hidden transition-[opacity,max-height] duration-[200ms] ${
            collapsed ? "opacity-0 max-h-0" : "opacity-100 max-h-[40px]"
          }`}
        >
          <div className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[var(--ink-400)] px-2.5 pt-3 pb-1.5 whitespace-nowrap">
            Workspace
          </div>
        </div>
        {collapsed && (
          <div className="h-px bg-[var(--hairline)] mx-1 my-1 shrink-0" />
        )}

        {/* Secondary nav — Team is owner-only (hidden for members) */}
        {secondaryNav.map((item) => (
          <NavItem key={item.id} item={item} collapsed={collapsed} />
        ))}

        {/* Footer */}
        <div className="mt-auto flex flex-col gap-1.5 pt-3 border-t border-[var(--hairline)]">
          <UsageMeter collapsed={collapsed} />
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="w-full flex items-center py-2 rounded-[8px] text-[13px] text-[var(--ink-500)] hover:bg-[var(--surface-sunk)] hover:text-[var(--ink-800)] transition-colors duration-[120ms]"
          >
            <span className="w-[40px] flex items-center justify-center shrink-0">
              {collapsed ? (
                <IconChevRight size={16} />
              ) : (
                <IconCollapseLeft size={16} />
              )}
            </span>
            <span
              className={`whitespace-nowrap transition-[opacity,max-width] duration-[200ms] ${
                collapsed ? "opacity-0 max-w-0" : "opacity-100 max-w-[200px]"
              }`}
            >
              Collapse
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
