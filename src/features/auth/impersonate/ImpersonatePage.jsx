// src/features/auth/impersonate/ImpersonatePage.jsx
// Consumes the one-time token minted by the Django admin "Open in app" link
// (see backend apps/users/admin.py) and logs the browser in as that user.
// Mounted standalone at /impersonate — outside the public/protected guards —
// so it works whether or not someone is already signed in.

import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import kyloAPI from "../../../services/apiClient";
import { useAuth } from "../../../context/AuthContext";

export default function ImpersonatePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState(null);
  const ran = useRef(false); // StrictMode double-mount guard — token is single-use

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const token = params.get("token");
    if (!token) {
      setError("Missing impersonation token.");
      return;
    }

    (async () => {
      try {
        const { data } = await kyloAPI.post("/auth/impersonate/", { token });
        await login(data.tokens);
        navigate("/", { replace: true });
      } catch (err) {
        setError(
          err?.response?.data?.detail ||
            "Impersonation failed. The link may have expired — generate a new one from the admin panel."
        );
      }
    })();
  }, [params, login, navigate]);

  return (
    <div className="w-full h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-md px-6">
        {error ? (
          <p className="text-red-600 text-sm">{error}</p>
        ) : (
          <>
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent mb-4" />
            <p className="text-gray-600 text-sm">Signing in as user…</p>
          </>
        )}
      </div>
    </div>
  );
}
