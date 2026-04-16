import { useState, useEffect } from "react";
import { getStorageItem, setStorageItem } from "@/shared/utils/storage.utils";
import { getFeedbackTags } from "@/shared/services/feedback-tags.api";
import { FeedbackTypes } from "@/shared/types/feedback.types";

type RatingType = "upvote" | "downvote" | null;

// Module types that use the practice flow
export type PracticeModule = "pyq" | "quiz";

interface QuizFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: QuizFeedbackSubmitData) => void;
  isSubmitting?: boolean;
  quizId: string;
  module?: PracticeModule;
}

export interface QuizFeedbackSubmitData {
  quizId: string;
  rating: 0 | 6; // 0 for downvote, 6 for upvote
  reason?: string;
}

// Separate storage keys for each module
const STORAGE_KEYS: Record<PracticeModule, string> = {
  pyq: "pyq_feedback_last_shown",
  quiz: "quiz_feedback_last_shown",
};

// Storage keys for tracking question submission count per module
const QUESTION_COUNT_KEYS: Record<PracticeModule, string> = {
  pyq: "pyq_questions_submitted_count",
  quiz: "quiz_questions_submitted_count",
};

const COOLDOWN_DAYS = 30;

// Get minimum questions required from env, default to 1
const getMinQuestionsRequired = (): number => {
  const envValue = process.env.PUBLIC_QUIZ_FEEDBACK_MIN_QUESTIONS;
  const parsed = envValue ? parseInt(envValue, 10) : 1;
  return isNaN(parsed) ? 1 : parsed;
};

// Feedback reasons now fetched dynamically from API

/**
 * Increment the question submission count for a specific module
 * Call this after each successful answer submission
 */
export const incrementQuestionCount = async (
  module: PracticeModule = "pyq",
): Promise<void> => {
  try {
    const countKey = QUESTION_COUNT_KEYS[module];
    const currentCount = (await getStorageItem<number>(countKey)) || 0;
    await setStorageItem(countKey, currentCount + 1);
  } catch (error) {
    console.error(`Error incrementing ${module} question count:`, error);
  }
};

/**
 * Reset the question submission count for a specific module
 * Called after feedback is shown/skipped
 */
export const resetQuestionCount = async (
  module: PracticeModule = "pyq",
): Promise<void> => {
  try {
    const countKey = QUESTION_COUNT_KEYS[module];
    await setStorageItem(countKey, 0);
  } catch (error) {
    console.error(`Error resetting ${module} question count:`, error);
  }
};

/**
 * Check if feedback modal should be shown for a specific module
 * Returns true if:
 * 1. User has submitted at least MIN_QUESTIONS questions (configurable via env)
 * 2. AND 30 days have passed since last shown for that module (or never shown)
 */
export const shouldShowQuizFeedback = async (
  module: PracticeModule = "pyq",
): Promise<boolean> => {
  try {
    // Check minimum questions requirement first
    const minQuestions = getMinQuestionsRequired();
    const countKey = QUESTION_COUNT_KEYS[module];
    const questionsSubmitted = (await getStorageItem<number>(countKey)) || 0;

    if (questionsSubmitted < minQuestions) {
      return false; // Haven't submitted enough questions yet
    }

    // Check cooldown period
    const storageKey = STORAGE_KEYS[module];
    const lastShown = await getStorageItem<number>(storageKey);
    if (!lastShown) {
      return true; // Never shown before and met question requirement
    }

    const daysSinceLastShown = Math.floor(
      (Date.now() - lastShown) / (1000 * 60 * 60 * 24),
    );
    return daysSinceLastShown >= COOLDOWN_DAYS;
  } catch (error) {
    console.error(`Error checking ${module} feedback cooldown:`, error);
    return false; // Don't show on error
  }
};

/**
 * Mark feedback as shown for a specific module (updates timestamp and resets question count)
 */
export const markQuizFeedbackShown = async (
  module: PracticeModule = "pyq",
): Promise<void> => {
  try {
    const storageKey = STORAGE_KEYS[module];
    await setStorageItem(storageKey, Date.now());
    // Reset question count for next feedback cycle
    await resetQuestionCount(module);
  } catch (error) {
    console.error(`Error marking ${module} feedback as shown:`, error);
  }
};

const QuizFeedbackModal = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  quizId,
  module = "pyq",
}: QuizFeedbackModalProps) => {
  const [selectedRating, setSelectedRating] = useState<RatingType>(null);
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [otherReason, setOtherReason] = useState("");
  const [feedbackOptions, setFeedbackOptions] = useState<string[]>([]);
  const [feedbackPrompt, setFeedbackPrompt] = useState<string>("");
  const [supportsTextInput, setSupportsTextInput] = useState<boolean>(false);
  const [hasFetched, setHasFetched] = useState(false);

  // Fetch feedback tags from API when modal opens or module changes
  useEffect(() => {
    if (!isOpen) return;

    setHasFetched(false);

    const fetchFeedbackTags = async () => {
      try {
        const type =
          module === "quiz" ? FeedbackTypes.QUIZ : FeedbackTypes.PYQS;
        const tagsData = await getFeedbackTags(type);

        if (tagsData.rating_0) {
          setFeedbackOptions(tagsData.rating_0.options);
          setFeedbackPrompt(tagsData.rating_0.prompt);
          setSupportsTextInput(tagsData.rating_0.supportsTextInput || false);
        } else {
          // Fallback to text-only input if API data is incomplete
          setFeedbackOptions(["Other"]);
          setFeedbackPrompt("What went wrong?");
          setSupportsTextInput(true);
        }
      } catch (error) {
        console.error(
          "[QuizFeedbackModal] Error fetching feedback tags:",
          error,
        );
        // Fallback to text-only input on error
        setFeedbackOptions(["Other"]);
        setFeedbackPrompt("What went wrong?");
        setSupportsTextInput(true);
      } finally {
        setHasFetched(true);
      }
    };

    fetchFeedbackTags();
  }, [isOpen, module]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedRating(null);
      setSelectedReasons([]);
      setOtherReason("");
    }
  }, [isOpen]);

  // When downvote selected and options empty: auto-submit without showing text fields
  useEffect(() => {
    if (
      isOpen &&
      hasFetched &&
      selectedRating === "downvote" &&
      feedbackOptions.length === 0
    ) {
      markQuizFeedbackShown(module).then(() => {
        onSubmit({ quizId, rating: 0, reason: "negative" });
      });
    }
  }, [
    isOpen,
    hasFetched,
    selectedRating,
    feedbackOptions.length,
    quizId,
    module,
    onSubmit,
  ]);

  if (!isOpen) return null;

  // When downvote and options empty: auto-submit runs via useEffect - don't render (no text fields)
  const isDownvote = selectedRating === "downvote";
  if (
    hasFetched &&
    isDownvote &&
    feedbackOptions.length === 0
  ) {
    return null;
  }

  const showReasons = isDownvote;

  const hasTextInputOption = feedbackOptions.some((opt) =>
    opt.toLowerCase().includes("other"),
  );
  const showTextarea =
    supportsTextInput &&
    hasTextInputOption &&
    selectedReasons.some((r) => r.toLowerCase().includes("other"));

  const handleReasonToggle = (reason: string) => {
    setSelectedReasons((prev) =>
      prev.includes(reason)
        ? prev.filter((r) => r !== reason)
        : [...prev, reason],
    );
  };

  const handleSubmit = async () => {
    if (!selectedRating) return;

    // Build reason string from selected reasons
    let reason = selectedReasons.join(", ");
    if (showTextarea && otherReason.trim()) {
      reason = selectedReasons
        .map((r) =>
          r.toLowerCase().includes("other") ? otherReason.trim() : r,
        )
        .join(", ");
    }

    // Mark as shown before submitting (for the specific module)
    await markQuizFeedbackShown(module);

    onSubmit({
      quizId,
      rating: selectedRating === "upvote" ? 6 : 0,
      reason: isDownvote ? reason : undefined,
    });
  };

  const handleClose = async () => {
    // Mark as shown even if user closes without submitting (for the specific module)
    await markQuizFeedbackShown(module);
    onClose();
  };

  const handleSkip = async () => {
    // Mark as shown and close (for the specific module)
    await markQuizFeedbackShown(module);
    onClose();
  };

  const isSubmitDisabled =
    !selectedRating ||
    isSubmitting ||
    (isDownvote && selectedReasons.length === 0) ||
    (showTextarea && otherReason.trim().length < 3);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={handleClose} />

      {/* Modal Content */}
      <div className="relative mx-4 w-full max-w-sm bg-grey-50 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="pt-6 pb-4 px-4">
          <h2 className="text-lg font-semibold text-text-heading text-center">
            How was your experience with the Quiz?
          </h2>
        </div>

        {/* Rating Buttons */}
        <div className="flex gap-3 px-4 mb-4">
          {/* Downvote Button */}
          <button
            onClick={() => setSelectedRating("downvote")}
            className={`flex-1 flex items-center justify-center py-3 rounded-lg border transition-colors ${
              selectedRating === "downvote"
                ? "border-primary-400 bg-grey-200"
                : "border-grey-200 bg-grey-10 hover:bg-grey-100"
            }`}
          >
            <SadEmojiIcon />
          </button>

          {/* Upvote Button */}
          <button
            onClick={() => setSelectedRating("upvote")}
            className={`flex-1 flex items-center justify-center py-3 rounded-lg border transition-colors ${
              selectedRating === "upvote"
                ? "border-primary-400 bg-grey-200"
                : "border-grey-200 bg-grey-10 hover:bg-grey-100"
            }`}
          >
            <HappyEmojiIcon />
          </button>
        </div>

        {/* Feedback Reasons - Only show for downvote */}
        {showReasons && (
          <div className="px-4 mb-4">
            <p className="text-sm text-text-body mb-3">
              {feedbackPrompt || "Help us improve with your feedback"}
            </p>

            <div className="flex flex-col gap-2">
              {feedbackOptions.map((reason) => (
                <label
                  key={reason}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <div
                    className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                      selectedReasons.includes(reason)
                        ? "bg-primary-400 border-primary-400"
                        : "border-grey-300 bg-transparent"
                    }`}
                    onClick={() => handleReasonToggle(reason)}
                  >
                    {selectedReasons.includes(reason) && <CheckIcon />}
                  </div>
                  <span className="text-sm text-text-heading">{reason}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Other Reason Textarea - Only show when "Other" is selected */}
        {showTextarea && (
          <div className="px-4 mb-4">
            <textarea
              value={otherReason}
              onChange={(e) => setOtherReason(e.target.value)}
              placeholder="Enter your feedback here..."
              className="w-full h-20 px-3 py-2 bg-grey-10 border border-grey-200 rounded-lg text-sm text-text-heading placeholder:text-text-option resize-none focus:outline-none focus:border-primary-400"
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="px-4 pb-6 flex gap-3">
          <button
            onClick={handleSkip}
            className="flex-none px-4 py-3 text-sm text-text-body hover:text-text-heading transition-colors"
          >
            Skip
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
            className={`flex-1 py-3 px-4 font-semibold rounded-lg transition-colors ${
              isSubmitDisabled
                ? "bg-grey-200 text-text-option cursor-not-allowed"
                : "bg-white text-grey-6 hover:bg-grey-100"
            }`}
          >
            {isSubmitting ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
};

// Sad Emoji Icon (Downvote)
const SadEmojiIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="32"
    height="32"
    viewBox="0 0 32 32"
    fill="none"
  >
    <circle cx="16" cy="16" r="14" fill="#FFCC4D" />
    <circle cx="11" cy="13" r="2" fill="#664500" />
    <circle cx="21" cy="13" r="2" fill="#664500" />
    <path
      d="M11 22C12.5 20 14 19 16 19C18 19 19.5 20 21 22"
      stroke="#664500"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

// Happy Emoji Icon (Upvote)
const HappyEmojiIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="32"
    height="32"
    viewBox="0 0 32 32"
    fill="none"
  >
    <circle cx="16" cy="16" r="14" fill="#FFCC4D" />
    <circle cx="11" cy="13" r="2" fill="#664500" />
    <circle cx="21" cy="13" r="2" fill="#664500" />
    <path
      d="M11 20C12.5 22 14 23 16 23C18 23 19.5 22 21 20"
      stroke="#664500"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

// Check Icon for checkboxes
const CheckIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="12"
    height="12"
    viewBox="0 0 12 12"
    fill="none"
  >
    <path
      d="M2.5 6L5 8.5L9.5 3.5"
      stroke="white"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default QuizFeedbackModal;
