// src/features/auth/forgotpassword/ForgotPasswordPage.jsx
//
// Step 1 of the password-reset flow.
// Collects email, posts to /auth/password-reset/ which mails a tokenised link.
// Always shows the same success state regardless of whether the email exists
// (matches the backend's deliberate non-enumeration response).

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Mail, AlertCircle, Loader, ArrowRight, ArrowLeft, CheckCircle,
} from "lucide-react";
import kyloAPI from "@/services/apiClient";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setError("Email address is required");
      return;
    }
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      setError("Please enter a valid email address");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await kyloAPI.post("/auth/password-reset/", { email });
      // Always confirm — backend doesn't disclose whether the email exists.
      setSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Couldn't send the reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Success state ──────────────────────────────────────────
  if (submitted) {
    return (
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-surface border border-border rounded-2xl shadow-md p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-7 h-7 text-success-500" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-text mb-2">Check your inbox</h2>
          <p className="text-sm text-text-muted mb-2">
            If an account exists for <span className="font-medium text-text-muted">{email}</span>,
            we've sent a password-reset link.
          </p>
          <p className="text-xs text-text-subtle mb-6">
            The link expires in 2 hours. Check your spam folder if it doesn't arrive.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-600 hover:text-accent-700 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  // ── Form state ─────────────────────────────────────────────
  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="bg-surface border border-border rounded-2xl shadow-md p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-text mb-1">Forgot your password?</h1>
          <p className="text-text-muted text-sm">
            Enter your email and we'll send you a reset link.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 bg-error-50 border border-error-500/30 rounded-lg flex gap-2">
            <AlertCircle className="w-4 h-4 text-error-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-error-700 leading-relaxed">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-text-muted mb-1.5">
              Email Address
            </label>
            <div
              className={`flex items-center bg-surface-muted border rounded-lg transition ${
                error
                  ? "border-error-500 bg-error-50 ring-2 ring-error-500/20"
                  : "border-border focus-within:border-accent-500 focus-within:bg-surface focus-within:ring-2 focus-within:ring-accent-100"
              }`}
            >
              <Mail className="ml-3 h-4 w-4 text-text-subtle" />
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="you@example.com"
                autoFocus
                disabled={loading}
                className="flex-grow px-3 py-2.5 text-sm bg-transparent outline-none text-text placeholder-text-subtle"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-text !text-bg font-semibold py-3.5 sm:py-4 rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition mt-6 "
          >
            {loading ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <span>Send Reset Link</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-text-muted mt-8">
          Remember your password?{" "}
          <Link
            to="/login"
            className="font-semibold text-accent-600 hover:text-accent-700 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
