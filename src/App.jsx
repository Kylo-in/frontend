// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./components/layouts/DashboardLayout";
import Chatbots from "./pages/dashboard/index";
import Profile from "./pages/dashboard/profile/Profile";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import VerifyEmail from "./pages/auth/VerifyEmail";
import AuthLayout from "./components/layouts/AuthLayout";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";

// === Chatbot Creation Flow ===
import CreateChatbotLayout from "./components/layouts/CreateChatbotLayout";
import Step1Website from "./pages/dashboard/create-chatbot/step1/Step1Website";
import Step2Customize from "./pages/dashboard/create-chatbot/step2/Step2Customize";
import Step3EmbedWidget from "./pages/dashboard/create-chatbot/step3/Step3EmbedWidget";

function CatchAllRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-gray-600">
        Loading...
      </div>
    );
  }

  return <Navigate to={user ? "/chatbots" : "/login"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public auth routes */}
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/signin" element={<Navigate to="/login" replace />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
            </Route>
            
          </Route>

          {/* Protected dashboard routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardLayout />}>
              <Route index element={<Navigate to="chatbots" replace />} />

              <Route path="profile" element={<Profile />} />

              {/* Dashboard main pages */}
              <Route path="chatbots" element={<Chatbots />} />

              {/* === Create Chatbot Flow (generic, no chatbotId yet) === */}
              <Route path="create-chatbot" element={<CreateChatbotLayout />}>
                {/* Step 1: Website / training source */}
                <Route path="website" element={<Step1Website />} />
                {/* Step 2: Customize widget look & feel */}
                <Route path="customize" element={<Step2Customize />} />
                {/* Step 3: Embed widget code */}
                <Route path="embed" element={<Step3EmbedWidget />} />
                {/* default redirect to step 1 */}
                <Route index element={<Navigate to="website" replace />} />
              </Route>

              {/* === Edit Existing Chatbot Flow === */}
              <Route path="chatbots/:chatbotId" element={<CreateChatbotLayout />}>
                {/* Keep "train" for existing bots, mapped to same Step1Website */}
                <Route path="train" element={<Step1Website />} />
                <Route path="customize" element={<Step2Customize />} />
                <Route path="embed" element={<Step3EmbedWidget />} />
                {/* default redirect to train step */}
                <Route index element={<Navigate to="train" replace />} />
              </Route>
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<CatchAllRedirect />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
