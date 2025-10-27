import React, { useState, useCallback } from "react";
import {
  Mail,
  Lock,
  AlertCircle,
  CheckCircle,
  Loader,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import kyloAPI from "../../api/axiosClient";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login } = useAuth();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // -------------------------
  // 🔍 Validation
  // -------------------------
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

  // -------------------------
  // ✍️ Input Handlers
  // -------------------------
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validate();
  };

  // -------------------------
  // 🔐 Email/Password Login
  // -------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });

    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const response = await kyloAPI.post("/auth/login/", formData);
      if (response.status === 200) {
        const { access, refresh } = response.data.tokens;
        await login({ access, refresh });

        setSuccess(true);
        setTimeout(() => {
          window.location.href = "/chatbots";
        }, 1200);
      }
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

  // -------------------------
  // 🌐 Google Login (ID Token)
  // -------------------------
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      const id_token = credentialResponse?.credential;
      if (!id_token) throw new Error("No Google ID token received");

      const res = await kyloAPI.post("/auth/google/login/", { id_token });
      if (res.data?.tokens) {
        await login(res.data.tokens);

        const isNewUser = res.data.user?.is_new;
        setSuccess(true);

        setTimeout(() => {
          window.location.href = isNewUser ? "/onboarding" : "/chatbots";
        }, 1200);
      }
    } catch (error) {
      console.error("Google login failed:", error.response?.data || error);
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

  // -------------------------
  // 🧱 UI
  // -------------------------
  return (
    <>
      <div className="relative w-full max-w-sm mx-auto"> {/* 🔹 smaller card */}
        <div className="bg-white/90 backdrop-blur-xl border border-gray-200/50 rounded-xl shadow-xl p-5 sm:p-6"> {/* 🔹 reduced padding & shadow */}
          {/* Header */}
          <div className="text-center mb-5">
            <h1 className="text-xl font-bold text-gray-900 mb-1">Welcome Back</h1> {/* 🔹 smaller font */}
            <p className="text-gray-600 text-xs sm:text-sm">
              Sign in to continue to your dashboard
            </p>
          </div>

          {/* API Error */}
          {errors.api && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 leading-relaxed">{errors.api}</p>
            </div>
          )}

          {/* Email/Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <div
                className={`flex items-center bg-gray-50 border-2 rounded-lg shadow-sm transition-all duration-200 ${
                  errors.email && touched.email
                    ? "border-red-400 bg-red-50/50 ring-2 ring-red-200"
                    : "border-gray-200 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-200"
                }`}
              >
                <Mail className="ml-3 h-4 w-4 text-gray-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={() => handleBlur("email")}
                  placeholder="you@example.com"
                  className="flex-grow px-3 py-2 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  disabled={loading}
                />
              </div>
              {errors.email && touched.email && (
                <p className="text-red-600 text-xs mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <a
                  href="/forgot-password"
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium hover:underline"
                >
                  Forgot?
                </a>
              </div>
              <div
                className={`flex items-center bg-gray-50 border-2 rounded-lg shadow-sm transition-all duration-200 ${
                  errors.password && touched.password
                    ? "border-red-400 bg-red-50/50 ring-2 ring-red-200"
                    : "border-gray-200 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-200"
                }`}
              >
                <Lock className="ml-3 h-4 w-4 text-gray-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={() => handleBlur("password")}
                  placeholder="Enter your password"
                  className="flex-grow px-3 py-2 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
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
                <p className="text-red-600 text-xs mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.password}
                </p>
              )}
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-500/40 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 mt-5 hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-3 bg-white text-gray-500 font-medium">
                or continue with
              </span>
            </div>
          </div>

          {/* Google Sign-In */}
          <div className="flex justify-center relative w-full">
            {/* Google OAuth button */}
            <div className="scale-125 sm:scale-110 md:scale-125 transform opacity-0">
              {/* Hide default Google label via opacity */}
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

            {/* Custom overlay label */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="flex items-center justify-center gap-2 bg-white border border-gray-300 rounded-full px-6 py-2.5 shadow-sm hover:shadow-md transition-all duration-200">
                <img
                  src="https://www.svgrepo.com/show/475656/google-color.svg"
                  alt="Google icon"
                  className="w-5 h-5"
                />
                <span className="text-sm sm:text-base font-medium text-gray-700">
                  Continue with Google
                </span>
              </div>
            </div>
          </div>

          {/* Signup Link */}
          <p className="text-center text-sm text-gray-600 mt-6">
            Don't have an account?{" "}
            <a
              href="/signup"
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Sign up for free
            </a>
          </p>
        </div>
      </div>

      {/* ✅ Success Overlay */}
      {success && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
          <div className="bg-white rounded-2xl p-6 text-center shadow-2xl max-w-xs mx-4">
            <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-gray-900 mb-1">Success!</h3>
            <p className="text-sm text-gray-600">
              Redirecting to your dashboard...
            </p>
          </div>
        </div>
      )}
    </>
  );
}
