// src/features/auth/login/LoginPage.jsx
//
// Exact match to the reference design: Welcome back → Continue with Google
// (full-width, theme-aware) → "OR CONTINUE WITH EMAIL" divider → Work email
// + Password (with Forgot link) → "Keep me signed in for 30 days" → Sign in
// → "Secured with 256-bit encryption · Razorpay verified".
// All auth logic preserved: 2FA OTP screen, Google OAuth, validation,
// success overlay.

import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Mail, Lock, AlertCircle, CheckCircle,
  Loader, Eye, EyeOff, ArrowRight, Shield, LockKeyhole, Check,
} from "lucide-react";
import GoogleAuthButton from "@/features/auth/GoogleAuthButton";
import kyloAPI from "@/services/apiClient";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { isDark } = useOutletContext() || { isDark: false };

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ── 2FA state ──────────────────────────────────────────────────────────────
  const [twoFAEmail, setTwoFAEmail] = useState(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const validate = () => {
    const newErrors = {};
    if (!formData.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      newErrors.email = "Please enter a valid email address";
    }
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validate();
  };

  // ── Email/Password Login ───────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const response = await kyloAPI.post("/auth/login/", {
        ...formData,
        remember_me: rememberMe,
      });

      // 2FA required — switch to OTP screen
      if (response.data?.two_fa_required) {
        setTwoFAEmail(response.data.email);
        setOtp("");
        setOtpError("");
        startResendCooldown();
        return;
      }

      // Normal login
      await login(response.data.tokens);
      setSuccess(true);
      setTimeout(() => navigate("/chatbots", { replace: true }), 1200);

    } catch (error) {
      const msg =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        "Invalid credentials. Please check your email or password.";
      setErrors({ api: msg });
    } finally {
      setLoading(false);
    }
  };

  // ── OTP Submit ─────────────────────────────────────────────────────────────
  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) { setOtpError("Enter the 6-digit code."); return; }

    setOtpLoading(true);
    setOtpError("");
    try {
      const res = await kyloAPI.post("/auth/2fa/verify/", {
        email: twoFAEmail,
        otp,
      });
      await login(res.data.tokens);
      setSuccess(true);
      setTimeout(() => navigate("/chatbots", { replace: true }), 1200);
    } catch (err) {
      setOtpError(err.response?.data?.detail || "Invalid or expired code. Try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Resend OTP ─────────────────────────────────────────────────────────────
  const startResendCooldown = () => {
    setResendCooldown(60);
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;
    try {
      await kyloAPI.post("/auth/login/", formData);
      startResendCooldown();
      setOtpError("");
    } catch {
      setOtpError("Failed to resend code. Please try again.");
    }
  };

  // ── Google Login ───────────────────────────────────────────────────────────
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      const id_token = credentialResponse?.credential;
      if (!id_token) throw new Error("No Google ID token received");

      const res = await kyloAPI.post("/auth/google/login/", { id_token });
      if (res.data?.tokens) {
        await login(res.data.tokens);
        setSuccess(true);
        setTimeout(() => {
          navigate(res.data.user?.is_new ? "/onboarding" : "/chatbots", { replace: true });
        }, 1200);
      }
    } catch (error) {
      setErrors({
        api: error.response?.data?.detail || "Google sign-in failed. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setErrors({ api: "Google sign-in was cancelled or failed." });
  };

  // ── OTP Screen ─────────────────────────────────────────────────────────────
  if (twoFAEmail) {
    return (
      <div className="anim-pop">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-accent-50 dark:bg-accent-500/15 ring-1 ring-accent-100 dark:ring-accent-500/30 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-5 h-5 text-accent-600 dark:text-accent-400" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tighter-num text-text">Check your email</h1>
          <p className="text-text-muted text-sm mt-1.5">We sent a 6-digit code to</p>
          <p className="text-text font-medium text-sm mt-0.5">{twoFAEmail}</p>
          <p className="text-text-subtle text-xs mt-2">Expires in 15 minutes</p>
        </div>

        <form onSubmit={handleOTPSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text mb-2">
              Verification code
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ""));
                setOtpError("");
              }}
              placeholder="000000"
              autoFocus
              className={`auth-input w-full text-center text-3xl font-mono tnum tracking-[0.5em] bg-surface rounded-xl px-4 py-4 border outline-none transition
                ${otpError
                  ? "border-error-500"
                  : "border-border focus:border-border-strong"
                }`}
            />
            {otpError && (
              <p className="text-error-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                {otpError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={otpLoading || otp.length !== 6}
            className="w-full bg-accent-500 hover:bg-accent-600 text-white font-semibold py-3 rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200"
          >
            {otpLoading ? (
              <><Loader className="w-4 h-4 animate-spin" /><span>Verifying…</span></>
            ) : (
              <><span>Verify & sign in</span><ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </form>

        <div className="mt-6 text-center space-y-2">
          <p className="text-sm text-text-muted">
            Didn't receive the code?{" "}
            <button
              onClick={handleResendOTP}
              disabled={resendCooldown > 0}
              className="font-semibold text-accent-600 hover:text-accent-700 disabled:text-text-subtle transition"
            >
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend"}
            </button>
          </p>
          <button
            onClick={() => { setTwoFAEmail(null); setOtp(""); setOtpError(""); }}
            className="text-xs text-text-subtle hover:text-text-muted transition"
          >
            ← Back to login
          </button>
        </div>

        {success && <SuccessOverlay label="Verified" />}
      </div>
    );
  }

  // ── Normal Login Screen ────────────────────────────────────────────────────
  return (
    <>
      <div className="anim-pop">
        {/* Header */}
        <div className="mb-7">
          <h1 className="text-3xl font-semibold tracking-tighter-num text-text">Welcome back</h1>
          <p className="text-text-muted text-sm mt-1.5">
            Sign in to manage your bots and conversations.
          </p>
        </div>

        {errors.api && (
          <div className="mb-5 p-3 bg-error-50 dark:bg-error-500/10 border border-error-500/30 rounded-xl flex gap-2">
            <AlertCircle className="w-4 h-4 text-error-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-error-700 dark:text-error-500 leading-relaxed">{errors.api}</p>
          </div>
        )}

        {/* Google sign-in — theme-aware */}
        <GoogleAuthButton
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
          text="continue_with"
        />

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center">
            <span className="px-3 bg-bg text-[11px] uppercase tracking-[0.12em] text-text-muted font-medium">
              or continue with email
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-text mb-2">
              Work email
            </label>
            <div className={`flex items-center bg-surface border rounded-xl transition ${
              errors.email && touched.email
                ? "border-error-500"
                : "border-border focus-within:border-border-strong"
            }`}>
              <Mail className="ml-3.5 h-4 w-4 text-text-subtle" />
              <input
                id="email" name="email" type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={() => handleBlur("email")}
                placeholder="you@company.in"
                className="auth-input flex-grow px-3 py-3 text-sm bg-transparent outline-none text-text placeholder-text-subtle"
                disabled={loading}
              />
            </div>
            {errors.email && touched.email && (
              <p className="text-error-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.email}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="password" className="block text-sm font-medium text-text">
                Password
              </label>
              <a href="/forgot-password" className="text-sm text-accent-500 hover:text-accent-600 font-medium transition">
                Forgot password?
              </a>
            </div>
            <div className={`flex items-center bg-surface border rounded-xl transition ${
              errors.password && touched.password
                ? "border-error-500"
                : "border-border focus-within:border-border-strong"
            }`}>
              <Lock className="ml-3.5 h-4 w-4 text-text-subtle" />
              <input
                id="password" name="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={handleChange}
                onBlur={() => handleBlur("password")}
                placeholder="Enter your password"
                className="auth-input flex-grow px-3 py-3 text-sm bg-transparent outline-none text-text placeholder-text-subtle"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="mr-3 text-text-subtle hover:text-text-muted focus:outline-none transition"
                disabled={loading}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && touched.password && (
              <p className="text-error-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.password}
              </p>
            )}
          </div>

          {/* Remember me */}
          <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
            <span className="relative inline-flex items-center justify-center">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="peer absolute w-5 h-5 opacity-0 cursor-pointer"
              />
              <span
                className={`w-5 h-5 rounded-md border transition flex items-center justify-center ${
                  rememberMe
                    ? "bg-accent-500 border-accent-500"
                    : "bg-surface border-border-strong"
                }`}
              >
                {rememberMe && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
              </span>
            </span>
            <span className="text-sm text-text">Keep me signed in for 30 days</span>
          </label>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent-500 hover:bg-accent-600 text-white font-semibold py-3 rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 mt-2"
          >
            {loading ? (
              <><Loader className="w-4 h-4 animate-spin" /><span>Signing in…</span></>
            ) : (
              <><span>Sign in</span><ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </form>

        {/* Security footer */}
        <p className="flex items-center justify-center gap-2 text-xs text-text-muted mt-5">
          <LockKeyhole className="w-3.5 h-3.5" />
          Secured with 256-bit encryption · Razorpay verified
        </p>
      </div>

      {success && <SuccessOverlay label="Welcome back" />}
    </>
  );
}

// ── Shared overlay for both happy paths ────────────────────────────────────
function SuccessOverlay({ label }) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-neutral-950/40 backdrop-blur-sm z-50">
      <div className="bg-surface border border-border rounded-2xl p-6 text-center shadow-pop max-w-xs mx-4 anim-pop">
        <div className="w-14 h-14 rounded-full bg-success-50 dark:bg-success-500/15 ring-1 ring-success-500/30 flex items-center justify-center mx-auto mb-3">
          <CheckCircle className="w-7 h-7 text-success-600" />
        </div>
        <h3 className="text-base font-semibold text-text mb-1">{label}</h3>
        <p className="text-sm text-text-muted">Redirecting to your dashboard…</p>
      </div>
    </div>
  );
}
