// src/pages/dashboard/profile/sections/SubscriptionSection.jsx
import React from "react";
import { CreditCard, Zap, Check } from "lucide-react";
import ContentSection from "../components/ContentSection";

const FREE_FEATURES = [
  "Up to 1 chatbot",
  "500 messages / month",
  "Basic analytics",
  "Email support",
];

const PRO_FEATURES = [
  "Unlimited chatbots",
  "50,000 messages / month",
  "Advanced analytics & exports",
  "Priority support",
  "Custom branding",
  "API access",
];

export default function SubscriptionSection({ user }) {
  const plan = user?.plan || "free";
  const isPro = plan?.toLowerCase() !== "free";

  return (
    <>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">Subscription</h2>
        <p className="text-sm text-gray-400 mt-0.5">
          Manage your plan and billing
        </p>
      </div>

      {/* ── Current plan ── */}
      <ContentSection title="Current Plan">
        <div className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center
                  ${isPro ? "bg-indigo-50" : "bg-gray-100"}`}
              >
                {isPro
                  ? <Zap    className="w-4 h-4 text-indigo-600" />
                  : <CreditCard className="w-4 h-4 text-gray-500" />
                }
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900 capitalize">
                  {plan} Plan
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {isPro ? "Billed monthly" : "No payment method required"}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full
                ${isPro
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-gray-100 text-gray-600"
                }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full inline-block
                  ${isPro ? "bg-indigo-500" : "bg-gray-400"}`}
              />
              {isPro ? "Active" : "Free"}
            </span>
          </div>
        </div>
      </ContentSection>

      {/* ── Feature comparison ── */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        {/* Free */}
        <div
          className={`bg-white border rounded-2xl shadow-sm p-5
            ${!isPro ? "border-blue-200 ring-2 ring-blue-100" : "border-gray-100"}`}
        >
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-gray-900">Free</p>
            {!isPro && (
              <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                Current
              </span>
            )}
          </div>
          <p className="text-xl font-bold text-gray-900 mb-4">
            $0
            <span className="text-sm font-normal text-gray-400"> / mo</span>
          </p>
          <ul className="space-y-2">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2 text-xs text-gray-600">
                <Check className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        {/* Pro */}
        <div
          className={`bg-white border rounded-2xl shadow-sm p-5
            ${isPro ? "border-indigo-200 ring-2 ring-indigo-100" : "border-gray-100"}`}
        >
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-gray-900">Pro</p>
            {isPro ? (
              <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                Current
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
                Upgrade
              </span>
            )}
          </div>
          <p className="text-xl font-bold text-gray-900 mb-4">
            $29
            <span className="text-sm font-normal text-gray-400"> / mo</span>
          </p>
          <ul className="space-y-2">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2 text-xs text-gray-600">
                <Check className="w-3.5 h-3.5 text-indigo-500 mt-0.5 flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── CTA — only show for free users ── */}
      {!isPro && (
        <div className="bg-gradient-to-br from-indigo-600 to-blue-500 rounded-2xl p-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-base mb-1">Upgrade to Pro</p>
              <p className="text-sm text-indigo-100">
                Unlock unlimited chatbots, advanced analytics and priority support.
              </p>
            </div>
            <button
              onClick={() => {
                // Wire to your billing/Stripe checkout flow when ready
                console.warn("Billing flow not yet implemented");
              }}
              className="flex-shrink-0 bg-white text-indigo-700 text-sm font-semibold px-5 py-2.5
                rounded-xl hover:bg-indigo-50 transition shadow-sm"
            >
              Upgrade Now
            </button>
          </div>
        </div>
      )}
    </>
  );
}