// src/services/billingService.js
// Subscription / plans / Razorpay checkout helpers.

import kyloAPI from "./apiClient";

// ── Plans + subscription state ───────────────────────────────
export const fetchPlans = async () => {
  const response = await kyloAPI.get("/billing/plans/");
  return response.data;
};

export const fetchSubscription = async () => {
  const response = await kyloAPI.get("/billing/subscription/");
  return response.data;
};

// ── Subscribe / verify / cancel ──────────────────────────────
export const createSubscription = async (planId) => {
  const response = await kyloAPI.post("/billing/subscribe/", { plan_id: planId });
  return response.data;
};

export const verifyPayment = async ({
  razorpay_payment_id,
  razorpay_subscription_id,
  razorpay_signature,
}) => {
  const response = await kyloAPI.post("/billing/verify-payment/", {
    razorpay_payment_id,
    razorpay_subscription_id,
    razorpay_signature,
  });
  return response.data;
};

export const cancelSubscription = async () => {
  const response = await kyloAPI.post("/billing/cancel/");
  return response.data;
};

// Schedules a downgrade for the next billing cycle. Passing the user's
// current plan_id is the documented way to CANCEL a pending downgrade.
export const scheduleDowngrade = async (planId) => {
  const response = await kyloAPI.post("/billing/downgrade/", { plan_id: planId });
  return response.data;
};

// Re-subscribe after a halt / expiry / cancel. Returns the same checkout
// config shape as createSubscription, so the same openRazorpayCheckout
// helper drives it.
export const reactivateSubscription = async (planId = null) => {
  const body = planId ? { plan_id: planId } : {};
  const response = await kyloAPI.post("/billing/reactivate/", body);
  return response.data;
};

// ── Mid-cycle upgrade (proration) ─────────────────────────────
// Non-binding preview. Frontend calls this when the user picks a target plan
// so we can show "you'll be charged ₹X today" before opening the Razorpay
// modal. No external API calls, no DB mutation on the backend.
export const fetchUpgradeQuote = async (planId) => {
  const response = await kyloAPI.post("/billing/upgrade-quote/", { plan_id: planId });
  return response.data;
};

// Creates a Razorpay one-shot Order + draft Invoice. Returns checkout config
// suitable for `openRazorpayUpgradeCheckout` below.
export const createUpgrade = async (planId) => {
  const response = await kyloAPI.post("/billing/upgrade/", { plan_id: planId });
  return response.data;
};

// Called after Razorpay checkout success. Cancels the old Razorpay sub +
// creates a new one starting at the current period end + flips our DB
// Subscription to the new plan. Idempotent on `razorpay_payment_id`.
export const verifyUpgrade = async ({
  razorpay_payment_id,
  razorpay_order_id,
  razorpay_signature,
  plan_id,
}) => {
  const response = await kyloAPI.post("/billing/verify-upgrade/", {
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
    plan_id,
  });
  return response.data;
};

// Razorpay Checkout in `order_id` mode (proration is a one-shot, not a
// recurring sub). Same callback shape as `openRazorpayCheckout`.
export const openRazorpayUpgradeCheckout = (checkoutConfig, onSuccess, onDismiss) => {
  if (!window.Razorpay) {
    console.error("Razorpay SDK not loaded. Add the script tag to index.html.");
    return;
  }
  const rzp = new window.Razorpay({
    key:        checkoutConfig.key_id,
    order_id:   checkoutConfig.order_id,
    amount:     checkoutConfig.amount,
    currency:   checkoutConfig.currency,
    name:       "Kylo",
    description: `Upgrade to ${checkoutConfig.new_plan?.display_name || "new plan"}`,
    theme:      { color: "#6366f1" },
    handler:    (response) => onSuccess(response),
    modal: {
      ondismiss: () => { if (onDismiss) onDismiss(); },
    },
  });
  rzp.open();
};

// ── Invoices ─────────────────────────────────────────────────
// Returns the authenticated user's invoices, newest first. Excludes drafts.
export const fetchInvoices = async () => {
  const response = await kyloAPI.get("/billing/invoices/");
  return response.data;
};

// Returns a fresh public URL for the invoice PDF. The backend will
// synchronously re-render the PDF if it's missing (rare cache-miss path),
// then return the URL. Frontend opens the URL in a new tab for download.
export const fetchInvoicePdfUrl = async (invoiceId) => {
  const response = await kyloAPI.get(`/billing/invoices/${invoiceId}/pdf/`);
  return response.data;
};

// ── Razorpay checkout modal ──────────────────────────────────
export const openRazorpayCheckout = (checkoutConfig, onSuccess, onDismiss) => {
  if (!window.Razorpay) {
    console.error("Razorpay SDK not loaded. Add the script tag to index.html.");
    return;
  }

  const options = {
    key:             checkoutConfig.key_id,
    subscription_id: checkoutConfig.subscription_id,
    name:            "Kylo",
    description:     `${checkoutConfig.plan_name} Plan`,
    prefill:         checkoutConfig.prefill || {},
    theme:           { color: "#6366f1" },
    handler: (response) => onSuccess(response),
    modal: {
      ondismiss: () => { if (onDismiss) onDismiss(); },
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.open();
};
