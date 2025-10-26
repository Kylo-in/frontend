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
import kyloAPI from "../../api/axiosClient";


export default function Login() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const newErrors = {};
    if (field === "email") {
      if (!formData.email.trim()) {
        newErrors.email = "Email address is required";
      } else if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
        newErrors.email = "Please enter a valid email address";
      }
    } else if (field === "password") {
      if (!formData.password) {
        newErrors.password = "Password is required";
      } else if (formData.password.length < 6) {
        newErrors.password = "Password must be at least 6 characters";
      }
    }
    setErrors((prev) => ({ ...prev, ...newErrors }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      // ✅ Use kyloAPI for real login call
      const response = await kyloAPI.post("/auth/login/", formData);

      if (response.status === 200) {
        const { access, refresh } = response.data.tokens;
        localStorage.setItem("access", access);
        localStorage.setItem("refresh", refresh);

        setSuccess(true);
        setTimeout(() => {
          window.location.href = "/dashboard"; // or use navigate("/dashboard") if you have React Router
        }, 1200);
      }
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        "Invalid credentials. Please check your email or password.";
      setErrors({ api: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-white/90 backdrop-blur-xl border border-gray-200/50 rounded-2xl shadow-2xl p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">
              Welcome Back
            </h1>
            <p className="text-gray-600 text-sm">
              Sign in to continue to your dashboard
            </p>
          </div>

          {errors.api && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 leading-relaxed">{errors.api}</p>
            </div>
          )}

          <div className="space-y-4">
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
                  id="password"
                  name="password"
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
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3.5 sm:py-4 rounded-xl shadow-lg hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/50 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 mt-6 hover:scale-[1.02] active:scale-[0.98]"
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
          </div>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-3 bg-white text-gray-500 font-medium">or continue with</span>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-300 text-gray-700 font-semibold py-3 sm:py-3.5 rounded-xl shadow-sm hover:shadow-md hover:border-gray-400 disabled:opacity-60 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
            <span>Google</span>
          </button>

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