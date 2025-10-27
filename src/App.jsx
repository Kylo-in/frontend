import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./components/layouts/DashboardLayout";
import Chatbots from "./pages/dashboard/index";
import Profile from "./pages/dashboard/profile/Profile";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import AuthLayout from "./components/layouts/AuthLayout";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";

// === Chatbot Creation Flow ===
import CreateChatbotLayout from "./components/layouts/CreateChatbotLayout";
import Step1Website from "./pages/dashboard/create-chatbot/Step1Website";
import Step2Documents from "./pages/dashboard/create-chatbot/Step2Documents";
import Step3Customize from "./pages/dashboard/create-chatbot/Step3Customize";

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
          {/* === Public (Auth) Routes === */}
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/signin" element={<Navigate to="/login" replace />} />
            </Route>
          </Route>

          {/* === Protected (Dashboard) Routes === */}
          <Route element={<ProtectedRoute />}>
            {/* === Dashboard Layout (with Sidebar & Navbar) === */}
            <Route path="/" element={<DashboardLayout />}>
              {/* Dashboard main pages */}
              <Route path="chatbots" element={<Chatbots />} />

              {/* === Create Chatbot Flow inside Dashboard Layout === */}
              <Route path="create-chatbot" element={<CreateChatbotLayout />}>
                <Route path="website" element={<Step1Website />} />
                <Route path="upload" element={<Step2Documents />} />
                <Route path="customize" element={<Step3Customize />} />
                {/* Default redirect to Step 1 */}
                <Route index element={<Navigate to="website" replace />} />
              </Route>
              {/* Profile main pages */}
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
