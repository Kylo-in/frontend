import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./components/layouts/DashboardLayout";
import Chatbots from "./pages/dashboard/index";
import Profile from "./pages/dashboard/profile/Profile";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import AuthLayout from "./components/layouts/AuthLayout";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";
import ChatbotExistsRoute from "./routes/ChatbotExistsRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";

// === Chatbot Creation Flow ===
import CreateChatbotLayout from "./components/layouts/CreateChatbotLayout";
import Step2Documents from "./pages/dashboard/chatbot/Step2Documents";
import Step1Website from "./pages/dashboard/chatbot/Step1Website";
import Step3Customize from "./pages/dashboard/chatbot/Step3Customize";
import CrawlingProgress from "./pages/dashboard/chatbot/CrawlingProgress";

// === Catch-All Redirect Logic ===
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

// === Main App ===
export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* === Public (Auth) Routes === */}
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              {/* Redirect old /signin to /login */}
              <Route path="/signin" element={<Navigate to="/login" replace />} />
            </Route>
          </Route>

          {/* === Protected (Dashboard) Routes === */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardLayout />}>
              {/* Redirect "/" to "/chatbots" */}
              <Route index element={<Navigate to="chatbots" replace />} />

              {/* Dashboard main pages */}
              <Route path="chatbots" element={<Chatbots />} />

              {/* === Crawling Progress Page === */}
              <Route
                path="chatbots/:chatbotId/crawling/:sourceId"
                element={<CrawlingProgress />}
              />

              {/* === Create Chatbot Flow === */}
              <Route path="chatbots/:chatbotId" element={<ChatbotExistsRoute />}>
                <Route element={<CreateChatbotLayout />}>
                  <Route path="website" element={<Step1Website />} />
                  <Route path="upload" element={<Step2Documents />} />
                  <Route path="customize" element={<Step3Customize />} />
                  {/* Default redirect for chatbot creation flow */}
                  <Route index element={<Navigate to="website" replace />} />
                </Route>
              </Route>

              {/* Profile page */}
              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>

          {/* === Catch-All Redirect === */}
          <Route path="*" element={<CatchAllRedirect />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
