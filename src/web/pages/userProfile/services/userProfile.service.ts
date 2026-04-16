import { apiClient } from "@/shared/services/api-client";
import { OnboardingApiResponse, OnboardingConfigResponse, ProfileFormData } from "../types";

/**
 * Get onboarding data from pi-lens-service
 * Returns board, classes, and exams data
 */
export const getOnboardingData = async (): Promise<OnboardingApiResponse> => {
  const response = await apiClient.get("/pi-lens-service/on-boarding");
  return response;
};

/**
 * Get onboarding config options
 * Returns available options for classes, exams (goals), and boards
 */
export const getOnboardingConfig = async (): Promise<OnboardingConfigResponse> => {
  const response = await apiClient.get("/pi-lens-service/on-boarding/config");
  return response;
};

/**
 * Update onboarding data
 * Requires onboarding ID in the URL
 */
export const updateOnboardingData = async (
  onboardingId: string,
  data: { classes: string[]; exams: string[]; board: string; otherExams?: string }
): Promise<OnboardingApiResponse> => {
  const response = await apiClient.put(
    `/pi-lens-service/on-boarding/${onboardingId}`,
    data
  );
  return response;
};

export const validateProfileFormData = (
  data: ProfileFormData
): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  if (!data.board || data.board.trim().length === 0) {
    errors.board = "Board/State Board is required";
  }

  if (!data.classes || data.classes.length === 0) {
    errors.classes = "At least one class is required";
  }

  if (!data.exams || data.exams.length === 0) {
    errors.exams = "At least one goal/exam is required";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

