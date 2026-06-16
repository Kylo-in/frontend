// src/features/auth/resetpassword/ResetPasswordPage.jsx
//
// Step 2 of the password-reset flow.
// Catches /reset-password?token=... from the email link, lets the user set
// a new password, posts to /auth/password-reset/confirm/, then routes to login.

import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  Lock, AlertCircle, Loader, ArrowRight, ArrowLeft, CheckCircle,
  Eye, EyeOff, XCircle,
} from "lucide-react";
import kyloAPI from "@/services/apiClient";

const MIN_PASSWORD_LEN = 8;

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [missingToken, setMissingToken] = useState(false);

  useEffect(() => {
    if (!token) setMissingToken(true);
  }, [token]);

  const validate = () => {
    const next = {};
    if (!password) {
      next.password = "Choose a new password";
    } else if (password.length < MIN_PASSWORD_LEN) {
      next.password = `Password must be at least ${MIN_PASSWORD_LEN} characters`;
    }
    if (!confirm) {
      next.confirm = "Confirm your new password";
    } else if (confirm !== password) {
      next.confirm = "Passwords don't match";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});
    try {
      await kyloAPI.post("/auth/password-reset/confirm/", {
        token,
        new_password: password,
      });
      setSuccess(true);
      setTimeout(() => navigate("/login", { replace: true }), 2500);
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.new_password?.[0] ||
        "Couldn't reset your password. The link may have expired.";
      setErrors({ api: msg });
    } finally {
      setLoading(false);
    }
  };

  // ── Missing token state ────────────────────────────────────
  if (missingToken) {
    return (
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-surface border border-border rounded-2xl shadow-md p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-error-50 flex items-center justify-center mx-auto mb-5">
            <XCircle className="w-7 h-7 text-error-500" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-text mb-2">Invalid reset link</h2>
          <p className="text-sm text-text-muted mb-6">
            This link is missing a token. Please request a new password-reset email.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-600 hover:text-accent-700 hover:underline"
          >
            Request a new link
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  // ── Success state ──────────────────────────────────────────
  if (success) {
    return (
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-surface border border-border rounded-2xl shadow-md p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-7 h-7 text-success-500" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-text mb-2">Password reset</h2>
          <p className="text-sm text-text-muted mb-6">
            You can now sign in with your new password. Redirecting...
          </p>
          <div className="w-full bg-surface-sunken rounded-full h-1 overflow-hidden">
            <div
              className="h-1 bg-linear-to-r from-blue-600 to-indigo-600 rounded-full"
              style={{ animation: "progress 2.5s linear forwards" }}
            />
          </div>
          <style>{`
            @keyframes progress {
              from { width: 0%; }
              to   { width: 100%; }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // ── Form state ─────────────────────────────────────────────
  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="bg-surface border border-border rounded-2xl shadow-md p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-text mb-1">Set a new password</h1>
          <p className="text-text-muted text-sm">
            Choose a strong password you haven't used before.
          </p>
        </div>

        {errors.api && (
          <div className="mb-5 p-3 bg-error-50 border border-error-500/30 rounded-lg flex gap-2">
            <AlertCircle className="w-4 h-4 text-error-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-error-700 leading-relaxed">{errors.api}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* New password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-text-muted mb-1.5">
              New Password
            </label>
            <div
              className={`flex items-center bg-surface-muted border rounded-lg transition ${
                errors.password
                  ? "border-error-500 bg-error-50 ring-2 ring-error-500/20"
                  : "border-border focus-within:border-accent-500 focus-within:bg-surface focus-within:ring-2 focus-within:ring-accent-100"
              }`}
            >
              <Lock className="ml-3 h-4 w-4 text-text-subtle" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: "" }));
                }}
                placeholder="At least 8 characters"
                autoFocus
                disabled={loading}
                className="flex-grow px-3 py-2.5 text-sm bg-transparent outline-none text-text placeholder-text-subtle"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="mr-3 text-text-subtle hover:text-text-muted focus:outline-none"
                disabled={loading}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-error-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.password}
              </p>
            )}
          </div>

          {/* Confirm password */}
          <div>
            <label htmlFor="confirm" className="block text-sm font-medium text-text-muted mb-1.5">
              Confirm Password
            </label>
            <div
              className={`flex items-center bg-surface-muted border rounded-lg transition ${
                errors.confirm
                  ? "border-error-500 bg-error-50 ring-2 ring-error-500/20"
                  : "border-border focus-within:border-accent-500 focus-within:bg-surface focus-within:ring-2 focus-within:ring-accent-100"
              }`}
            >
              <Lock className="ml-3 h-4 w-4 text-text-subtle" />
              <input
                id="confirm"
                name="confirm"
                type={showPassword ? "text" : "password"}
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  if (errors.confirm) setErrors((p) => ({ ...p, confirm: "" }));
                }}
                placeholder="Re-enter your new password"
                disabled={loading}
                className="flex-grow px-3 py-2.5 text-sm bg-transparent outline-none text-text placeholder-text-subtle"
              />
            </div>
            {errors.confirm && (
              <p className="text-error-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.confirm}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-text !text-bg font-semibold py-3.5 sm:py-4 rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition mt-6 "
          >
            {loading ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                <span>Resetting...</span>
              </>
            ) : (
              <>
                <span>Reset Password</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-text-muted mt-8">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-accent-600 hover:text-accent-700 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
