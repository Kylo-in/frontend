// src/pages/auth/Login.jsx// src/pages/auth/Login.jsx

import React, { useState, useCallback } from "react";
import {
  Mail, Lock, AlertCircle, CheckCircle,
  Loader, Eye, EyeOff, ArrowRight, Shield,
} from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import kyloAPI from "../../api/axiosClient";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData]       = useState({ email: "", password: "" });
  const [errors, setErrors]           = useState({});
  const [touched, setTouched]         = useState({});
  const [loading, setLoading]         = useState(false);
  const [success, setSuccess]         = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ── 2FA state ──────────────────────────────────────────────────────────────
  const [twoFAEmail, setTwoFAEmail]   = useState(null);
  const [otp, setOtp]                 = useState("");
  const [otpError, setOtpError]       = useState("");
  const [otpLoading, setOtpLoading]   = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const validate = useCallback(() => {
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
  }, [formData]);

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
      const response = await kyloAPI.post("/auth/login/", formData);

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
      await kyloAPI.post("/auth/login/", formData); // triggers new OTP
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
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-white/90 backdrop-blur-xl border border-gray-200/50 rounded-2xl shadow-2xl p-6 sm:p-8">
          
          {/* Header */}
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-6 h-6 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">
              Check your email
            </h1>
            <p className="text-gray-500 text-sm">
              We sent a 6-digit code to
            </p>
            <p className="text-blue-600 font-semibold text-sm mt-0.5">
              {twoFAEmail}
            </p>
            <p className="text-gray-400 text-xs mt-1">Expires in 15 minutes</p>
          </div>

          {/* OTP Form */}
          <form onSubmit={handleOTPSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Verification Code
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
                className={`w-full text-center text-3xl font-mono tracking-[0.5em] border-2 rounded-xl px-4 py-4
                  focus:outline-none transition-all duration-200
                  ${otpError
                    ? "border-red-400 bg-red-50 focus:border-red-400"
                    : "border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  }`}
              />
              {otpError && (
                <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  {otpError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={otpLoading || otp.length !== 6}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3.5 rounded-xl shadow-lg hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/50 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              {otpLoading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Verify & Sign In</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Resend + Back */}
          <div className="mt-5 text-center space-y-2">
            <p className="text-sm text-gray-500">
              Didn't receive the code?{" "}
              <button
                onClick={handleResendOTP}
                disabled={resendCooldown > 0}
                className="font-semibold text-blue-600 hover:text-blue-700 hover:underline disabled:text-gray-400 disabled:no-underline transition-colors"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend"}
              </button>
            </p>
            <button
              onClick={() => { setTwoFAEmail(null); setOtp(""); setOtpError(""); }}
              className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
            >
              ← Back to login
            </button>
          </div>
        </div>

        {success && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
            <div className="bg-white rounded-2xl p-6 text-center shadow-2xl max-w-xs mx-4">
              <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">Verified!</h3>
              <p className="text-sm text-gray-600">Redirecting to your dashboard...</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Normal Login Screen ────────────────────────────────────────────────────
  return (
    <>
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-white/90 backdrop-blur-xl border border-gray-200/50 rounded-2xl shadow-2xl p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Welcome Back</h1>
            <p className="text-gray-600 text-sm">Sign in to continue to your dashboard</p>
          </div>

          {errors.api && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 leading-relaxed">{errors.api}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address
              </label>
              <div className={`flex items-center bg-gray-50 border-2 rounded-lg shadow-sm transition-all duration-200 ${
                errors.email && touched.email
                  ? "border-red-400 bg-red-50/50 ring-2 ring-red-200"
                  : "border-gray-200 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-200"
              }`}>
                <Mail className="ml-3 h-4 w-4 text-gray-400" />
                <input
                  id="email" name="email" type="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={() => handleBlur("email")}
                  placeholder="you@example.com"
                  className="flex-grow px-3 py-2.5 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  disabled={loading}
                />
              </div>
              {errors.email && touched.email && (
                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <a href="/forgot-password" className="text-xs text-blue-600 hover:text-blue-700 font-medium hover:underline">
                  Forgot?
                </a>
              </div>
              <div className={`flex items-center bg-gray-50 border-2 rounded-lg shadow-sm transition-all duration-200 ${
                errors.password && touched.password
                  ? "border-red-400 bg-red-50/50 ring-2 ring-red-200"
                  : "border-gray-200 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-200"
              }`}>
                <Lock className="ml-3 h-4 w-4 text-gray-400" />
                <input
                  id="password" name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={() => handleBlur("password")}
                  placeholder="Enter your password"
                  className="flex-grow px-3 py-2.5 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="mr-3 text-gray-400 hover:text-gray-600 focus:outline-none"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && touched.password && (
                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3.5 sm:py-4 rounded-xl shadow-lg hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/50 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 mt-6 hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? (
                <><Loader className="w-5 h-5 animate-spin" /><span>Signing in...</span></>
              ) : (
                <><span>Sign In</span><ArrowRight className="w-5 h-5" /></>
              )}
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-3 bg-white text-gray-500 font-medium">or continue with</span>
            </div>
          </div>

          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              useOneTap={false}
              auto_select={false}
              ux_mode="popup"
              size="large"
              shape="pill"
            />
          </div>

          <p className="text-center text-sm sm:text-base text-gray-600 mt-8">
            Don't have an account?{" "}
            <a href="/signup" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline">
              Sign up for free
            </a>
          </p>
        </div>
      </div>

      {success && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
          <div className="bg-white rounded-2xl p-6 text-center shadow-2xl max-w-xs mx-4">
            <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-gray-900 mb-1">Success!</h3>
            <p className="text-sm text-gray-600">Redirecting to your dashboard...</p>
          </div>
        </div>
      )}
    </>
  );
}