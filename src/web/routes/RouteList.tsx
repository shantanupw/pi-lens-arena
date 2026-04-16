import { Route, Navigate } from "react-router-dom";
import { Home } from "../components";
import LoginModal from "@/web/pages/login";
import Onboarding from "@/web/pages/onboarding";
import WelcomeScreen from "@/web/pages/pw-welcome";
import UserProfile from "../pages/userProfile";
import LandingPage from "@/web/pages/landing";
import WatchHistory from "@/web/pages/watchHistory";
// Import quiz and pyqs from sidepanel components (Chrome extension only)
import QuizPage from "@/extension/sidepanel/components/Quiz";
import PyqsPage from "@/extension/sidepanel/components/Pyqs";
import PyqsDetailPage from "@/extension/sidepanel/components/Pyqs/PyqsDetail";
// Practice is a shared component used by both PyQs and Quiz entry points
import PracticePage from "@/extension/sidepanel/components/Practice";
import ProtectedRoute from "./ProtectedRoute";
import AskAi from "./AskAi";
import Resources from "@/extension/sidepanel/components/Resources";
import FullVideoSummary from "@/extension/sidepanel/components/Resources/components/videoSummary/Components/FullVideoSummary";
import DeepLinkRedirect from "@/web/pages/redirect";

const RouteList = (
  <>
    {/* Public routes - no onboarding check */}
    <Route path="/" element={<LandingPage />} />
    <Route path="/landing" element={<LandingPage />} />

    {/* Deep link redirect for AppsFlyer / OneLink campaigns */}
    <Route path="/redirect" element={<DeepLinkRedirect />} />

    {/* Page mode login - full page with auto platform detection */}
    <Route
      path="/login"
      element={
        <LoginModal
          config={{
            mode: "page",
            autoDetectPlatform: true,
          }}
        />
      }
    />

    {/* Onboarding flow - no protection needed */}
    <Route path="/onboarding" element={<Onboarding />} />
    <Route path="/welcome" element={<WelcomeScreen />} />

    {/* Protected routes - require onboarding completion */}
    <Route
      path="/home"
      element={
        <ProtectedRoute>
          <Home />
        </ProtectedRoute>
      }
    />
    <Route
      path="/user-profile"
      element={
        <ProtectedRoute>
          <UserProfile />
        </ProtectedRoute>
      }
    />
    <Route
      path="/watch-history"
      element={
        <ProtectedRoute>
          <WatchHistory />
        </ProtectedRoute>
      }
    />
    <Route
      path="/quiz"
      element={
        <ProtectedRoute>
          <QuizPage />
        </ProtectedRoute>
      }
    />
    {/* Practice route for Quiz - must come through Quiz entry point with state */}
    <Route
      path="/quiz/practice"
      element={
        <ProtectedRoute>
          <PracticePage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/pyqs"
      element={
        <ProtectedRoute>
          <PyqsPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/pyqs/detail"
      element={
        <ProtectedRoute>
          <PyqsDetailPage />
        </ProtectedRoute>
      }
    />
    {/* Practice route for PYQs - must come through PyqsDetail entry point with state */}
    <Route
      path="/pyqs/practice"
      element={
        <ProtectedRoute>
          <PracticePage />
        </ProtectedRoute>
      }
    />
    {/* Direct practice access redirects to home - practice must be accessed via entry points */}
    <Route path="/practice" element={<Navigate to="/home" replace />} />
    <Route
      path="/resources"
      element={
        <ProtectedRoute>
          <Resources />
        </ProtectedRoute>
      }
    />
    <Route
      path="/ask-ai"
      element={
        <ProtectedRoute>
          <AskAi />
        </ProtectedRoute>
      }
    />
    <Route
      path="/resources/full-video-summary"
      element={<FullVideoSummary />}
    />
  </>
);

export default RouteList;
