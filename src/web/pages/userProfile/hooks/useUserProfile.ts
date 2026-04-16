import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getOnboardingData,
  getOnboardingConfig,
  updateOnboardingData,
} from "../services";
import { UserProfile, ProfileFormData } from "../types";
import { getUser } from "@/shared/utils/storage.utils";
import { useEffect, useState } from "react";
import { ASSETS } from "@/shared/constants/constants";

export const useUserProfile = () => {
  const queryClient = useQueryClient();
  const [localUser, setLocalUser] = useState<any>(null);

  // Fetch user from localStorage
  useEffect(() => {
    const fetchLocalUser = async () => {
      const user = await getUser();
      setLocalUser(user);
    };
    fetchLocalUser();
  }, []);

  // Fetch onboarding config for displayName mapping
  const { data: configResponse } = useQuery<any>({
    queryKey: ["onboardingConfig"],
    queryFn: getOnboardingConfig,
    retry: false,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch onboarding data from API
  const {
    data: onboardingResponse,
    isLoading,
    error,
    refetch,
  } = useQuery<any>({
    queryKey: ["onboardingData"],
    queryFn: getOnboardingData,
    retry: false,
    retryOnMount: false,
    refetchOnWindowFocus: false,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      const onboardingId = onboardingResponse?.data?._id;
      if (!onboardingId) {
        throw new Error("Onboarding ID not found");
      }
      const payload: any = {
        classes: data.classes,
        exams: data.exams,
        board: data.board,
      };

      // Include otherExams if provided
      if (data.otherExams) {
        payload.otherExams = data.otherExams;
      }

      const response = await updateOnboardingData(onboardingId, payload);
      return response;
    },
    onSuccess: (updatedResponse) => {
      queryClient.setQueryData(["onboardingData"], updatedResponse);
    },
  });

  // Helper to get displayName from config
  const getDisplayName = (value: string | undefined, configOptions?: any) => {
    if (!value) return value || "";
    if (!configOptions) return value;

    // Handle array format
    if (Array.isArray(configOptions)) {
      const option = configOptions.find((opt: any) => opt?.value === value);
      return option?.displayName || value;
    }

    // Handle object format with options array: { isMultiSelect: true/false, options: [...] }
    if (typeof configOptions === "object") {
      // Check if it has an options array (config API format)
      if (configOptions.options && Array.isArray(configOptions.options)) {
        const option: any = configOptions.options.find(
          (opt: any) => opt?.value === value
        );
        return option?.displayName || value;
      }

      // Fallback: Check if it's an array-like object with numeric keys
      const optionsArray: any[] = Object.values(configOptions);
      if (optionsArray.length > 0 && (optionsArray[0] as any)?.value) {
        const option: any = optionsArray.find(
          (opt: any) => opt?.value === value
        );
        return option?.displayName || value;
      }

      // Direct key lookup
      const option = configOptions[value];
      return option?.displayName || value;
    }

    return value;
  };

  // Helper to get user avatar URL (same logic as AppHeader)
  const getUserAvatar = (user: any) => {
    if (user?.imageId) {
      return user.imageId.baseUrl + user.imageId.key;
    }
    return undefined;
  };

  // Combine data from localStorage (user) and API (onboarding)
  const onboardingData = onboardingResponse?.data;
  const configData = configResponse?.data?.data || configResponse?.data;

  const profileData: UserProfile | undefined =
    localUser && onboardingData
      ? {
          name: localUser.name || localUser.firstName || "",
          phoneNumber:
            localUser.primaryNumber ||
            localUser.phoneNumber ||
            localUser.username ||
            "",
          avatarUrl: getUserAvatar(localUser),
          board: onboardingData.board || "",
          boardViewValue: getDisplayName(
            onboardingData.board,
            configData?.board
          ),
          class: onboardingData.classes?.[0] || "",
          classViewValue: getDisplayName(
            onboardingData.classes?.[0],
            configData?.classes
          ),
          goals: onboardingData.exams || [], // exams from API = goals in UI
          goalsViewValue:
            onboardingData.exams?.map((exam: string) =>
              getDisplayName(exam, configData?.exams)
            ) || [],
          otherExams: onboardingData.otherExams,
        }
      : undefined;

  return {
    data: profileData,
    isLoading: isLoading || !localUser,
    error,
    refetch,
    updateProfile: updateProfileMutation.mutateAsync,
    isUpdating: updateProfileMutation.isPending,
    updateError: updateProfileMutation.error,
  };
};
