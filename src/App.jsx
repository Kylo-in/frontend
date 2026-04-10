// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout    from "./components/layouts/DashboardLayout";
import CreateChatbotLayout from "./components/layouts/CreateChatbotLayout";
import Chatbots           from "./pages/dashboard/index";
import Profile            from "./pages/dashboard/profile/index";
import Login              from "./pages/auth/Login";
import Signup             from "./pages/auth/Signup";
import VerifyEmail        from "./pages/auth/VerifyEmail";
import AuthLayout         from "./components/layouts/AuthLayout";
import ProtectedRoute     from "./routes/ProtectedRoute";
import PublicRoute        from "./routes/PublicRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";

// === Wizard steps ===
import Step1Identity    from "./pages/dashboard/create-chatbot/step1/Step1Identity";
import Step2Website     from "./pages/dashboard/create-chatbot/step2/Step2Website";
import Step3Customize   from "./pages/dashboard/create-chatbot/step3/Step3Customize";
import Step4EmbedWidget from "./pages/dashboard/create-chatbot/step4/Step4EmbedWidget";

function CatchAllRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center text-gray-600">Loading...</div>;
  return <Navigate to={user ? "/chatbots" : "/login"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>

          {/* ── Public ── */}
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login"        element={<Login />} />
              <Route path="/signup"       element={<Signup />} />
              <Route path="/signin"       element={<Navigate to="/login" replace />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
            </Route>
          </Route>

          {/* ── Protected ── */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardLayout />}>
              <Route index element={<Navigate to="chatbots" replace />} />
              <Route path="profile"  element={<Profile />} />
              <Route path="chatbots" element={<Chatbots />} />

              {/* ── NEW chatbot wizard (no chatbotId yet) ── */}
              <Route path="create-chatbot" element={<CreateChatbotLayout />}>
                <Route index              element={<Navigate to="identity" replace />} />
                <Route path="identity"    element={<Step1Identity />} />
                <Route path="website"     element={<Step2Website />} />
                <Route path="customize"   element={<Step3Customize />} />
                <Route path="embed"       element={<Step4EmbedWidget />} />
              </Route>

              {/* ── EDIT existing chatbot ── */}
              <Route path="chatbots/:chatbotId" element={<CreateChatbotLayout />}>
                <Route index              element={<Navigate to="identity" replace />} />
                <Route path="identity"    element={<Step1Identity />} />
                <Route path="train"       element={<Step2Website />} />  {/* "train" = Knowledge step for existing bots */}
                <Route path="customize"   element={<Step3Customize />} />
                <Route path="embed"       element={<Step4EmbedWidget />} />
              </Route>

            </Route>
          </Route>

          <Route path="*" element={<CatchAllRedirect />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}