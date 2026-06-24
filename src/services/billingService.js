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

// Undo a pending cancellation while still active. Razorpay can't reverse a
// cycle-end cancellation, so the backend creates a replacement mandate starting
// at the current period end and returns the same checkout-config shape as
// reactivate — openRazorpayCheckout drives it. If the user closes checkout, they
// simply lapse to Free at period end (the original cancellation outcome).
export const uncancelSubscription = async () => {
  const response = await kyloAPI.post("/billing/uncancel/");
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

// Lazy-load the Razorpay checkout SDK. Used to live in index.html as an
// eager <script> tag, which cost every page ~60 asset fetches for payment
// methods (Google Pay / Apple Pay / UPI chunks) before checkout was ever
// opened. Now we only pay that cost when the user actually clicks Subscribe
// or Upgrade. Idempotent — repeated calls reuse the already-loaded SDK.
let _razorpayLoadPromise = null;
const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (_razorpayLoadPromise) return _razorpayLoadPromise;

  _razorpayLoadPromise = new Promise((resolve) => {
    // If the tag is already in the DOM (e.g. a future return to the
    // eager-load pattern), don't duplicate it — just wait for it.
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    const script = existing || document.createElement("script");
    if (!existing) {
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      document.head.appendChild(script);
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    script.addEventListener("load", () => resolve(!!window.Razorpay));
    script.addEventListener("error", () => {
      _razorpayLoadPromise = null; // allow retry on next click
      console.error("Razorpay SDK failed to load.");
      resolve(false);
    });
  });
  return _razorpayLoadPromise;
}

// Razorpay Checkout in `order_id` mode (proration is a one-shot, not a
// recurring sub). Same callback shape as `openRazorpayCheckout`.
export const openRazorpayUpgradeCheckout = async (checkoutConfig, onSuccess, onDismiss) => {
  const ok = await loadRazorpayScript();
  if (!ok || !window.Razorpay) {
    console.error("Razorpay SDK could not be loaded.");
    return;
  }
  if (!checkoutConfig?.key_id) {
    // Backend returns "" when RAZORPAY_KEY_ID is unset (dev env without
    // credentials). Without a key, the SDK fetches /build/undefined and
    // 403s — bail early with a clear console message instead.
    console.error("Razorpay key_id missing from backend response. Is RAZORPAY_KEY_ID set?");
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

// Downloads the invoice PDF as a Blob THROUGH the authenticated API client so
// the Bearer token is attached (the endpoint is auth-protected). We can't just
// window.open() the URL: local-storage PDFs are served at a relative /media
// path that resolves against the frontend origin and lands on the SPA. The
// backend streams the bytes (status 200) or replies 202 while it's still
// rendering. Caller turns the blob into a download.
export const downloadInvoicePdf = async (invoiceId) => {
  const response = await kyloAPI.get(`/billing/invoices/${invoiceId}/pdf/`, {
    responseType: "blob",
  });
  return { blob: response.data, status: response.status };
};

// ── Razorpay checkout modal ──────────────────────────────────
export const openRazorpayCheckout = async (checkoutConfig, onSuccess, onDismiss) => {
  // Lazy-load the SDK on demand — same as openRazorpayUpgradeCheckout. The
  // script no longer lives in index.html (it cost every page ~60 asset
  // fetches), so this path MUST load it itself. Throwing on failure lets the
  // caller's catch reset its busy state instead of leaving the button stuck.
  const ok = await loadRazorpayScript();
  if (!ok || !window.Razorpay) {
    console.error("Razorpay SDK could not be loaded.");
    throw new Error("Razorpay checkout couldn't load. Check your connection and try again.");
  }
  if (!checkoutConfig?.key_id) {
    // Backend returns "" when RAZORPAY_KEY_ID is unset (dev env without creds).
    console.error("Razorpay key_id missing from backend response. Is RAZORPAY_KEY_ID set?");
    throw new Error("Payments aren't configured. Please contact support.");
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
