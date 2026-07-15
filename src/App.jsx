// src/App.jsx
// Route tree only. UI lives under src/features/*.
//
// All route components are lazy-loaded so each feature ships as its own chunk
// and the initial bundle stays small (style guide §2: route registration here,
// no UI rendering).

import { lazy, Suspense, useContext } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, Outlet } from "react-router-dom";

import DashboardLayout     from "./features/layout/DashboardLayout";
import CreateChatbotLayout, { ChatbotContext } from "./features/layout/CreateChatbotLayout";
import AuthLayout          from "./features/layout/AuthLayout";
import ProtectedRoute      from "./routes/ProtectedRoute";
import PublicRoute         from "./routes/PublicRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NavigationGuardProvider } from "./context/NavigationGuardContext";
import ErrorBoundary       from "./components/errors/ErrorBoundary";
import FeatureGate          from "./components/common/FeatureGate";

// ── Lazy-loaded feature pages ─────────────────────────────────
const Login           = lazy(() => import("./features/auth/login/LoginPage"));
const Signup          = lazy(() => import("./features/auth/signup/SignupPage"));
const VerifyEmail     = lazy(() => import("./features/auth/verifyemail/VerifyEmailPage"));
const ForgotPassword  = lazy(() => import("./features/auth/forgotpassword/ForgotPasswordPage"));
const ResetPassword   = lazy(() => import("./features/auth/resetpassword/ResetPasswordPage"));
const Chatbots      = lazy(() => import("./features/chatbots/list/ChatbotsPage"));
const Profile       = lazy(() => import("./features/profile/ProfilePage"));
const Conversations = lazy(() => import("./features/conversations/ConversationsPage"));
const Leads         = lazy(() => import("./features/leads/LeadsPage"));
const Analytics     = lazy(() => import("./features/analytics/AnalyticsPage"));
const Team          = lazy(() => import("./features/team/TeamPage"));
const Catalog       = lazy(() => import("./features/catalog/CatalogPage"));
const Library       = lazy(() => import("./features/library/LibraryPage"));
const Integrations  = lazy(() => import("./features/integrations/IntegrationsPage"));
const Sources       = lazy(() => import("./features/sources/SourcesPage"));
const AcceptInvite  = lazy(() => import("./features/invite/AcceptInvitePage"));
const Impersonate   = lazy(() => import("./features/auth/impersonate/ImpersonatePage"));
// ── Lazy-loaded chatbot wizard steps ──────────────────────────
const Step1Identity    = lazy(() => import("./features/chatbots/create/step1/Step1Identity"));
const Step2Website     = lazy(() => import("./features/chatbots/create/step2/Step2Website"));
const Step3Customize   = lazy(() => import("./features/chatbots/create/step3/Step3Customize"));
const Step4EmbedWidget = lazy(() => import("./features/chatbots/create/step4/Step4EmbedWidget"));
const Overview        = lazy(() => import("./features/chatbots/create/overview/Overview"));
const FlowBuilder     = lazy(() => import("./features/chatbots/create/flows/FlowBuilder"));
const SkillsTab       = lazy(() => import("./features/chatbots/create/skills/SkillsTab"));
const BehaviorTab     = lazy(() => import("./features/chatbots/create/behavior/BehaviorTab"));
const Onboarding      = lazy(() => import("./features/onboarding/OnboardingPage"));

// ── Shared route helpers ──────────────────────────────────────
function FullScreenLoader() {
  return (
    <div className="flex h-screen items-center justify-center text-gray-600 text-sm">
      Loading…
    </div>
  );
}

function EditIndexRedirect() {
  // Index landing target inside the edit shell:
  //   live bot → Overview
  //   draft   → Appearance (customize) — Identity is retired.
  const ctx = useContext(ChatbotContext) || {};
  const target = ctx.isLive ? "overview" : "customize";
  return <Navigate to={target} replace />;
}

/**
 * OnboardingGate
 * --------------
 * Wraps the authenticated app shell. Any user whose profile reports
 * is_onboarded === false is bounced to /onboarding before they can reach
 * the dashboard. /onboarding itself is mounted OUTSIDE this gate (under
 * the protected route but as a sibling) so the user can actually reach
 * the flow without an infinite redirect.
 */
function OnboardingGate() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <FullScreenLoader />;
  // Treat missing field as "needs onboarding" so older users created
  // before the migration still see the flow once.
  const needsOnboarding = user && user.is_onboarded === false;
  if (needsOnboarding && pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }
  return <Outlet />;
}

/**
 * OnboardingRoute
 * ---------------
 * Guards the /onboarding flow itself. It's the mirror image of
 * OnboardingGate:
 *   • A user who has already finished (is_onboarded === true) is permanently
 *     bounced to /chatbots — the flow can never be re-entered via a bookmark,
 *     the back button, or a manual URL.
 *   • Everyone else (is_onboarded false OR the field missing, e.g. legacy
 *     accounts) is allowed in so they can complete setup.
 * Mounted OUTSIDE OnboardingGate, so not-yet-onboarded users reach it without
 * an infinite redirect.
 */
function OnboardingRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user && user.is_onboarded === true) {
    return <Navigate to="/chatbots" replace />;
  }
  return (
    <ErrorBoundary>
      <Onboarding />
    </ErrorBoundary>
  );
}

function CatchAllRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return <Navigate to={user ? "/chatbots" : "/login"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationGuardProvider>
        <Router>
          <Suspense fallback={<FullScreenLoader />}>
            <ErrorBoundary>
              <Routes>

                {/* ── Invite accept (Epic 3) ──
                    Standalone, OUTSIDE the public/protected guards so the
                    tokenised link works whether the visitor is signed in
                    (accept inline) or not (route to login/signup). */}
                <Route path="/invite" element={<AcceptInvite />} />

                {/* ── Admin impersonation ──
                    Standalone, OUTSIDE the guards: exchanges the one-time
                    token from the Django admin "Open in app" link for a
                    session as that user, replacing any current session. */}
                <Route path="/impersonate" element={<Impersonate />} />

                {/* ── Public ── */}
                <Route element={<PublicRoute />}>
                  <Route element={<AuthLayout />}>
                    <Route path="/login"            element={<Login />} />
                    <Route path="/signup"           element={<Signup />} />
                    <Route path="/signin"           element={<Navigate to="/login" replace />} />
                    <Route path="/verify-email"     element={<VerifyEmail />} />
                    <Route path="/forgot-password"  element={<ForgotPassword />} />
                    <Route path="/reset-password"   element={<ResetPassword />} />
                  </Route>
                </Route>

                {/* ── Protected ── */}
                <Route element={<ProtectedRoute />}>
                  {/* Onboarding lives OUTSIDE the dashboard shell — it's a
                      full-screen, distraction-free flow. Authenticated but
                      not-yet-onboarded users are redirected here by
                      OnboardingGate below. */}
                  <Route path="/onboarding" element={<OnboardingRoute />} />

                  {/* Everything else lives behind OnboardingGate so a user
                      who hasn't finished setup can't slip into /chatbots
                      via a bookmark or direct URL. */}
                  <Route element={<OnboardingGate />}>
                  <Route path="/" element={<DashboardLayout />}>
                    <Route index element={<Navigate to="chatbots" replace />} />
                    <Route path="profile"        element={<ErrorBoundary><Profile /></ErrorBoundary>} />
                    <Route path="team"           element={<ErrorBoundary><Team /></ErrorBoundary>} />
                    <Route path="catalog"        element={<ErrorBoundary><Catalog /></ErrorBoundary>} />
                    <Route path="library"        element={<ErrorBoundary><Library /></ErrorBoundary>} />
                    <Route path="integrations"   element={<ErrorBoundary><Integrations /></ErrorBoundary>} />
                    <Route path="chatbots"       element={<ErrorBoundary><Chatbots /></ErrorBoundary>} />
                    <Route path="conversations"  element={<ErrorBoundary><FeatureGate feature="conversations" title="Conversations is a paid feature" blurb="See and handle every visitor chat across your agents in one inbox. Upgrade to unlock the conversation inbox." perks={["Unified inbox across all agents", "Live takeover & agent replies", "Ratings and filters"]}><Conversations /></FeatureGate></ErrorBoundary>} />
                    {/* Leads — the ROI surface. Paid feature: gated like /analytics
                        and /conversations (blurred sample preview + upgrade card). */}
                    <Route path="leads"          element={<ErrorBoundary><FeatureGate feature="leads" title="Leads is a paid feature" blurb="Every contact your agents capture — across your website, Messenger and Instagram — with per-source attribution and CSV export. Upgrade to unlock leads." perks={["Unified lead capture across channels", "Per-source attribution & timeline", "Search, filter & CSV export"]}><Leads /></FeatureGate></ErrorBoundary>} />
                    <Route path="analytics"      element={<ErrorBoundary><FeatureGate feature="analytics" title="Analytics is a paid feature" blurb="Track volume, resolution rate and your top questions across every agent. Upgrade to unlock analytics." perks={["Volume & resolution trends", "Per-agent breakdown", "Top customer questions"]}><Analytics /></FeatureGate></ErrorBoundary>} />
                    {/* Global /sources is retired — knowledge is bot-scoped now.
                        Redirect to the bot list so the user can pick a bot. */}
                    <Route path="sources"        element={<Navigate to="/chatbots" replace />} />

                    {/* ── NEW chatbot wizard (no chatbotId yet) ──
                        Minimum to a live bot: Knowledge → Deploy. The
                        Identity tab was retired — bot name is editable
                        inline in the sidebar, and welcome message + brand
                        live in Appearance (post-launch). */}
                    <Route path="create-chatbot" element={<CreateChatbotLayout />}>
                      <Route index              element={<Navigate to="website" replace />} />
                      {/* Backward-compat: legacy /identity bookmarks redirect to Knowledge */}
                      <Route path="identity"    element={<Navigate to="../website" replace />} />
                      <Route path="website"     element={<ErrorBoundary><Step2Website /></ErrorBoundary>} />
                      <Route path="embed"       element={<ErrorBoundary><Step4EmbedWidget /></ErrorBoundary>} />
                    </Route>

                    {/* ── EDIT existing chatbot ──
                        Grouped IA: Agent (Behaviour) · Knowledge · Abilities
                        (Skills — soon) · Widget (Appearance, Deploy) ·
                        Advanced (Flows — soon). Routes kept stable; sidebar
                        relabels them. */}
                    <Route path="chatbots/:chatbotId" element={<CreateChatbotLayout />}>
                      <Route index              element={<EditIndexRedirect />} />
                      <Route path="overview"    element={<ErrorBoundary><Overview /></ErrorBoundary>} />
                      {/* Identity tab retired — name is editable in the
                          sidebar pencil, welcome message moved to Appearance.
                          Legacy bookmarks land on Appearance. */}
                      <Route path="identity"    element={<Navigate to="../customize" replace />} />
                      <Route path="behavior"    element={<ErrorBoundary><BehaviorTab /></ErrorBoundary>} />
                      {/* Bot-scoped Knowledge tab — replaces the old /train wizard */}
                      <Route path="sources"     element={<ErrorBoundary><Sources /></ErrorBoundary>} />
                      {/* Backward-compat: legacy /train bookmarks redirect to /sources */}
                      <Route path="train"       element={<Navigate to="../sources" replace />} />
                      {/* Skills is live. Flows is still gated — its direct URL
                          redirects to /behavior; lift it (and the `comingSoon`
                          flag in CreateChatbotLayout.jsx) once Flows ships. */}
                      <Route path="skills"      element={<ErrorBoundary><SkillsTab /></ErrorBoundary>} />
                      <Route path="flows"       element={<Navigate to="../behavior" replace />} />
                      <Route path="customize"   element={<ErrorBoundary><Step3Customize /></ErrorBoundary>} />
                      <Route path="embed"       element={<ErrorBoundary><Step4EmbedWidget /></ErrorBoundary>} />
                    </Route>

                  </Route>
                  </Route> {/* end OnboardingGate */}
                </Route>

                <Route path="*" element={<CatchAllRedirect />} />
              </Routes>
            </ErrorBoundary>
          </Suspense>
        </Router>
      </NavigationGuardProvider>
    </AuthProvider>
  );
}
