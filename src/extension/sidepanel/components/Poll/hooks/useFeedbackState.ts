/**
 * Custom hook for managing feedback state
 * Handles 30-day cooldown logic and feedback submission
 */

import { useState, useEffect, useCallback } from "react";
import type { FeedbackData } from "../types";

const FEEDBACK_COOLDOWN_DAYS = 30;
const FEEDBACK_STORAGE_KEY = "poll_feedback_submitted";
const FEEDBACK_COOLDOWN_KEY = "poll_feedback_cooldown_until";

export interface UseFeedbackStateProps {
  userId: string;
  onFeedbackSubmitted?: (feedback: FeedbackData) => void;
}

export interface UseFeedbackStateReturn {
  shouldShowFeedback: boolean;
  submitFeedback: (feedback: FeedbackData) => Promise<void>;
  dismissFeedback: () => void;
}

export const useFeedbackState = ({
  userId,
  onFeedbackSubmitted,
}: UseFeedbackStateProps): UseFeedbackStateReturn => {
  const [shouldShowFeedback, setShouldShowFeedback] = useState<boolean>(false);

  // Check if feedback should be shown
  useEffect(() => {
    const checkFeedbackEligibility = () => {
      try {
        const cooldownUntil = localStorage.getItem(
          `${FEEDBACK_COOLDOWN_KEY}_${userId}`
        );
        if (cooldownUntil) {
          const cooldownDate = new Date(cooldownUntil);
          const now = new Date();
          if (now < cooldownDate) {
            // Still in cooldown period
            setShouldShowFeedback(false);
            return;
          }
        }
        // No cooldown or cooldown expired
        setShouldShowFeedback(true);
      } catch (error) {
        console.error("Error checking feedback eligibility:", error);
        setShouldShowFeedback(true); // Default to showing if error
      }
    };

    checkFeedbackEligibility();
  }, [userId]);

  const submitFeedback = useCallback(
    async (feedback: FeedbackData) => {
      try {
        // Store feedback submission
        localStorage.setItem(
          `${FEEDBACK_STORAGE_KEY}_${userId}`,
          JSON.stringify({
            feedback,
            submittedAt: new Date().toISOString(),
          })
        );

        // Set cooldown for 30 days
        const cooldownUntil = new Date();
        cooldownUntil.setDate(cooldownUntil.getDate() + FEEDBACK_COOLDOWN_DAYS);
        localStorage.setItem(
          `${FEEDBACK_COOLDOWN_KEY}_${userId}`,
          cooldownUntil.toISOString()
        );

        setShouldShowFeedback(false);
        onFeedbackSubmitted?.(feedback);
      } catch (error) {
        console.error("Error submitting feedback:", error);
        throw error;
      }
    },
    [userId, onFeedbackSubmitted]
  );

  const dismissFeedback = useCallback(() => {
    // If feedback is dismissed, show again on next video poll attempt
    // Don't set cooldown, just hide for now
    setShouldShowFeedback(false);
  }, []);

  return {
    shouldShowFeedback,
    submitFeedback,
    dismissFeedback,
  };
};
