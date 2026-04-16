/**
 * Onboarding Service
 * Handles onboarding configuration and status
 */

import { API_URLS } from "@/shared/constants/api.constants";
import { ApiResponse, User } from "@/shared/types/auth.types";
import { getCurrentUser } from "./user.service";
import { apiClient } from "../api-client";
import {
  setOnboardingStatus,
  getOnboardingStatus,
} from "@/shared/utils/storage/userStorage";

/**
 * Get onboarding configuration (classes, exams, boards)
 */
export const getOnboardingConfig = async (): Promise<
  import("@/shared/types/auth.types").OnboardingConfig
> => {
  try {
    console.log("📋 Fetching onboarding config...");

    const response = await apiClient.get<
      import("@/shared/types/auth.types").OnboardingConfigResponse
    >(API_URLS.getOnboardingConfig, { isPublic: false });

    console.log("✅ Onboarding config fetched successfully");
    return response.data;
  } catch (error: any) {
    console.error("❌ getOnboardingConfig error:", error);
    throw new Error(error.message || "Failed to fetch onboarding config");
  }
};

/**
 * Save onboarding data (classes, exams, board)
 */
export const saveOnboarding = async (data: {
  classes: string[];
  exams: string[];
  board?: string;
  otherExams?: string;
}): Promise<any> => {
  try {
    console.log("💾 Saving onboarding data:", data);

    const payload: any = {
      classes: data.classes,
      exams: data.exams,
    };

    // Only add board if it exists
    if (data.board) {
      payload.board = data.board;
    }

    // Only add otherExams if it exists
    if (data.otherExams) {
      payload.otherExams = data.otherExams;
    }

    const response = await apiClient.post<ApiResponse<any>>(
      API_URLS.saveOnboarding,
      payload,
      { isPublic: false },
    );

    console.log("✅ Onboarding data saved successfully:", response);

    // Update cached onboarding status after successful save
    const currentUser = await getCurrentUser();
    const hasFirstName = Boolean(currentUser?.firstName?.trim());
    await setOnboardingStatus({
      hasName: hasFirstName,
      hasOnboardingData: true,
      onboardingData: response.data,
      shouldSkipNameStep: hasFirstName,
    });
    console.log("💾 Updated cached onboarding status");

    return response.data;
  } catch (error: any) {
    console.error("❌ saveOnboarding error:", error);
    throw new Error(error.message || "Failed to save onboarding data");
  }
};

/**
 * Check onboarding status for Pi-Lens
 * Returns hasName and hasOnboardingData flags to determine user flow
 * @param user - Optional user object from token API response (use this instead of fetching from storage)
 * @param skipCache - If true, skip cache and fetch fresh data from API
 */
export const checkOnboardingStatus = async (
  user?: User,
  skipCache: boolean = false,
): Promise<import("@/shared/types/auth.types").OnboardingStatus> => {
  try {
    console.log("🔍 Checking onboarding status...");

    // Check cached status first (unless skipCache is true)
    if (!skipCache) {
      const cachedStatus = await getOnboardingStatus();
      if (cachedStatus) {
        console.log("📦 Using cached onboarding status:", cachedStatus);
        return cachedStatus;
      }
    }

    console.log("🌐 Fetching onboarding status from API...");

    let response: import("@/shared/types/auth.types").OnboardingDataResponse;
    let hasOnboardingData = false;
    let onboardingData: any = undefined;

    try {
      response = await apiClient.get<
        import("@/shared/types/auth.types").OnboardingDataResponse
      >(API_URLS.getOnboardingData, { isPublic: false });
      console.log("📊 Onboarding API raw response:", response);
      hasOnboardingData = response.success && response.data != null;
      onboardingData = response.data;
    } catch (apiError: any) {
      console.log("⚠️ Onboarding API error caught:", apiError.message);
      // 400 with "Onboarding Not Found" means user has no onboarding data (not an error)
      const errorMsg = (apiError.message || "").toLowerCase();
      if (
        errorMsg.includes("onboarding not found") ||
        errorMsg.includes("no onboarding details") ||
        errorMsg.includes("400")
      ) {
        console.log(
          "📊 Onboarding API: No onboarding data found (expected for new users)",
        );
        hasOnboardingData = false;
        onboardingData = undefined;
      } else {
        // Re-throw unexpected errors
        console.log("❌ Unexpected onboarding API error, re-throwing");
        throw apiError;
      }
    }

    console.log("📊 Onboarding API result:", { hasData: hasOnboardingData });

    // Get current user to check for firstName (from new API response or storage)
    const currentUser = user || (await getCurrentUser());
    const hasFirstName = Boolean(currentUser?.firstName?.trim());
    console.log("👤 User data:", JSON.stringify(currentUser, null, 2));
    console.log("👤 User check:", {
      hasFirstName,
      firstName: currentUser?.firstName,
      name: currentUser?.name,
      username: currentUser?.username,
      userId: currentUser?._id,
    });

    // Simplified flow based on firstName:
    // - hasFirstName = true → show welcome screen, then route based on hasOnboardingData
    // - hasFirstName = false → show name input (onboarding step 1)
    const shouldSkipNameStep = hasFirstName;

    const status: import("@/shared/types/auth.types").OnboardingStatus = {
      hasName: hasFirstName,
      hasOnboardingData,
      onboardingData,
      shouldSkipNameStep,
    };

    console.log("✅ Onboarding status:", status);

    // Cache the status for future use
    await setOnboardingStatus(status);
    console.log("💾 Cached onboarding status");

    return status;
  } catch (error: any) {
    console.error("❌ checkOnboardingStatus error:", error);

    // If API fails, check user firstName as fallback
    const currentUser = user || (await getCurrentUser());
    const hasFirstName = Boolean(currentUser?.firstName?.trim());
    console.log("⚠️ Fallback user check:", {
      hasFirstName,
      firstName: currentUser?.firstName,
    });

    return {
      hasName: hasFirstName,
      hasOnboardingData: false,
      shouldSkipNameStep: hasFirstName,
    };
  }
};

/**
 * Extract prefilled onboarding data from user's profileId
 * Returns null if required data is missing
 * Passes through the exact values from localStorage without mapping
 */
export const getPrefilledOnboardingData = (
  user: User | null,
): { class: string; exam: string } | null => {
  if (!user || !user.profileId) {
    console.log("📋 No user or profileId found for prefilled data");
    return null;
  }

  const profileClass = user.profileId.class;
  const profileExams = user.profileId.exams;

  // Check if class exists and is not empty
  if (!profileClass || profileClass.trim() === "") {
    console.log("📋 No class found in profileId");
    return null;
  }

  // Check if exams array exists and has at least one item
  if (
    !profileExams ||
    !Array.isArray(profileExams) ||
    profileExams.length === 0
  ) {
    console.log("📋 No exams found in profileId");
    return null;
  }

  const firstExam = profileExams[0];
  if (!firstExam || firstExam.trim() === "") {
    console.log("📋 First exam in profileId is empty");
    return null;
  }

  console.log("📋 Prefilled onboarding data found:", {
    class: profileClass,
    exam: firstExam,
  });

  // Return exact values from localStorage without any mapping
  return {
    class: profileClass,
    exam: firstExam,
  };
};
