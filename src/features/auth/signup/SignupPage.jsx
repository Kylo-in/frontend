// src/features/auth/signup/SignupPage.jsx
//
// Mirrors LoginPage's structure for visual consistency:
// Continue with Google → "OR CONTINUE WITH EMAIL" → Full name / Work email
// / Password → terms agreement → Create account CTA → "256-bit encryption"
// footer. Theme-aware Google button. All existing signup logic preserved.

import React, { useState } from "react";
import ReactDOM from "react-dom";
import { useOutletContext } from "react-router-dom";
import {
  Mail,
  Lock,
  User,
  AlertCircle,
  CheckCircle,
  Loader,
  ArrowRight,
  X,
  Eye,
  EyeOff,
  LockKeyhole,
  Check,
} from "lucide-react";
import GoogleAuthButton from "@/features/auth/GoogleAuthButton";
import kyloAPI from "@/services/apiClient";
import { useAuth } from "@/context/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const { isDark } = useOutletContext() || { isDark: false };

  // Carried through from a team-invite accept link (Epic 3.1): the token lets
  // the backend turn the invite into a membership at signup, and the email is
  // pre-filled (and locked) so the new account matches the invite.
  const inviteToken = searchParams.get("invite") || "";
  const inviteEmail = searchParams.get("email") || "";

  const [formData, setFormData] = useState({
    full_name: "",
    email: inviteEmail,
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [signupMethod, setSignupMethod] = useState("email");

  const validate = () => {
    const newErrors = {};
    if (!formData.full_name.trim()) newErrors.full_name = "Full name is required";
    if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/))
      newErrors.email = "Enter a valid email address";
    if (formData.password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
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

  // ── Email/Password Signup ──────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ full_name: true, email: true, password: true });
    if (!validate()) return;
    if (!agreed) {
      setErrors({ api: "Please agree to the Terms and Privacy Policy to continue." });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const payload = inviteToken ? { ...formData, invite_token: inviteToken } : formData;
      const res = await kyloAPI.post("/auth/signup/", payload);
      if (res.status === 201 || res.status === 200) {
        setSignupMethod("email");
        setSuccess(true);
      }
    } catch (error) {
      const msg =
        error.response?.data?.email?.[0] ||
        error.response?.data?.message ||
        "Something went wrong. Please try again.";
      setErrors({ api: msg });
    } finally {
      setLoading(false);
    }
  };

  // ── Google Signup ──────────────────────────────────────────────────────────
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      const id_token = credentialResponse?.credential;
      if (!id_token) throw new Error("No Google ID token received");

      const res = await kyloAPI.post("/auth/google/signup/", { id_token });
      if (res.data?.tokens) {
        await login(res.data.tokens);
        const isNewUser = res.data.user?.is_new;
        setSignupMethod("google");
        setSuccess(true);
        setTimeout(() => {
          navigate(isNewUser ? "/onboarding" : "/chatbots", { replace: true });
        }, 2000);
      }
    } catch (error) {
      console.error("Google signup failed:", error.response?.data || error);
      setErrors({
        api: error.response?.data?.detail || "Google sign-up failed. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setErrors({ api: "Google sign-up was cancelled or failed." });
  };

  const handleModalClose = () => {
    setSuccess(false);
    if (signupMethod === "email") {
      navigate("/login");
    }
  };

  return (
    <>
      <div className="anim-pop">
        {/* Header */}
        <div className="mb-7">
          <h1 className="text-3xl font-semibold tracking-tighter-num text-text">
            Create your account
          </h1>
          <p className="text-text-muted text-sm mt-1.5">
            Start building AI agents — free for 7 days, no credit card required.
          </p>
        </div>

        {errors.api && (
          <div className="mb-5 p-3 bg-error-50 dark:bg-error-500/10 border border-error-500/30 rounded-xl flex gap-2">
            <AlertCircle className="w-4 h-4 text-error-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-error-700 dark:text-error-500 leading-relaxed">{errors.api}</p>
          </div>
        )}

        {/* Google sign-up — theme-aware */}
        <GoogleAuthButton
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
          text="signup_with"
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full name */}
          <div>
            <label htmlFor="full_name" className="block text-sm font-medium text-text mb-2">
              Full name
            </label>
            <div
              className={`flex items-center bg-surface border rounded-xl transition ${
                errors.full_name && touched.full_name
                  ? "border-error-500"
                  : "border-border focus-within:border-border-strong"
              }`}
            >
              <User className="ml-3.5 h-4 w-4 text-text-subtle" />
              <input
                id="full_name"
                name="full_name"
                type="text"
                value={formData.full_name}
                onChange={handleChange}
                onBlur={() => handleBlur("full_name")}
                placeholder="Jane Doe"
                className="auth-input flex-grow px-3 py-3 text-sm bg-transparent outline-none text-text placeholder-text-subtle"
                disabled={loading}
              />
            </div>
            {errors.full_name && touched.full_name && (
              <p className="text-error-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.full_name}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-text mb-2">
              Work email
            </label>
            <div
              className={`flex items-center bg-surface border rounded-xl transition ${
                errors.email && touched.email
                  ? "border-error-500"
                  : "border-border focus-within:border-border-strong"
              }`}
            >
              <Mail className="ml-3.5 h-4 w-4 text-text-subtle" />
              <input
                id="email"
                name="email"
                type="email"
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
            <label htmlFor="password" className="block text-sm font-medium text-text mb-2">
              Password
            </label>
            <div
              className={`flex items-center bg-surface border rounded-xl transition ${
                errors.password && touched.password
                  ? "border-error-500"
                  : "border-border focus-within:border-border-strong"
              }`}
            >
              <Lock className="ml-3.5 h-4 w-4 text-text-subtle" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={handleChange}
                onBlur={() => handleBlur("password")}
                placeholder="At least 6 characters"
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

          {/* Agreement */}
          <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
            <span className="relative inline-flex items-center justify-center mt-0.5">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="peer absolute w-5 h-5 opacity-0 cursor-pointer"
              />
              <span
                className={`w-5 h-5 rounded-md border transition flex items-center justify-center ${
                  agreed
                    ? "bg-accent-500 border-accent-500"
                    : "bg-surface border-border-strong"
                }`}
              >
                {agreed && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
              </span>
            </span>
            <span className="text-sm text-text leading-snug">
              I agree to Kylo's{" "}
              <a href="/terms" className="text-accent-500 hover:text-accent-600 font-medium">Terms</a>{" "}
              and{" "}
              <a href="/privacy" className="text-accent-500 hover:text-accent-600 font-medium">Privacy Policy</a>.
            </span>
          </label>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent-500 hover:bg-accent-600 text-white font-semibold py-3 rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 mt-2"
          >
            {loading ? (
              <>
                <Loader className="w-4 h-4 animate-spin" />
                <span>Creating account…</span>
              </>
            ) : (
              <>
                <span>Create account</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Security footer */}
        <p className="flex items-center justify-center gap-2 text-xs text-text-muted mt-5">
          <LockKeyhole className="w-3.5 h-3.5" />
          Secured with 256-bit encryption · Razorpay verified
        </p>
      </div>

      {/* ── Success modal ── */}
      {success && ReactDOM.createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center backdrop-blur-sm bg-neutral-950/60"
          style={{ zIndex: 9999 }}
          onClick={(e) => e.target === e.currentTarget && handleModalClose()}
        >
          <style>{`
            @keyframes slideUpModal {
              from { opacity: 0; transform: translateY(20px) scale(0.96); }
              to   { opacity: 1; transform: translateY(0) scale(1); }
            }
          `}</style>

          <div
            className="relative bg-surface border border-border rounded-2xl p-8 max-w-sm w-full mx-4 text-center shadow-pop"
            style={{ animation: "slideUpModal 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}
          >
            {signupMethod === "email" && (
              <button
                onClick={handleModalClose}
                className="absolute top-3 right-3 p-1.5 rounded-lg text-text-subtle hover:text-text-muted hover:bg-surface-muted transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {signupMethod === "email" ? (
              <>
                <div className="w-14 h-14 rounded-xl bg-accent-50 dark:bg-accent-500/15 ring-1 ring-accent-100 dark:ring-accent-500/30 flex items-center justify-center mx-auto mb-5">
                  <Mail className="w-6 h-6 text-accent-600 dark:text-accent-400" />
                </div>

                <h3 className="text-xl font-semibold tracking-tighter-num text-text mb-2">
                  Check your inbox
                </h3>

                <p className="text-sm text-text-muted mb-3">
                  We've sent a verification link to
                </p>

                <span className="inline-block bg-accent-50 dark:bg-accent-500/15 text-accent-700 dark:text-accent-300 text-sm font-semibold px-3.5 py-1.5 rounded-full mb-4 ring-1 ring-accent-100 dark:ring-accent-500/30">
                  {formData.email}
                </span>

                <p className="text-sm text-text-muted mb-1">
                  Click the link in the email to activate your account.
                </p>

                <p className="text-xs text-text-subtle mb-6">
                  Link expires in{" "}
                  <span className="font-semibold text-text-muted">24 hours</span>.
                  {" "}Check your spam folder if you don't see it.
                </p>

                <button
                  onClick={handleModalClose}
                  className="w-full bg-accent-500 hover:bg-accent-600 text-white font-semibold py-3 rounded-xl shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent-500/30 focus:ring-offset-2"
                >
                  Go to sign in
                </button>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-xl bg-success-50 dark:bg-success-500/15 ring-1 ring-success-500/30 flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="w-7 h-7 text-success-600" />
                </div>
                <h3 className="text-xl font-semibold tracking-tighter-num text-text mb-2">
                  You're in!
                </h3>
                <p className="text-sm text-text-muted">
                  Your account is ready. Redirecting you now…
                </p>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
