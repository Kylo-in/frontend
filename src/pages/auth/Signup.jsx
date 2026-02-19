import React, { useState, useCallback } from "react";
import ReactDOM from "react-dom";
import {
  Mail,
  Lock,
  User,
  AlertCircle,
  CheckCircle,
  Loader,
  ArrowRight,
  X,
} from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import kyloAPI from "../../api/axiosClient";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Signup() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [signupMethod, setSignupMethod] = useState("email"); // "email" | "google"

  // ✅ Validate inputs
  const validate = useCallback(() => {
    const newErrors = {};
    if (!formData.full_name.trim()) newErrors.full_name = "Full name is required";
    if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/))
      newErrors.email = "Enter a valid email address";
    if (formData.password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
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

  // -------------------------
  // 📧 Email/Password Signup
  // -------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ full_name: true, email: true, password: true });
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const res = await kyloAPI.post("/auth/signup/", formData);
      if (res.status === 201 || res.status === 200) {
        setSignupMethod("email");
        setSuccess(true);
        // No auto-redirect — user must verify email first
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

  // -------------------------
  // 🌐 Google Signup (ID Token)
  // -------------------------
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
          window.location.href = isNewUser ? "/onboarding" : "/chatbots";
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
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-white/90 backdrop-blur-xl border border-gray-200/50 rounded-2xl shadow-2xl p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Create Account</h1>
            <p className="text-gray-600 text-sm">
              Join Kylo and start building your intelligent chatbot
            </p>
          </div>

          {/* API Error */}
          {errors.api && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 leading-relaxed">{errors.api}</p>
            </div>
          )}

          {/* Form Fields */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="full_name"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                Full Name
              </label>
              <div
                className={`flex items-center bg-gray-50 border-2 rounded-lg shadow-sm transition-all duration-200 ${
                  errors.full_name && touched.full_name
                    ? "border-red-400 bg-red-50/50 ring-2 ring-red-200"
                    : "border-gray-200 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-200"
                }`}
              >
                <User className="ml-3 h-4 w-4 text-gray-400" />
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={formData.full_name}
                  onChange={handleChange}
                  onBlur={() => handleBlur("full_name")}
                  placeholder="Jane Doe"
                  className="flex-grow px-3 py-2.5 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  disabled={loading}
                />
              </div>
              {errors.full_name && touched.full_name && (
                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.full_name}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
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
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                Password
              </label>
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
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={() => handleBlur("password")}
                  placeholder="Enter a secure password"
                  className="flex-grow px-3 py-2.5 text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  disabled={loading}
                />
              </div>
              {errors.password && touched.password && (
                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors.password}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3.5 sm:py-4 rounded-xl shadow-lg hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/50 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 mt-6 hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Sign Up</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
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
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              useOneTap={false}
              auto_select={false}
              ux_mode="popup"
              size="large"
              shape="pill"
              text="signup_with"
            />
          </div>

          <p className="text-center text-sm sm:text-base text-gray-600 mt-8">
            Already have an account?{" "}
            <a
              href="/login"
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Sign in
            </a>
          </p>
        </div>
      </div>

      {/* ---- SUCCESS MODAL (rendered via portal to sit above navbar) ---- */}
      {success && ReactDOM.createPortal(
        <div
          className="fixed top-0 left-0 right-0 bottom-0 flex items-center justify-center backdrop-blur-sm"
          style={{ zIndex: 9999, backgroundColor: "rgba(0,0,0,0.80)" }}
          onClick={(e) => e.target === e.currentTarget && handleModalClose()}
        >
          <style>{`
            @keyframes slideUpModal {
              from { opacity: 0; transform: translateY(20px) scale(0.96); }
              to   { opacity: 1; transform: translateY(0) scale(1); }
            }
          `}</style>

          <div
            className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 text-center relative shadow-2xl"
            style={{ animation: "slideUpModal 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}
          >
            {/* Close button — email signup only */}
            {signupMethod === "email" && (
              <button
                onClick={handleModalClose}
                className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {signupMethod === "email" ? (
              <>
                {/* Icon */}
                <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-5">
                  <Mail className="w-7 h-7 text-blue-600" />
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">Check your inbox</h3>

                <p className="text-sm text-gray-500 mb-3">
                  We've sent a verification link to
                </p>

                {/* Email pill */}
                <span className="inline-block bg-blue-50 text-blue-700 text-sm font-semibold px-4 py-1.5 rounded-full mb-4">
                  {formData.email}
                </span>

                <p className="text-sm text-gray-500 mb-1">
                  Click the link in the email to activate your account.
                </p>

                <p className="text-xs text-gray-400 mb-7">
                  Link expires in{" "}
                  <span className="font-semibold text-gray-500">24 hours</span>.
                  {" "}Check your spam folder if you don't see it.
                </p>

                <button
                  onClick={handleModalClose}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-xl shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-500/50"
                >
                  Go to Sign In
                </button>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="w-7 h-7 text-green-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">You're in!</h3>
                <p className="text-sm text-gray-500">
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