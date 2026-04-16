import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  OnboardingProvider,
  useOnboardingContext,
} from "./context/OnboardingContext";
import { NameStep } from "./components/NameStep";
import { ClassStep } from "./components/ClassStep";
import { GoalsStep } from "./components/GoalsStep";
import {
  getUser,
  getOnboardingStatus,
  setOnboardingStatus,
} from "@/shared/utils/storage.utils";
import { useAuthStore } from "@/web/stores/authStore";
import { authService } from "@/shared/services/api.service";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

const OnboardingContent = () => {
  const { currentStep } = useOnboardingContext();

  useEffect(() => {
    trackGaEvent(GAEventName.PI_LENS_ONBOARDING_PAGE, {});
  }, []);

  switch (currentStep) {
    case 1:
      return <NameStep />;
    case 2:
      return <ClassStep />;
    case 3:
      return <GoalsStep />;
    default:
      return <NameStep />;
  }
};

const Onboarding = () => {
  const navigate = useNavigate();
  const [skipNameStep, setSkipNameStep] = useState(false);
  const [initialName, setInitialName] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initOnboarding = async () => {
      try {
        await useAuthStore.getState().hydrateFromStorage();
        const authenticated = useAuthStore.getState().loggedIn;
        if (!authenticated) {
          console.log("⚠️ User not logged in, redirecting to landing page");
          navigate("/");
          return;
        }

        // Check if onboarding is already complete
        // If cached status shows incomplete or no cache, fetch fresh from API
        const cachedStatus = await getOnboardingStatus();
        console.log("📋 Onboarding page: Cached status:", cachedStatus);

        // Invalidate cache if it shows incomplete onboarding
        if (cachedStatus && cachedStatus.hasOnboardingData === false) {
          console.log(
            "📋 Onboarding page: Cache shows incomplete, invalidating and checking API...",
          );
          await setOnboardingStatus(null);
        } else if (!cachedStatus) {
          console.log("📋 Onboarding page: No cache found, checking API...");
        } else {
          console.log(
            "📋 Onboarding page: Cache exists, checking API for latest status...",
          );
        }

        // Always check onboarding status from API (skipCache=true) to get fresh data
        const onboardingStatus = await authService.checkOnboardingStatus(
          undefined,
          true,
        );
        console.log("📋 Onboarding page: Fresh API status:", {
          hasName: onboardingStatus.hasName,
          hasOnboardingData: onboardingStatus.hasOnboardingData,
        });

        // If user has already completed onboarding, redirect to landing page
        if (onboardingStatus.hasOnboardingData === true) {
          console.log("✅ Onboarding already complete, redirecting to /");
          navigate("/", { replace: true });
          return;
        }

        // User needs to complete onboarding, continue with flow
        console.log(
          "📋 Onboarding incomplete, proceeding with onboarding flow",
        );

        // Get user data to verify if they actually have a name
        const user = await getUser();
        const userName = user?.firstName || user?.name;

        // Check if user has prefilled onboarding data from profileId (class & exam)
        // If both exist, auto-submit onboarding and skip steps 2 & 3
        const prefilledData = authService.getPrefilledOnboardingData(user);
        if (prefilledData && userName?.trim()) {
          console.log(
            "📋 User has prefilled data from profileId, auto-submitting onboarding:",
            prefilledData,
          );
          try {
            await authService.saveOnboarding({
              classes: [prefilledData.class],
              exams: [prefilledData.exam],
            });
            console.log(
              "✅ Auto-submitted onboarding successfully, redirecting to /",
            );
            navigate("/", { replace: true });
            return;
          } catch (autoSubmitError) {
            console.error(
              "❌ Failed to auto-submit onboarding, falling back to manual flow:",
              autoSubmitError,
            );
            // Fall through to normal onboarding flow
          }
        }

        // Only skip name step if user actually has a name in storage
        if (userName?.trim()) {
          console.log(
            "✅ User has name in storage, skipping name step:",
            userName,
          );
          setInitialName(userName);
          setSkipNameStep(true);
        } else {
          console.log("⚠️ User has no name in storage, showing name step");
          setSkipNameStep(false);
        }

        setIsLoading(false);
      } catch (error) {
        console.error("❌ Error initializing onboarding:", error);
        // On error, show onboarding to be safe
        setIsLoading(false);
      }
    };

    initOnboarding();
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <OnboardingProvider skipNameStep={skipNameStep} initialName={initialName}>
      <OnboardingContent />
    </OnboardingProvider>
  );
};

export default Onboarding;
