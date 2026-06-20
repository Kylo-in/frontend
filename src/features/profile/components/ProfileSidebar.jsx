// src/features/profile/components/ProfileSidebar.jsx
import React from "react";
import {
  LogOut, User, Lock, Bell, CreditCard, HelpCircle, Camera, Rocket,
} from "lucide-react";
import NavItem from "./NavItem";
import { useSubscription } from "@/context/SubscriptionContext";

export const SECTIONS = [
  { id: "profile",       label: "Profile",         icon: User },
  { id: "security",      label: "Security",        icon: Lock },
  { id: "notifications", label: "Notifications",   icon: Bell },
  { id: "subscription",  label: "Subscription",    icon: CreditCard },
  { id: "help",          label: "Help & support",  icon: HelpCircle },
];

export default function ProfileSidebar({ user, activeSection, onSectionChange, onLogout }) {
  const userName  = user?.full_name || user?.name || "User";
  const userEmail = user?.email || "";

  // Plan pill — read from SubscriptionContext so it updates immediately after
  // checkout (the context refreshes on tab focus + post-payment poll). Falls
  // back to "Free Plan" only when context hasn't hydrated yet.
  const { planName, hasPaidAccess, isTrial, isTrialExpired, subscription } = useSubscription();
  // Free is an active (non-paid) plan — active/paused both read as "Active".
  const isActiveLike = subscription?.status === "active" || subscription?.status === "paused";
  let planLabel = planName || "Free plan";
  if (isTrial && !hasPaidAccess) planLabel = "Free trial";
  if (isTrialExpired)            planLabel = "Trial expired";

  const statusLabel = isTrialExpired
    ? "Expired"
    : isActiveLike
      ? "Active"
      : isTrial
        ? "Trial"
        : "Inactive";

  const statusDot = isTrialExpired
    ? "bg-[var(--red)]"
    : isActiveLike
      ? "bg-[var(--green)]"
      : "bg-[var(--accent)]";

  const getInitials = () => {
    if (user?.full_name) {
      return user.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  return (
    <aside className="w-[280px] flex-shrink-0">
      <div
        className="bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl overflow-hidden"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        {/* ── Identity block ── */}
        <div className="px-6 pt-7 pb-5 text-center">
          <div className="inline-block relative mb-3">
            {user?.profile_picture_url ? (
              <img
                src={user.profile_picture_url}
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover select-none"
                style={{ boxShadow: "0 6px 16px rgba(13,127,255,0.18)" }}
              />
            ) : (
              <div
                className="w-16 h-16 rounded-2xl bg-linear-to-br from-[var(--accent)] to-[#7C5CFF] text-white flex items-center justify-center text-xl font-bold uppercase select-none"
                style={{ boxShadow: "0 6px 16px rgba(13,127,255,0.22)" }}
              >
                {getInitials()}
              </div>
            )}
            <span
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[var(--surface)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-600)]"
              aria-hidden
            >
              <Camera className="w-3 h-3" />
            </span>
          </div>
          <p className="text-[14px] font-semibold text-[var(--ink-900)] truncate">{userName}</p>
          <p className="text-[12px] text-[var(--ink-500)] truncate mt-0.5">{userEmail}</p>

          <div className="flex items-center justify-center gap-2 mt-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--accent-50)] text-[var(--accent)] border border-[var(--accent-100)]">
              <Rocket className="w-3 h-3" />
              {planLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--green-50)] text-[var(--green)] border border-[var(--green)]/20">
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
              {statusLabel}
            </span>
          </div>
        </div>

        {/* ── Nav list ── */}
        <div className="px-3 pt-1 pb-3 border-t border-[var(--hairline)]">
          <div className="space-y-0.5 mt-2">
            {SECTIONS.map(({ id, label, icon }) => (
              <NavItem
                key={id}
                icon={icon}
                label={label}
                active={activeSection === id}
                onClick={() => onSectionChange(id)}
              />
            ))}
          </div>

          <div className="border-t border-[var(--hairline)] mt-2 pt-2">
            <NavItem
              icon={LogOut}
              label="Log out"
              danger
              onClick={onLogout}
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
