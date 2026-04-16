/**
 * Rejection reasons returned by video-entity API and their user-facing messages
 */
export enum RejectionReason {
  ABSURD_CONTENT = "ABSURD_CONTENT",
  NO_TRANSCRIPT = "NO_TRANSCRIPT",
  SHORT_VIDEO = "SHORT_VIDEO",
}

export const REJECTION_REASON_MESSAGES: Record<RejectionReason, string> = {
  [RejectionReason.ABSURD_CONTENT]:
    "Pi Lens works best on study-related videos.",
  [RejectionReason.NO_TRANSCRIPT]: "Pi Lens isn’t available for this video.",
  [RejectionReason.SHORT_VIDEO]:
    "We are sorry! Pi Lens only works on study videos longer than 2 mins.",
};

/**
 * Map a backend reason string to a user-facing message. If the reason is not
 * recognized, returns the original string. Returns null for falsy input.
 */
export const mapRejectionReasonToMessage = (
  reason: string | null | undefined,
): string | null => {
  if (!reason) {
    return null;
  }

  if (Object.values(RejectionReason).includes(reason as RejectionReason)) {
    return REJECTION_REASON_MESSAGES[reason as RejectionReason];
  }

  return reason;
};
