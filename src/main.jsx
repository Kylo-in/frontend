// src/main.jsx
import React from "react";
import { createRoot } from "react-dom/client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import App from "./App.jsx";
import "./index.css";
import "./styles/kylo.css";

// Google OAuth client ID is a public identifier but is environment-specific
// (separate dev/prod OAuth clients), so it comes from env — never hardcoded.
// Set VITE_GOOGLE_CLIENT_ID in your .env (see .env.example).
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
if (!GOOGLE_CLIENT_ID && import.meta.env.DEV) {
  console.warn("VITE_GOOGLE_CLIENT_ID is not set — Google sign-in will be disabled.");
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <App />
    </GoogleOAuthProvider>
  </React.StrictMode>
);