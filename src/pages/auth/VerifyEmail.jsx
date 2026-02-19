import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CheckCircle, XCircle, Loader, Mail } from "lucide-react";
import kyloAPI from "../../api/axiosClient";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading"); // loading | success | error
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("No verification token found in the link.");
      return;
    }

    kyloAPI
      .post("/auth/verify-email/", { token })
      .then(() => {
        setStatus("success");
        setTimeout(() => navigate("/login"), 2500);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(
          err.response?.data?.detail || "Invalid or expired verification link."
        );
      });
  }, []);

  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="bg-white/90 backdrop-blur-xl border border-gray-200/50 rounded-2xl shadow-2xl p-8 text-center">

        {status === "loading" && (
          <>
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-5">
              <Loader className="w-7 h-7 text-blue-600 animate-spin" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Verifying your email</h2>
            <p className="text-sm text-gray-500">Please wait a moment...</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-7 h-7 text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Email Verified!</h2>
            <p className="text-sm text-gray-500 mb-6">
              Your account is now active. Redirecting you to login...
            </p>
            {/* Progress bar */}
            <div className="w-full bg-gray-100 rounded-full h-1 overflow-hidden">
              <div
                className="h-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                style={{ animation: "progress 2.5s linear forwards" }}
              />
            </div>
            <style>{`
              @keyframes progress {
                from { width: 0%; }
                to   { width: 100%; }
              }
            `}</style>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
              <XCircle className="w-7 h-7 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Verification Failed</h2>
            <p className="text-sm text-gray-500 mb-6">{message}</p>
            <button
              onClick={() => navigate("/login")}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-xl shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-500/50"
            >
              Go to Login
            </button>
          </>
        )}

      </div>
    </div>
  );
}