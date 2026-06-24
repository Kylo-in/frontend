// src/features/profile/sections/SubscriptionSection.jsx
//
// Compact summary card → opens full Plans & billing view inline.
// All checkout / upgrade / cancel / invoice logic preserved.
//
import React, { useEffect, useState, useCallback } from "react";
import {
  Check, AlertCircle, Loader2, X, ArrowUpRight, Download, FileText,
  ChevronRight, Rocket, TrendingUp, Sparkles, Building2, CreditCard,
  Pencil, MessageSquare, Gift, Info,
} from "lucide-react";
import {
  fetchPlans, fetchSubscription, createSubscription, verifyPayment,
  cancelSubscription, openRazorpayCheckout, fetchUpgradeQuote, createUpgrade,
  verifyUpgrade, openRazorpayUpgradeCheckout, fetchInvoices, downloadInvoicePdf,
  scheduleDowngrade, reactivateSubscription, uncancelSubscription,
} from "@/services/billingService";
import { toast } from "@/lib/toast";
import ErrorMessage from "@/components/common/ErrorMessage";
import { useSubscription, daysUntil } from "@/context/SubscriptionContext";
import ContentSection from "../components/ContentSection";

// ─── Helpers ───────────────────────────────────────────────────────────────
const TIER_ORDER = ["Free", "Launch", "Growth", "Scale", "Enterprise"];

// Always-free tier shown at the head of the upgrade grid. It's synthetic —
// not a purchasable Plan row in billing — so its CTA is informational only
// (no Razorpay checkout). Limits sit just below the Launch plan.
// Free gets the `nano` quality tier only (architecture doc §3); paid plans
// pull their tiers from the API (PlansListView) so they stay in sync.
// KB cap is the character-based one — the page/document caps are legacy
// (still in the payload, but the UI shows characters as the headline).
const FREE_PLAN = {
  id: "free",
  display_name: "Free",
  price_inr: 0,
  billing_period: "monthly",
  requires_sales_call: false,
  is_trial: false,
  max_chatbots: 1,
  max_conversations_per_month: 50,
  max_kb_characters: 50_000,
  // Character-governed (matches backend): -1 = no separate page cap, the
  // 50K-character limit (~25 pages) is the real bound. This is only a
  // pre-API fallback; live values come from PlansListView / subscription API.
  max_pages_scraped: -1,
  max_documents: 1,
  quality_tiers: ["nano"],
  quality_tier_labels: ["Nano AI"],
};

function formatLimit(val, suffix = "") {
  if (val === -1) return "Unlimited";
  return `${val.toLocaleString()}${suffix}`;
}

// Knowledge-base size — the new headline cap unit. Characters of ingested
// content, displayed in a friendly form ("2M characters") with a parenthetical
// page-count hint so non-technical customers can ground the number. ~2,000
// characters ≈ one page of text is the rough mental model from the launch
// pricing conversation.
function formatKbSize(chars) {
  if (chars == null) return null;
  if (chars === -1) return { headline: "Unlimited knowledge base", hint: null };
  if (chars >= 1_000_000) {
    return {
      headline: `${(chars / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 1 })}M characters`,
      hint: `~${Math.round(chars / 2000).toLocaleString()} pages`,
    };
  }
  if (chars >= 1_000) {
    return {
      headline: `${(chars / 1_000).toLocaleString(undefined, { maximumFractionDigits: 0 })}K characters`,
      hint: `~${Math.round(chars / 2000).toLocaleString()} pages`,
    };
  }
  return { headline: `${chars.toLocaleString()} characters`, hint: null };
}

function fmtINR(n) {
  if (n == null) return "—";
  const num = typeof n === "string" ? Number(n) : n;
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtINRWhole(n) {
  if (n == null) return "—";
  const num = typeof n === "string" ? Number(n) : n;
  return `₹${num.toLocaleString("en-IN")}`;
}

function fmtDateLong(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
  });
}

function fmtDateShort(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

// ─── Upgrade confirm dialog (preserved logic, restyled to tokens) ─────────
function UpgradeConfirmDialog({ targetPlan, currentPlanName, quote, onConfirm, onClose, loading }) {
  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center p-4">
      <div className="bg-[var(--surface)] rounded-2xl shadow-xl max-w-md w-full p-6 border border-[var(--hairline)]">
        <div className="flex items-start justify-between mb-5">
          <div className="w-10 h-10 rounded-full bg-[var(--accent-50)] flex items-center justify-center">
            <ArrowUpRight className="w-5 h-5 text-[var(--accent)]" />
          </div>
          <button onClick={onClose} className="text-[var(--ink-400)] hover:text-[var(--ink-700)]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <h3 className="text-base font-semibold text-[var(--ink-900)] mb-1">
          Upgrade to {targetPlan.display_name}
        </h3>
        <p className="text-sm text-[var(--ink-500)] mb-5 leading-relaxed">
          You'll get {targetPlan.display_name} features immediately. The charge
          below covers the remaining {quote?.days_left || 0} day
          {quote?.days_left === 1 ? "" : "s"} of your current cycle; the full{" "}
          {fmtINR(targetPlan.price_inr)}/mo starts on your next renewal.
        </p>

        <div className="border border-[var(--hairline)] rounded-xl p-4 mb-5 space-y-2 bg-[var(--surface-sunk)]">
          <div className="flex justify-between text-xs text-[var(--ink-500)]">
            <span>{targetPlan.display_name} pro-rated ({quote?.days_left}d)</span>
            <span className="font-medium text-[var(--ink-700)]">{fmtINR(quote?.new_charge_inr)}</span>
          </div>
          <div className="flex justify-between text-xs text-[var(--ink-500)]">
            <span>Less unused {currentPlanName} credit</span>
            <span className="font-medium text-[var(--ink-700)]">− {fmtINR(quote?.old_credit_inr)}</span>
          </div>
          <div className="border-t border-[var(--hairline)] my-1.5" />
          <div className="flex justify-between text-xs text-[var(--ink-500)]">
            <span>Subtotal (ex-GST)</span>
            <span className="font-medium text-[var(--ink-700)]">{fmtINR(quote?.subtotal_inr)}</span>
          </div>
          {Number(quote?.igst_inr) > 0 ? (
            <div className="flex justify-between text-xs text-[var(--ink-500)]">
              <span>IGST (18%)</span>
              <span className="font-medium text-[var(--ink-700)]">{fmtINR(quote?.igst_inr)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between text-xs text-[var(--ink-500)]">
                <span>CGST (9%)</span>
                <span className="font-medium text-[var(--ink-700)]">{fmtINR(quote?.cgst_inr)}</span>
              </div>
              <div className="flex justify-between text-xs text-[var(--ink-500)]">
                <span>SGST (9%)</span>
                <span className="font-medium text-[var(--ink-700)]">{fmtINR(quote?.sgst_inr)}</span>
              </div>
            </>
          )}
          <div className="border-t border-[var(--hairline)] my-1.5" />
          <div className="flex justify-between text-sm font-semibold text-[var(--ink-900)]">
            <span>Due today</span>
            <span>{fmtINR(quote?.total_inr)}</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            disabled={loading || !quote}
            className="flex-1 flex items-center justify-center gap-2 bg-[var(--accent)] hover:opacity-90 text-white text-sm font-semibold py-2.5 rounded-xl transition disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Opening checkout…" : `Pay ${fmtINR(quote?.total_inr)}`}
          </button>
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 bg-[var(--surface)] border border-[var(--hairline-2)] text-[var(--ink-700)] hover:bg-[var(--surface-sunk)] text-sm font-semibold py-2.5 rounded-xl transition disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Cancel confirm dialog ─────────────────────────────────────────────────
function CancelConfirmDialog({ plan, periodEnd, onConfirm, onClose, loading }) {
  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center p-4">
      <div className="bg-[var(--surface)] rounded-2xl shadow-xl max-w-sm w-full p-6 border border-[var(--hairline)]">
        <div className="flex items-start justify-between mb-4">
          <div className="w-10 h-10 rounded-full bg-[var(--red-50)] flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-[var(--red)]" />
          </div>
          <button onClick={onClose} className="text-[var(--ink-400)] hover:text-[var(--ink-700)]">
            <X className="w-5 h-5" />
          </button>
        </div>
        <h3 className="text-base font-semibold text-[var(--ink-900)] mb-2">Cancel {plan}?</h3>
        <p className="text-sm text-[var(--ink-500)] mb-6 leading-relaxed">
          You'll keep full access until{" "}
          <span className="font-medium text-[var(--ink-800)]">{fmtDateLong(periodEnd) || "the end of your billing period"}</span>.
          After that, chatbot creation and editing will be paused.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 bg-[var(--red)] hover:opacity-90 text-white text-sm font-semibold py-2.5 rounded-xl transition disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Yes, cancel
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-[var(--surface)] border border-[var(--hairline-2)] text-[var(--ink-700)] hover:bg-[var(--surface-sunk)] text-sm font-semibold py-2.5 rounded-xl transition"
          >
            Keep plan
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Quality-tier access list ───────────────────────────────────────────────
// One feature row per included tier (e.g. "Standard AI", "Advanced AI"). The
// tier names are the customer-visible vocabulary defined in the architecture
// doc §2 — names come from `quality_tier_labels` on the plan payload, derived
// from AIModel.QUALITY_TIER_CHOICES server-side.
function QualityTierBullets({ labels }) {
  if (!Array.isArray(labels) || labels.length === 0) return null;
  return labels.map((label) => (
    <li
      key={label}
      className="flex items-center gap-1.5 text-[13px] text-[var(--ink-700)]"
    >
      <Check className="w-3.5 h-3.5 text-[var(--green)] shrink-0" />
      <span>{label}</span>
    </li>
  ));
}

// ─── Plan card (used inside the Plans grid) ────────────────────────────────
function PlanCard({
  plan, isCurrentPlan, isCancelScheduled, hasPaidAccess, currentPrice,
  onSelect, onUpgrade, onDowngrade, loading,
}) {
  const isMostPopular = plan.display_name === "Growth";
  const isYearly      = plan.billing_period === "yearly";
  const isEnterprise  = plan.requires_sales_call;

  const planPrice = Number(plan.price_inr);
  const isFree    = !isEnterprise && planPrice === 0;
  const curPrice  = Number(currentPrice || 0);
  const isUpgrade   = hasPaidAccess && !isCurrentPlan && planPrice >  curPrice;
  const isDowngrade = hasPaidAccess && !isCurrentPlan && planPrice <  curPrice && planPrice > 0;

  // AI-tier access — the headline tier differentiator. The plan payload
  // carries the customer-visible tier labels directly (architecture doc §3);
  // one bullet per tier instead of the old "N AI models" headline.
  const qualityTierLabels = Array.isArray(plan.quality_tier_labels)
    ? plan.quality_tier_labels
    : [];

  // KB size — the new headline cap. Page/document numbers in the payload are
  // legacy (kept for backward-compat) but no longer surfaced in the UI.
  const kbSize = formatKbSize(plan.max_kb_characters);

  const features = [
    { label: `${formatLimit(plan.max_chatbots)} chatbot${plan.max_chatbots === 1 ? "" : "s"}` },
    { label: `${formatLimit(plan.max_conversations_per_month)} conversations / month` },
    ...(kbSize
      ? [{ label: kbSize.headline + (kbSize.hint ? ` (${kbSize.hint})` : "") }]
      : []),
    // Non-limit capability entitlements (server-gated via require_feature).
    ...(plan.white_label      ? [{ label: "White-label widget" }] : []),
    ...(plan.team_management  ? [{ label: "Team management" }]    : []),
    ...(plan.api_access       ? [{ label: "API access" }]         : []),
    ...(plan.priority_support ? [{ label: "Priority support" }]   : []),
  ];

  const idx = TIER_ORDER.indexOf(plan.display_name);
  const prevTier = idx > 0 ? TIER_ORDER[idx - 1] : null;

  let cta;
  if (isCurrentPlan) {
    cta = (
      <button disabled className="w-full text-sm font-semibold py-2.5 rounded-lg bg-[var(--surface-sunk)] text-[var(--ink-400)] border border-[var(--hairline)] cursor-not-allowed">
        {isCancelScheduled ? "Active until period ends" : "Current plan"}
      </button>
    );
  } else if (isEnterprise) {
    cta = (
      <a href="mailto:sales@kylo.in" className="w-full block text-center text-sm font-semibold py-2.5 rounded-lg bg-[var(--ink-900)] text-white hover:opacity-90 transition">
        Talk to sales
      </a>
    );
  } else if (isFree) {
    // The free tier isn't purchased — it's the baseline every account falls
    // back to. Informational CTA only (never opens checkout).
    cta = (
      <button disabled className="w-full text-sm font-semibold py-2.5 rounded-lg bg-[var(--surface-sunk)] text-[var(--ink-500)] border border-[var(--hairline)] cursor-default">
        Free forever
      </button>
    );
  } else if (isDowngrade) {
    cta = (
      <button
        onClick={() => onDowngrade(plan)}
        disabled={loading}
        title="Switches at the end of your current billing period."
        className="w-full flex items-center justify-center gap-2 text-sm font-semibold py-2.5 rounded-lg bg-[var(--surface)] text-[var(--ink-900)] border border-[var(--hairline-2)] hover:border-[var(--ink-900)] transition disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Downgrade at renewal"}
      </button>
    );
  } else {
    const handler = isUpgrade ? onUpgrade : onSelect;
    const primary = isMostPopular;
    const btnClass = primary
      ? "bg-[var(--accent)] text-white hover:opacity-90"
      : "bg-[var(--surface)] text-[var(--ink-900)] border border-[var(--hairline-2)] hover:border-[var(--ink-900)]";
    cta = (
      <button
        onClick={() => handler(plan)}
        disabled={loading}
        className={`w-full flex items-center justify-center gap-2 text-sm font-semibold py-2.5 rounded-lg transition disabled:opacity-60 ${btnClass}`}
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : `Choose ${plan.display_name}`}
      </button>
    );
  }

  return (
    <div
      className={`relative bg-[var(--surface)] border rounded-xl p-5 flex flex-col transition
        ${isMostPopular && !isCurrentPlan ? "border-[var(--accent)] shadow-[0_0_0_1px_var(--accent)]" : "border-[var(--hairline)]"}
        ${isCurrentPlan ? "ring-2 ring-[var(--accent)]/30" : ""}`}
    >
      {isMostPopular && !isCurrentPlan && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[var(--accent)] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
          Most popular
        </span>
      )}

      <div className="flex items-center gap-2 mb-3">
        <span className="w-8 h-8 rounded-lg bg-[var(--accent-50)] text-[var(--accent)] flex items-center justify-center">
          {plan.display_name === "Free"   && <Gift className="w-4 h-4" />}
          {plan.display_name === "Launch" && <Rocket className="w-4 h-4" />}
          {plan.display_name === "Growth" && <TrendingUp className="w-4 h-4" />}
          {plan.display_name === "Scale"  && <Sparkles className="w-4 h-4" />}
          {isEnterprise                   && <Building2 className="w-4 h-4" />}
        </span>
        <span className="text-[15px] font-semibold text-[var(--ink-900)]">{plan.display_name}</span>
      </div>

      <p className="text-[12px] text-[var(--ink-500)] mb-4">
        {plan.display_name === "Free"   && "For trying Kylo out — no card needed"}
        {plan.display_name === "Launch" && "For getting your first bot live"}
        {plan.display_name === "Growth" && "For growing customer volume"}
        {plan.display_name === "Scale"  && "For high-traffic businesses"}
        {isEnterprise                   && "For custom scale and compliance"}
      </p>

      <div className="mb-5 min-h-[58px]">
        {isEnterprise ? (
          <div className="flex items-baseline gap-1">
            <span className="text-[26px] font-bold text-[var(--ink-900)]">Custom</span>
          </div>
        ) : isFree ? (
          <>
            <div className="flex items-baseline gap-1">
              <span className="text-[26px] font-bold text-[var(--ink-900)]">₹0</span>
              <span className="text-sm text-[var(--ink-500)]">/mo</span>
            </div>
            <p className="text-xs text-[var(--ink-500)] mt-1">
              Free forever<br />no credit card
            </p>
          </>
        ) : isYearly ? (
          <>
            <div className="flex items-baseline gap-1">
              <span className="text-[26px] font-bold text-[var(--ink-900)]">
                ₹{Math.round(planPrice / 12).toLocaleString("en-IN")}
              </span>
              <span className="text-sm text-[var(--ink-500)]">/mo</span>
            </div>
            <p className="text-xs text-[var(--ink-500)] mt-1">
              billed annually<br />+ 18% GST
            </p>
          </>
        ) : (
          <>
            <div className="flex items-baseline gap-1">
              <span className="text-[26px] font-bold text-[var(--ink-900)]">
                ₹{planPrice.toLocaleString("en-IN")}
              </span>
              <span className="text-sm text-[var(--ink-500)]">/mo</span>
            </div>
            <p className="text-xs text-[var(--ink-500)] mt-1">
              billed monthly<br />+ 18% GST
            </p>
          </>
        )}
      </div>

      <div className="mb-4">{cta}</div>

      <ul className="space-y-2.5 flex-1">
        {prevTier && (
          <li className="flex items-start gap-2 text-[12.5px] text-[var(--ink-500)]">
            <span className="text-[var(--accent)] mt-0.5">+</span>
            <span>Everything in <span className="font-medium text-[var(--ink-700)]">{prevTier}</span></span>
          </li>
        )}
        {isEnterprise ? (
          <>
            <li className="flex items-start gap-2 text-[12.5px] text-[var(--ink-700)]"><Check className="w-3.5 h-3.5 mt-0.5 text-[var(--green)]" />Unlimited everything</li>
            <li className="flex items-start gap-2 text-[12.5px] text-[var(--ink-700)]"><Check className="w-3.5 h-3.5 mt-0.5 text-[var(--green)]" />Custom SLA + dedicated support</li>
            <li className="flex items-start gap-2 text-[12.5px] text-[var(--ink-700)]"><Check className="w-3.5 h-3.5 mt-0.5 text-[var(--green)]" />On-prem / VPC deployment</li>
            <li className="flex items-start gap-2 text-[12.5px] text-[var(--ink-700)]"><Check className="w-3.5 h-3.5 mt-0.5 text-[var(--green)]" />Volume pricing</li>
          </>
        ) : (
          <>
            {/* AI tier list first — the headline value prop. */}
            <QualityTierBullets labels={qualityTierLabels} />
            {features.map((f) => (
              <li key={f.label} className="flex items-start gap-2 text-[12.5px] text-[var(--ink-700)]">
                <Check className="w-3.5 h-3.5 mt-0.5 text-[var(--green)] shrink-0" />
                {f.label}
              </li>
            ))}
          </>
        )}
      </ul>
    </div>
  );
}

// ─── Billing history (table; also opened from the compact "billing history" row) ─
function BillingHistoryTable({ invoices, busyId, onDownload }) {
  if (invoices.length === 0) {
    return (
      <p className="text-[13px] text-[var(--ink-500)] py-6 text-center">
        No invoices yet. Tax invoices will appear here after your first paid renewal.
      </p>
    );
  }
  return (
    <div className="overflow-hidden border border-[var(--hairline)] rounded-xl">
      <table className="w-full text-sm">
        <thead className="bg-[var(--surface-sunk)] text-[10px] uppercase tracking-wider text-[var(--ink-500)]">
          <tr>
            <th className="text-left  px-4 py-2.5 font-semibold">Invoice</th>
            <th className="text-left  px-4 py-2.5 font-semibold">Date</th>
            <th className="text-left  px-4 py-2.5 font-semibold">Plan</th>
            <th className="text-right px-4 py-2.5 font-semibold">Amount</th>
            <th className="text-left  px-4 py-2.5 font-semibold">Status</th>
            <th className="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id} className="border-t border-[var(--hairline)] hover:bg-[var(--surface-sunk)]/50">
              <td className="px-4 py-3 text-[var(--ink-700)] font-mono text-xs">{inv.invoice_number}</td>
              <td className="px-4 py-3 text-[var(--ink-600)]">{fmtDateShort(inv.issued_at)}</td>
              <td className="px-4 py-3 text-[var(--ink-600)]">{inv.plan_name}</td>
              <td className="px-4 py-3 text-right text-[var(--ink-900)] font-medium">{fmtINR(inv.total_inr)}</td>
              <td className="px-4 py-3">
                <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                  inv.status === "paid"
                    ? "bg-[var(--green-50)] text-[var(--green)] border border-[var(--green)]/20"
                    : inv.status === "refunded"
                      ? "bg-[var(--amber-50)] text-amber-600 border border-amber-500/20"
                      : "bg-[var(--surface-sunk)] text-[var(--ink-500)] border border-[var(--hairline)]"
                }`}>
                  <span className={`w-1 h-1 rounded-full ${inv.status === "paid" ? "bg-[var(--green)]" : inv.status === "refunded" ? "bg-amber-500" : "bg-[var(--ink-400)]"}`} />
                  {inv.status}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <button
                  onClick={() => onDownload(inv)}
                  disabled={busyId === inv.id}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:opacity-80 font-medium disabled:opacity-50"
                >
                  {busyId === inv.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  PDF
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Compact summary view ──────────────────────────────────────────────────
function CompactSummary({
  sub, currentPlan, currentPlanName, usageUsed, usageMax, usagePct,
  hasPaidAccess, isTrial, daysLeft, onExpand, onCancel, onResume,
}) {
  // Cap the conversation bar at the plan limit; active-bots bar is fixed
  // because the "limit" is the plan's max_chatbots.
  const botsUsed = sub?.usage?.chatbots_used ?? sub?.usage?.active_chatbots ?? sub?.active_bots ?? 0;
  const botsMax  = currentPlan?.max_chatbots ?? 0;
  const botsPct  = botsMax > 0 ? Math.min(100, Math.round((botsUsed / botsMax) * 100)) : 0;

  const isPaid    = hasPaidAccess;
  // Free is an active (non-paid) plan — treat active/paused as "Active" for the
  // status badge so Free never reads "Trial".
  const isActiveLike = sub?.status === "active" || sub?.status === "paused";
  const renewLabel = sub?.current_period_end
    ? `renews ${fmtDateShort(sub.current_period_end)}`
    : isTrial
      ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} of trial left`
      : "";

  return (
    <>
      {/* Current plan card */}
      <ContentSection title={null}>
        <div className="flex items-center gap-4 py-4 flex-wrap">
          <span className="w-11 h-11 rounded-xl bg-[var(--accent-50)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <Rocket className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[16px] font-bold text-[var(--ink-900)]">
                {currentPlanName || (isTrial ? "Free trial" : "No plan")}
              </span>
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                isActiveLike && !sub?.cancel_at_period_end
                  ? "bg-[var(--green-50)] text-[var(--green)] border-[var(--green)]/20"
                  : sub?.cancel_at_period_end
                    ? "bg-[var(--amber-50)] text-amber-600 border-amber-500/20"
                    : sub?.is_trial_expired
                      ? "bg-[var(--red-50)] text-[var(--red)] border-[var(--red)]/20"
                      : "bg-[var(--accent-50)] text-[var(--accent)] border-[var(--accent-100)]"
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  isActiveLike && !sub?.cancel_at_period_end
                    ? "bg-[var(--green)]"
                    : sub?.cancel_at_period_end
                      ? "bg-amber-500"
                      : sub?.is_trial_expired
                        ? "bg-[var(--red)]"
                        : "bg-[var(--accent)]"
                }`} />
                {isActiveLike
                  ? (sub?.cancel_at_period_end ? "Cancelling" : "Active")
                  : sub?.is_trial_expired
                    ? "Expired"
                    : "Trial"}
              </span>
            </div>
            <p className="text-[12.5px] text-[var(--ink-500)] mt-1">
              {currentPlan && !isTrial && (
                <>
                  {fmtINRWhole(currentPlan.price_inr)}/{currentPlan.billing_period === "yearly" ? "year" : "month"}
                  {renewLabel && <span> · {renewLabel}</span>}
                </>
              )}
              {isTrial && renewLabel}
            </p>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={onExpand}
              className="px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--hairline-2)] text-[var(--ink-800)] text-[13px] font-semibold hover:bg-[var(--surface-sunk)] transition"
            >
              Manage plan
            </button>
            <button
              onClick={onExpand}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-white text-[13px] font-semibold hover:opacity-90 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Upgrade
            </button>
          </div>
        </div>
      </ContentSection>

      {/* Usage this month */}
      <ContentSection
        title="Usage this month"
        subtitle={sub?.current_period_end ? `Resets on ${fmtDateShort(sub.current_period_end)}.` : "Resets at end of your billing cycle."}
      >
        <div className="py-1 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4">
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-[12.5px] font-medium text-[var(--ink-700)]">Conversations</span>
              <span className="text-[12.5px] text-[var(--ink-500)]">
                <span className="font-semibold text-[var(--ink-900)]">{usageUsed.toLocaleString("en-IN")}</span>
                {" / "}{usageMax === -1 ? "Unlimited" : usageMax.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="h-2 bg-[var(--surface-sunk)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${usagePct}%`,
                  background: usagePct >= 90 ? "var(--red)" : usagePct >= 70 ? "var(--amber)" : "var(--accent)",
                }}
              />
            </div>
          </div>

          {currentPlan && currentPlan.max_chatbots > 0 && (
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-[12.5px] font-medium text-[var(--ink-700)]">Active bots</span>
                <span className="text-[12.5px] text-[var(--ink-500)]">
                  <span className="font-semibold text-[var(--ink-900)]">{botsUsed}</span>
                  {" / "}{currentPlan.max_chatbots === -1 ? "Unlimited" : currentPlan.max_chatbots}
                </span>
              </div>
              <div className="h-2 bg-[var(--surface-sunk)] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${botsPct}%`,
                    background: botsPct >= 100 ? "var(--red)" : "var(--accent)",
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </ContentSection>

      {/* Billing history & GST invoices link */}
      <button
        onClick={onExpand}
        className="w-full flex items-center gap-3 px-5 py-4 bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl hover:border-[var(--accent-200)] hover:bg-[var(--surface-sunk)] transition text-left"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        <span className="w-10 h-10 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-600)] shrink-0">
          <FileText className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-[var(--ink-900)]">Billing history & GST invoices</p>
          <p className="text-[12.5px] text-[var(--ink-500)] mt-0.5">Download tax invoices for your records</p>
        </div>
        <ChevronRight className="w-4 h-4 text-[var(--ink-400)]" />
      </button>

      {hasPaidAccess && !sub?.cancel_at_period_end && (
        <div className="pt-2">
          <button
            onClick={onCancel}
            className="text-[12px] text-[var(--ink-400)] hover:text-[var(--red)] font-medium transition"
          >
            Cancel subscription
          </button>
        </div>
      )}

      {hasPaidAccess && sub?.cancel_at_period_end && (
        <div className="pt-2 flex items-center gap-2 flex-wrap">
          <span className="text-[12px] text-[var(--ink-500)]">
            Cancels {sub?.current_period_end ? `on ${fmtDateShort(sub.current_period_end)}` : "at period end"}.
          </span>
          <button
            onClick={onResume}
            className="text-[12px] font-semibold text-[var(--accent)] hover:underline transition"
          >
            Keep my plan
          </button>
        </div>
      )}
    </>
  );
}

// ─── Expanded Plans & billing view ─────────────────────────────────────────
function PlansAndBilling({
  sub, plans, currentPlan, currentPlanName, currentPrice, hasPaidAccess,
  billingPeriod, setBillingPeriod, annualSavePct,
  visiblePlans, processingPlanId, upgradeTarget, upgradeLoading, upgradeQuote,
  onSelectPlan, onUpgrade, onDowngrade, onCancel, onResume, onBack, usageUsed, usageMax,
  invoices, invoicesLoading, invoiceBusyId, onDownloadInvoice,
  user,
}) {
  const isAnnual = sub?.billing_period === "yearly";
  return (
    <>
      <button
        onClick={onBack}
        className="text-[12.5px] text-[var(--ink-500)] hover:text-[var(--ink-800)] font-medium mb-1"
      >
        ← Back to summary
      </button>

      {/* Current plan summary strip */}
      <ContentSection title={null}>
        <div className="flex flex-wrap items-center gap-4 py-4">
          <span className="w-11 h-11 rounded-xl bg-[var(--accent-50)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[15px] font-bold text-[var(--ink-900)]">{currentPlanName || "Free"} plan</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--green-50)] text-[var(--green)] border border-[var(--green)]/20">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                {(sub?.status === "active" || sub?.status === "paused") ? "Active" : "Trial"}
              </span>
            </div>
            <p className="text-[12.5px] text-[var(--ink-500)] mt-0.5">
              {currentPlan && <>{fmtINRWhole(currentPlan.price_inr)}/mo + GST · </>}
              {sub?.current_period_end ? `renews ${fmtDateShort(sub.current_period_end)}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasPaidAccess && !sub?.cancel_at_period_end && (
              <button
                onClick={onCancel}
                className="text-[12.5px] text-[var(--red)] hover:underline font-semibold"
              >
                Cancel subscription
              </button>
            )}
            {hasPaidAccess && sub?.cancel_at_period_end && (
              <button
                onClick={onResume}
                className="text-[12.5px] text-[var(--accent)] hover:underline font-semibold"
              >
                Keep my plan
              </button>
            )}
            {hasPaidAccess && !isAnnual && (
              <button
                onClick={() => setBillingPeriod("yearly")}
                className="px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--hairline-2)] text-[var(--ink-800)] text-[13px] font-semibold hover:bg-[var(--surface-sunk)] transition"
              >
                Switch to annual
              </button>
            )}
          </div>

          {/* Usage bars row */}
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <UsageBar label="Conversations" used={usageUsed} max={usageMax} color="var(--accent)" />
            <UsageBar label="Active chatbots"
              used={sub?.usage?.chatbots_used ?? sub?.usage?.active_chatbots ?? sub?.active_bots ?? 0}
              max={currentPlan?.max_chatbots ?? 0}
              color="var(--red)"
              footer={
                currentPlan && (sub?.usage?.chatbots_used ?? sub?.usage?.active_chatbots ?? 0) >= currentPlan.max_chatbots
                  ? "At your bot limit — upgrade to add more"
                  : null
              }
            />
          </div>
        </div>
      </ContentSection>

      {/* Upgrade your plan */}
      <div id="upgrade-plans" className="mt-2 mb-3 flex items-center justify-between flex-wrap gap-3" style={{ scrollMarginTop: 16 }}>
        <div>
          <h3 className="text-[16px] font-bold text-[var(--ink-900)]">Upgrade your plan</h3>
          <p className="text-[12.5px] text-[var(--ink-500)] mt-0.5">All prices exclude 18% GST. Cancel anytime.</p>
        </div>
        {plans.some((p) => p.billing_period === "yearly" && !p.requires_sales_call) && (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-0 bg-[var(--surface-sunk)] p-0.5 rounded-lg border border-[var(--hairline)]">
              <button
                onClick={() => setBillingPeriod("monthly")}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition ${
                  billingPeriod === "monthly"
                    ? "bg-[var(--surface)] text-[var(--ink-900)] shadow-sm"
                    : "text-[var(--ink-500)] hover:text-[var(--ink-700)]"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingPeriod("yearly")}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition ${
                  billingPeriod === "yearly"
                    ? "bg-[var(--surface)] text-[var(--ink-900)] shadow-sm"
                    : "text-[var(--ink-500)] hover:text-[var(--ink-700)]"
                }`}
              >
                Yearly
              </button>
            </div>
            <span className="inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--green-50)] text-[var(--green)] border border-[var(--green)]/20">
              Save {annualSavePct}%
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visiblePlans.filter((p) => !p.requires_sales_call).map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isCurrentPlan={
              plan.id === sub?.plan_id ||
              plan.display_name === currentPlanName ||
              // On a trial / no paid subscription, Free is the effective
              // current tier — highlight it so there's always a "you are here".
              (plan.id === "free" && !hasPaidAccess)
            }
            isCancelScheduled={sub?.cancel_at_period_end}
            hasPaidAccess={hasPaidAccess}
            currentPrice={currentPrice}
            onSelect={onSelectPlan}
            onUpgrade={onUpgrade}
            onDowngrade={onDowngrade}
            loading={processingPlanId === plan.id || (upgradeTarget?.id === plan.id && (upgradeLoading || !upgradeQuote))}
          />
        ))}
      </div>

      {/* Enterprise banner */}
      {visiblePlans.some((p) => p.requires_sales_call) && (
        <div className="mt-5 bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl p-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-11 h-11 rounded-xl bg-[var(--accent-50)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-bold text-[var(--ink-900)]">Enterprise</span>
                <span className="text-[10.5px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[var(--surface-sunk)] text-[var(--ink-600)] border border-[var(--hairline)]">Custom</span>
              </div>
              <p className="text-[12.5px] text-[var(--ink-500)] mt-1 max-w-md">
                For custom scale and compliance. Tailored limits, deployment and security for teams that need more.
              </p>
            </div>
            <ul className="hidden md:flex flex-wrap gap-x-6 gap-y-1 text-[12.5px] text-[var(--ink-700)] max-w-md">
              <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[var(--green)]" />Unlimited bots & conversations</li>
              <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[var(--green)]" />Standard, Advanced, Premium &amp; Flagship AI</li>
              <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[var(--green)]" />Custom SLA + dedicated support</li>
              <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[var(--green)]" />On-prem / VPC deployment</li>
              <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[var(--green)]" />SSO, audit logs, DPA</li>
            </ul>
            <a
              href="mailto:sales@kylo.in"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink-900)] text-white text-[13px] font-semibold hover:opacity-90 transition shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Talk to sales
            </a>
          </div>
        </div>
      )}

      {/* Billing history + payment method */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
        <ContentSection
          title="Billing history"
          subtitle="GST tax invoices, downloadable as PDF."
        >
          <div className="py-3">
            {invoicesLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--accent)]" />
              </div>
            ) : (
              <BillingHistoryTable invoices={invoices} busyId={invoiceBusyId} onDownload={onDownloadInvoice} />
            )}
          </div>
        </ContentSection>

        <div className="space-y-4">
          <ContentSection title="Payment method">
            <div className="py-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-600)] shrink-0">
                  <CreditCard className="w-4 h-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-[var(--ink-900)]">
                      {sub?.payment_method_label || "Razorpay autopay"}
                    </span>
                    <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-50)] text-[var(--accent)] border border-[var(--accent-100)]">
                      Default
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--ink-500)] mt-0.5">
                    Charged automatically on each renewal via Razorpay.
                  </p>
                </div>
              </div>
            </div>
          </ContentSection>

          <ContentSection title="Billing details">
            <div className="py-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-600)] shrink-0">
                  <FileText className="w-4 h-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] text-[var(--ink-700)] leading-relaxed">
                    {user?.business_name
                      ? <>Used on invoices: <strong>{user.business_name}</strong></>
                      : <>Add your company name, address and GSTIN to appear on every tax invoice.</>}
                  </p>
                </div>
              </div>
              <button
                className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--accent)] hover:underline"
              >
                <Pencil className="w-3 h-3" />
                Edit billing details
              </button>
            </div>
          </ContentSection>
        </div>
      </div>
    </>
  );
}

function UsageBar({ label, used, max, color, footer }) {
  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[12.5px] font-medium text-[var(--ink-700)]">{label}</span>
        <span className="text-[12px] text-[var(--ink-500)]">
          {used.toLocaleString("en-IN")} / {max === -1 ? "Unlimited" : max.toLocaleString("en-IN")}
        </span>
      </div>
      <div className="h-1.5 bg-[var(--surface-sunk)] rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      {footer && (
        <p className="text-[11.5px] text-[var(--red)] mt-1 font-medium">{footer}</p>
      )}
    </div>
  );
}

function trialDaysLeft(trialEnd) {
  if (!trialEnd) return 0;
  // Use the shared midnight-anchored calc so this page agrees with the
  // sidebar trial tracker (ticks once per calendar day, capped to the trial).
  return daysUntil(trialEnd) ?? 0;
}

// ─── Main component ────────────────────────────────────────────────────────
export default function SubscriptionSection({ user }) {
  const { refreshSubscription } = useSubscription();

  const [plans, setPlans] = useState([]);
  const [sub, setSub] = useState(null);
  const [billingPeriod, setBillingPeriod] = useState("monthly");
  const [loadingData, setLoadingData] = useState(true);
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [upgradeTarget, setUpgradeTarget] = useState(null);
  const [upgradeQuote, setUpgradeQuote] = useState(null);
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [error, setError] = useState(null);

  // Invoices live in this component so we can show them inside the expanded view.
  const [invoices, setInvoices] = useState([]);
  const [invoicesLoading, setInvoicesLoading] = useState(true);
  const [invoiceBusyId, setInvoiceBusyId] = useState(null);

  // View toggle: "summary" (default compact) vs "plans" (full Plans & billing).
  // Deep-link support: upgrade CTAs across the app navigate to
  // `?tab=subscription&view=plans` to land directly on the plan cards.
  const [view, setView] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get("view") === "plans"
        ? "plans"
        : "summary";
    } catch {
      return "summary";
    }
  });

  // When showing the plans view (especially via a deep-link), scroll the
  // "Upgrade your plan" cards into view once data has loaded.
  useEffect(() => {
    if (view !== "plans" || loadingData) return;
    const el = document.getElementById("upgrade-plans");
    if (!el) return;
    const t = setTimeout(
      () => el.scrollIntoView({ behavior: "smooth", block: "start" }),
      80
    );
    return () => clearTimeout(t);
  }, [view, loadingData]);

  const showToast = (msg, type = "success") => {
    if (type === "error") toast.error(msg);
    else if (type === "info") toast.info(msg);
    else toast.success(msg);
  };

  const loadData = useCallback(async () => {
    try {
      const [plansData, subData] = await Promise.all([fetchPlans(), fetchSubscription()]);
      setPlans(plansData);
      setSub(subData);
    } catch {
      setError("Failed to load subscription data. Please refresh.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  const loadInvoices = useCallback(async () => {
    try {
      const data = await fetchInvoices();
      setInvoices(data);
    } catch {
      setInvoices([]);
    } finally {
      setInvoicesLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); loadInvoices(); }, [loadData, loadInvoices]);

  const handleDownloadInvoice = async (invoice) => {
    setInvoiceBusyId(invoice.id);
    try {
      const { blob, status } = await downloadInvoicePdf(invoice.id);
      if (status === 202) {
        toast.error("Invoice PDF is still rendering. Try again in a moment.");
        return;
      }
      const filename = `${invoice.invoice_number.replaceAll("/", "_")}.pdf`;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Couldn't download the invoice. Try again.");
    } finally {
      setInvoiceBusyId(null);
    }
  };

  const handleSelectPlan = async (plan) => {
    setProcessingPlanId(plan.id);
    try {
      const checkoutConfig = await createSubscription(plan.id);
      await openRazorpayCheckout(
        checkoutConfig,
        async (paymentResponse) => {
          try {
            await verifyPayment(paymentResponse);
            showToast(`Welcome to ${plan.display_name} — your subscription is active.`);
            await Promise.all([loadData(), refreshSubscription()]);
            pollSubscriptionUntilPaid();
          } catch {
            showToast("Payment received but verification failed. Contact support.", "error");
          }
          setProcessingPlanId(null);
        },
        () => {
          showToast("Checkout closed. No payment was made.", "info");
          setProcessingPlanId(null);
        }
      );
    } catch (e) {
      showToast(e?.response?.data?.detail || "Failed to initiate checkout. Try again.", "error");
      setProcessingPlanId(null);
    }
  };

  const pollSubscriptionUntilPaid = useCallback(() => {
    let attempts = 0;
    const maxAttempts = 20;
    const tick = async () => {
      attempts += 1;
      try {
        const fresh = await fetchSubscription();
        setSub(fresh);
        await refreshSubscription();
        const settled = fresh?.has_paid_access && fresh?.current_period_end;
        if (settled) return;
      } catch { /* swallow */ }
      if (attempts < maxAttempts) setTimeout(tick, 3000);
    };
    tick();
  }, [refreshSubscription]);

  const handleStartUpgrade = useCallback(async (plan) => {
    setUpgradeTarget(plan);
    setUpgradeQuote(null);
    try {
      const quote = await fetchUpgradeQuote(plan.id);
      setUpgradeQuote(quote);
    } catch (e) {
      showToast(e?.response?.data?.detail || "Couldn't price the upgrade. Try again.", "error");
      setUpgradeTarget(null);
    }
  }, []);

  const handleConfirmUpgrade = useCallback(async () => {
    if (!upgradeTarget) return;
    setUpgradeLoading(true);
    try {
      const checkoutConfig = await createUpgrade(upgradeTarget.id);
      openRazorpayUpgradeCheckout(
        checkoutConfig,
        async (paymentResponse) => {
          try {
            await verifyUpgrade({ ...paymentResponse, plan_id: upgradeTarget.id });
            showToast(`You're on ${upgradeTarget.display_name}. Enjoy.`);
            setUpgradeTarget(null);
            setUpgradeQuote(null);
            await Promise.all([loadData(), refreshSubscription()]);
            pollSubscriptionUntilPaid();
          } catch (e) {
            showToast(e?.response?.data?.detail || "Payment captured but we couldn't finalize the upgrade. Contact support.", "error");
          } finally {
            setUpgradeLoading(false);
          }
        },
        () => {
          showToast("Checkout closed. No payment was made.", "info");
          setUpgradeLoading(false);
        },
      );
    } catch (e) {
      showToast(e?.response?.data?.detail || "Failed to start upgrade. Try again.", "error");
      setUpgradeLoading(false);
    }
  }, [upgradeTarget, loadData, refreshSubscription, pollSubscriptionUntilPaid]);

  const handleDowngrade = useCallback(async (plan) => {
    setProcessingPlanId(plan.id);
    try {
      const res = await scheduleDowngrade(plan.id);
      showToast(res.detail || `${plan.display_name} scheduled.`);
      await Promise.all([loadData(), refreshSubscription()]);
    } catch (e) {
      showToast(e?.response?.data?.detail || "Couldn't schedule downgrade.", "error");
    } finally {
      setProcessingPlanId(null);
    }
  }, [loadData, refreshSubscription]);

  const handleReactivate = useCallback(async () => {
    try {
      const checkoutConfig = await reactivateSubscription();
      await openRazorpayCheckout(
        checkoutConfig,
        async (paymentResponse) => {
          try {
            await verifyPayment(paymentResponse);
            showToast(`Welcome back — your subscription is active.`);
            await Promise.all([loadData(), refreshSubscription()]);
            pollSubscriptionUntilPaid();
          } catch {
            showToast("Payment received but verification failed. Contact support.", "error");
          }
        },
        () => showToast("Checkout closed. No payment was made.", "info"),
      );
    } catch (e) {
      showToast(e?.response?.data?.detail || "Couldn't reactivate. Try again.", "error");
    }
  }, [loadData, refreshSubscription, pollSubscriptionUntilPaid]);

  const handleCancel = async () => {
    setCancelLoading(true);
    try {
      const res = await cancelSubscription();
      showToast(res.detail || "Subscription cancelled.");
      setShowCancelDialog(false);
      await Promise.all([loadData(), refreshSubscription()]);
    } catch (e) {
      showToast(e?.response?.data?.detail || "Could not cancel. Please try again.", "error");
    } finally {
      setCancelLoading(false);
    }
  };

  // Undo a pending cancellation. The backend returns a fresh checkout config
  // (Razorpay can't reverse a cycle-end cancel), so we drive it through the same
  // checkout helper as reactivate.
  const handleResume = useCallback(async () => {
    try {
      const checkoutConfig = await uncancelSubscription();
      await openRazorpayCheckout(
        checkoutConfig,
        async (paymentResponse) => {
          try {
            await verifyPayment(paymentResponse);
            showToast("Your plan will continue — cancellation reversed.");
            await Promise.all([loadData(), refreshSubscription()]);
            pollSubscriptionUntilPaid();
          } catch {
            showToast("Confirmation received but verification failed. Contact support.", "error");
          }
        },
        () => showToast("Checkout closed — your plan is still set to cancel.", "info"),
      );
    } catch (e) {
      showToast(e?.response?.data?.detail || "Couldn't resume. Try again.", "error");
    }
  }, [loadData, refreshSubscription, pollSubscriptionUntilPaid]);

  if (loadingData) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  // Derived values
  const daysLeft        = trialDaysLeft(sub?.trial_end);
  const isTrialExpired  = sub?.is_trial_expired;
  const isTrial         = sub?.is_trial;
  const hasPaidAccess   = sub?.has_paid_access;
  const currentPlanId   = sub?.plan_id;
  const currentPlanName = sub?.plan_name;

  const currentPlan = plans.find((p) => p.id === currentPlanId)
                   ?? plans.find((p) => p.display_name === currentPlanName);
  const currentPrice = currentPlan ? Number(currentPlan.price_inr) : 0;

  const paidPlans = plans.filter(
    // Hide the trial pseudo-plan AND the standing Free plan from the upgrade
    // grid — neither is purchasable; Free leads the grid as its own card below.
    (p) => !p.requires_sales_call && !p.is_trial && !p.is_free && p.billing_period === billingPeriod
  );
  const enterprisePlan = plans.find((p) => p.requires_sales_call);

  // Free tier always leads the grid. Its LIMITS come from the DB trial plan
  // (the de-facto free tier) so the card never drifts from what's actually
  // enforced — e.g. the KB character cap shown here is the same number the
  // usage banner and the Knowledge gauge read. The hardcoded FREE_PLAN only
  // supplies the labels/marketing copy and acts as a fallback if the API
  // hasn't returned the trial plan yet.
  const dbFreePlan = plans.find((p) => p.is_free) || plans.find((p) => p.is_trial);
  const freeCard = dbFreePlan
    ? {
        ...FREE_PLAN,
        max_chatbots:                dbFreePlan.max_chatbots,
        max_conversations_per_month: dbFreePlan.max_conversations_per_month,
        max_kb_characters:           dbFreePlan.max_kb_characters,
        max_pages_scraped:           dbFreePlan.max_pages_scraped,
        max_documents:               dbFreePlan.max_documents,
        quality_tiers:               dbFreePlan.quality_tiers ?? FREE_PLAN.quality_tiers,
        quality_tier_labels:         dbFreePlan.quality_tier_labels ?? FREE_PLAN.quality_tier_labels,
      }
    : FREE_PLAN;
  const visiblePlans = [freeCard, ...paidPlans, ...(enterprisePlan ? [enterprisePlan] : [])];

  const monthlyTotal = plans.filter((p) => p.billing_period === "monthly" && !p.requires_sales_call).reduce((s, p) => s + Number(p.price_inr), 0);
  const yearlyTotal  = plans.filter((p) => p.billing_period === "yearly"  && !p.requires_sales_call).reduce((s, p) => s + Number(p.price_inr), 0);
  const annualSavePct = monthlyTotal > 0 ? Math.round((1 - yearlyTotal / (monthlyTotal * 12)) * 100) : 20;

  // Conversation usage comes straight from the subscription API (DB-driven).
  // For a trial the backend already surfaces the trial budget as
  // limits.max_conversations_per_month and the count as usage.conversations_used
  // — so there are NO hardcoded numbers here. (The old code hardcoded 700 and
  // computed 700 − remaining, which rendered nonsense like "652 / 700" when the
  // real budget was 50.)
  let usageUsed = sub?.usage?.conversations_used ?? sub?.usage?.messages_used ?? 0;
  let usageMax  = sub?.limits?.max_conversations_per_month
               ?? currentPlan?.max_conversations_per_month
               ?? 0;
  const usagePct = usageMax > 0 ? Math.min(100, Math.round((usageUsed / usageMax) * 100)) : 0;

  const onCancelClick = () => setShowCancelDialog(true);

  return (
    <>
      {/* ── Halted callout ── */}
      {sub && ["halted", "expired", "trial_expired"].includes(sub.status) && (
        <div className="flex items-start gap-3 bg-[var(--red-50)] border border-[var(--red)]/20 rounded-2xl p-4 mb-4">
          <AlertCircle className="w-5 h-5 text-[var(--red)] flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-[var(--ink-900)]">
              {sub.status === "halted" ? "Your subscription is on hold" : "Your subscription is no longer active"}
            </p>
            <p className="text-xs text-[var(--ink-500)] mt-0.5">
              Reactivate to restore chatbot access. We'll open Razorpay to authorise a fresh mandate.
            </p>
          </div>
          <button onClick={handleReactivate} className="bg-[var(--red)] text-white text-xs font-semibold px-3 py-2 rounded-lg hover:opacity-90 transition whitespace-nowrap">
            Reactivate
          </button>
        </div>
      )}

      {view === "summary" ? (
        <CompactSummary
          sub={sub}
          currentPlan={currentPlan}
          currentPlanName={currentPlanName}
          usageUsed={usageUsed}
          usageMax={usageMax}
          usagePct={usagePct}
          hasPaidAccess={hasPaidAccess}
          isTrial={isTrial}
          daysLeft={daysLeft}
          onExpand={() => setView("plans")}
          onCancel={onCancelClick}
          onResume={handleResume}
        />
      ) : (
        <PlansAndBilling
          user={user}
          sub={sub}
          plans={plans}
          currentPlan={currentPlan}
          currentPlanName={currentPlanName}
          currentPrice={currentPrice}
          hasPaidAccess={hasPaidAccess}
          billingPeriod={billingPeriod}
          setBillingPeriod={setBillingPeriod}
          annualSavePct={annualSavePct}
          visiblePlans={visiblePlans}
          processingPlanId={processingPlanId}
          upgradeTarget={upgradeTarget}
          upgradeLoading={upgradeLoading}
          upgradeQuote={upgradeQuote}
          onSelectPlan={handleSelectPlan}
          onUpgrade={handleStartUpgrade}
          onDowngrade={handleDowngrade}
          onCancel={onCancelClick}
          onResume={handleResume}
          onBack={() => setView("summary")}
          usageUsed={usageUsed}
          usageMax={usageMax}
          invoices={invoices}
          invoicesLoading={invoicesLoading}
          invoiceBusyId={invoiceBusyId}
          onDownloadInvoice={handleDownloadInvoice}
        />
      )}

      {/* ── Dialogs ── */}
      {showCancelDialog && (
        <CancelConfirmDialog
          plan={currentPlanName}
          periodEnd={sub?.current_period_end}
          onConfirm={handleCancel}
          onClose={() => setShowCancelDialog(false)}
          loading={cancelLoading}
        />
      )}
      {upgradeTarget && (
        <UpgradeConfirmDialog
          targetPlan={upgradeTarget}
          currentPlanName={currentPlanName}
          quote={upgradeQuote}
          onConfirm={handleConfirmUpgrade}
          onClose={() => {
            if (upgradeLoading) return;
            setUpgradeTarget(null);
            setUpgradeQuote(null);
          }}
          loading={upgradeLoading}
        />
      )}

      {/* Mostly placebo for trial-expired warning when on summary view */}
      {isTrialExpired && view === "summary" && (
        <div className="mt-4 flex items-start gap-3 bg-[var(--amber-50)] border border-amber-500/20 rounded-2xl p-4">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[var(--ink-900)]">Your trial has ended</p>
            <p className="text-xs text-[var(--ink-500)] mt-0.5">
              Chatbot creation and editing are paused. Open Manage plan to choose a paid tier.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
