export enum RejectionReason {
  ABSURD_CONTENT = "ABSURD_CONTENT",
  NO_TRANSCRIPT = "NO_TRANSCRIPT",
  SHORT_VIDEO = "SHORT_VIDEO",
}

export const RejectionReasonMessages: Record<RejectionReason, string> = {
  [RejectionReason.ABSURD_CONTENT]:
    "Pi Lens works best on study-related videos.",
  [RejectionReason.NO_TRANSCRIPT]: "Pi Lens isn’t available for this video.",
  [RejectionReason.SHORT_VIDEO]:
    "We are sorry! Pi Lens only works on study videos longer than 2 mins.",
};

/**
 * Normalize rejection reason(s) to a valid RejectionReason enum value.
 * If the reason is not in the enum, defaults to NO_TRANSCRIPT.
 * Handles both string and array inputs.
 *
 * @param rejectionReasons - Can be a string, array of strings, or null/undefined
 * @returns A valid RejectionReason enum value, or NO_TRANSCRIPT as default
 */
export const normalizeRejectionReason = (
  rejectionReasons: string | string[] | null | undefined,
): RejectionReason => {
  // If null/undefined, default to NO_TRANSCRIPT
  if (!rejectionReasons) {
    return RejectionReason.NO_TRANSCRIPT;
  }

  // Handle array case - check each reason and return first valid one
  if (Array.isArray(rejectionReasons)) {
    for (const reason of rejectionReasons) {
      const reasonStr = String(reason).trim();
      if (
        Object.values(RejectionReason).includes(reasonStr as RejectionReason)
      ) {
        return reasonStr as RejectionReason;
      }
    }
    // If no valid reason found in array, default to NO_TRANSCRIPT
    return RejectionReason.NO_TRANSCRIPT;
  }

  // Handle string case
  const reasonStr = String(rejectionReasons).trim();
  if (Object.values(RejectionReason).includes(reasonStr as RejectionReason)) {
    return reasonStr as RejectionReason;
  }

  // If reason is not in enum, default to NO_TRANSCRIPT
  return RejectionReason.NO_TRANSCRIPT;
};
