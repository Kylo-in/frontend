import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./components/layouts/DashboardLayout";
import Chatbots from "./pages/dashboard/index";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import AuthLayout from "./components/layouts/AuthLayout";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";

function CatchAllRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-gray-600">
        Loading...
      </div>
    );
  }

  // If user is logged in → go to dashboard
  // Else → go to login
  return <Navigate to={user ? "/chatbots" : "/login"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public (Auth) Routes */}
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/signin" element={<Navigate to="/login" replace />} />
            </Route>
          </Route>

          {/* Protected (Dashboard) Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/chatbots" element={<DashboardLayout />}>
              <Route index element={<Chatbots />} />
            </Route>
          </Route>

          {/* Catch-All Redirect */}
          <Route path="*" element={<CatchAllRedirect />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
