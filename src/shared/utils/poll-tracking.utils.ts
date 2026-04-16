/**
 * Poll Tracking Utilities
 * Helper functions for tracking poll-related GA events
 */

import { isExtensionContext } from "./platform.utils";

/**
 * Get platform type for poll tracking
 * @returns "dweb" | "mweb" | "app"
 */
export const getPollPlatform = (): "dweb" | "mweb" | "app" => {
  try {
    // Check if running in extension (app)
    if (isExtensionContext()) {
      return "app";
    }

    // Check if mobile web
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile =
      /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
        userAgent,
      );

    if (isMobile) {
      return "mweb";
    }

    // Default to desktop web
    return "dweb";
  } catch (error) {
    console.log("[Poll Tracking] Error detecting platform:", error);
    return "dweb";
  }
};

/**
 * Get poll type (live or recorded)
 * @param isLive - Whether the poll is live
 * @returns "live" | "recorded"
 */
export const getPollType = (isLive: boolean): "live" | "recorded" => {
  return isLive ? "live" : "recorded";
};

/**
 * Format poll options for tracking
 * @param options - Array of poll options
 * @returns Comma-separated string of option labels
 */
export const formatPollOptions = (
  options: Array<{ label?: string; id?: string | number }>,
): string => {
  if (!options || options.length === 0) {
    return "";
  }
  return options
    .map((opt) => opt.label || `Option ${opt.id}`)
    .filter(Boolean)
    .join(", ");
};

/**
 * Get poll question text
 * @param title - Poll title/question
 * @returns Question text or default
 */
export const getPollQuestion = (title?: string): string => {
  return title || "Poll Question";
};

/**
 * Get selected option label(s)
 * @param selectedOptionIds - Selected option IDs
 * @param options - Available poll options
 * @returns Comma-separated string of selected option labels
 */
export const getSelectedOptionLabel = (
  selectedOptionIds: (string | number)[],
  options: Array<{ label?: string; id?: string | number }>,
): string => {
  if (!selectedOptionIds || selectedOptionIds.length === 0) {
    return "";
  }

  return selectedOptionIds
    .map((id) => {
      const option = options.find((opt) => opt.id === id);
      return option?.label || `Option ${id}`;
    })
    .filter(Boolean)
    .join(", ");
};

/**
 * Determine poll result (correct/incorrect)
 * @param isCorrect - Whether the answer is correct
 * @returns "correct" | "incorrect"
 */
export const getPollResult = (isCorrect: boolean): "correct" | "incorrect" => {
  return isCorrect ? "correct" : "incorrect";
};

/**
 * Map question type to tracking format
 * @param questionType - Poll question type
 * @returns "single" | "multi" | "integer"
 */
export const getQuestionTypeForTracking = (
  questionType: string,
): "single" | "multi" | "integer" => {
  const typeLower = questionType.toLowerCase();
  if (typeLower === "multiple" || typeLower === "multi") {
    return "multi";
  }
  if (typeLower === "integer") {
    return "integer";
  }
  // Default to single
  return "single";
};

/**
 * Get number of options in poll
 * @param options - Array of poll options
 * @returns Number of options
 */
export const getNumberOfOptions = (
  options: Array<{ label?: string; id?: string | number }>,
): number => {
  if (!options || !Array.isArray(options)) {
    return 0;
  }
  return options.length;
};
