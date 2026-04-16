import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { authService } from "@/shared/services/api.service";
import {
  getOnboardingStatus,
  setOnboardingStatus,
} from "@/shared/utils/storage.utils";
import { waitForAuthSync } from "@/shared/lib/utils/auth-sync.lib";
import { useAuthStore } from "@/web/stores/authStore";

interface ProtectedRouteProps {
  children: React.ReactElement;
}

/**
 * ProtectedRoute - Ensures user has completed onboarding before accessing protected pages
 *
 * Flow:
 * 1. Check cached onboarding status first
 *    - If cached AND hasOnboardingData === true → use cache (fast path)
 *    - If cached AND hasOnboardingData === false → invalidate cache, fetch fresh from API
 *    - If no cache → fetch fresh from API
 * 2. Check if user is logged in
 * 3. Check onboarding status via API with skipCache=true (get fresh data)
 * 4. Redirect to /onboarding if not completed
 * 5. Allow access if onboarding is complete
 *
 * This ensures users who completed onboarding on extension/other devices
 * get the latest status when they reload the website.
 */
const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const [isChecking, setIsChecking] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const location = useLocation();

  useEffect(() => {
    checkOnboardingStatusWithCache();
  }, []);

  const checkOnboardingStatusWithCache = async () => {
    try {
      // First, check cached onboarding status
      const cachedStatus = await getOnboardingStatus();

      // If cached status shows onboarding is COMPLETE, use it (fast path)
      if (cachedStatus && cachedStatus.hasOnboardingData === true) {
        console.log(
          "🔒 ProtectedRoute: Using cached onboarding status (completed):",
          cachedStatus,
        );
        setHasCompletedOnboarding(true);
        setIsChecking(false);
        return;
      }

      // If cached status shows onboarding is INCOMPLETE or no cache exists,
      // invalidate cache and fetch fresh data from API
      if (cachedStatus && cachedStatus.hasOnboardingData === false) {
        console.log(
          "🔒 ProtectedRoute: Cached status shows incomplete onboarding, invalidating cache and fetching fresh data...",
        );
        await setOnboardingStatus(null);
      } else {
        console.log(
          "🔒 ProtectedRoute: No cache found, fetching fresh data from API...",
        );
      }

      // Wait for auth sync to complete before making API calls
      console.log("🔒 ProtectedRoute: Waiting for auth sync...");
      const syncResult = await waitForAuthSync();
      console.log("🔒 ProtectedRoute: Auth sync complete", { syncResult });

      // Debug: Check what's in localStorage after sync
      const localStorageToken = localStorage.getItem("TOKEN_CONTEXT");
      const localStorageUser = localStorage.getItem("user");
      console.log("🔒 ProtectedRoute: localStorage after sync:", {
        hasToken: !!localStorageToken,
        hasUser: !!localStorageUser,
        userPreview: localStorageUser?.substring(0, 100),
      });

      await useAuthStore.getState().hydrateFromStorage();
      const loggedIn = useAuthStore.getState().loggedIn;
      if (!loggedIn) {
        console.log(
          "⚠️ User not logged in, allowing access (login page will handle)",
        );
        setIsChecking(false);
        setHasCompletedOnboarding(true); // Allow non-logged-in users to access public pages
        return;
      }

      // Check onboarding status with skipCache=true to get fresh data from API
      const onboardingStatus = await authService.checkOnboardingStatus(
        undefined,
        true,
      );
      console.log("🔒 ProtectedRoute check (fresh from API):", {
        hasName: onboardingStatus.hasName,
        hasOnboardingData: onboardingStatus.hasOnboardingData,
        currentPath: location.pathname,
      });

      // User has completed onboarding if they have onboarding data
      const completed = onboardingStatus.hasOnboardingData === true;
      setHasCompletedOnboarding(completed);

      if (!completed) {
        console.log("⛔ Onboarding incomplete, user will be redirected");
      }
    } catch (error) {
      console.error("❌ Error checking onboarding status:", error);
      // On error, assume onboarding not complete to be safe
      setHasCompletedOnboarding(false);
    } finally {
      setIsChecking(false);
    }
  };

  // Show loading while checking
  if (isChecking) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-white">Checking access...</div>
      </div>
    );
  }

  // Redirect to onboarding if not completed
  if (!hasCompletedOnboarding) {
    console.log("🚀 Redirecting to /onboarding");
    return <Navigate to="/onboarding" replace />;
  }

  // Allow access
  return children;
};

export default ProtectedRoute;
