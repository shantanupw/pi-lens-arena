import { useState, useMemo, useEffect, useRef } from "react";
import type {
  FeedbackModalProps,
  FeedbackData,
  FeedbackOption,
} from "../types";
import { StarRating } from "./StarRating";
import { submitRating } from "../services/ratingApi";
import { getCurrentUserId } from "../services/leaderboardApi";
import { getFeedbackTags } from "@/shared/services/feedback-tags.api";
import { FeedbackTypes } from "@/shared/types/feedback.types";
import Close from "@/extension/sidepanel/assets/Close";

// Helper to get storage key for feedback submission timestamp (per user per video)
const getFeedbackStorageKey = (userId: string, videoId?: string): string => {
  if (!videoId) {
    return `FEEDBACK_SUBMITTED_USER_${userId}`;
  }
  return `FEEDBACK_SUBMITTED_${userId}_VIDEO_${videoId}`;
};

// Helper to store feedback submission timestamp (30 days cooldown)
// Stores feedback submission timestamp per user per video
const storeFeedbackSubmission = async (
  userId: string,
  videoId?: string,
): Promise<void> => {
  if (!userId) {
    return;
  }

  try {
    const storageKey = getFeedbackStorageKey(userId, videoId);
    const timestamp = Date.now(); // Always use number, not string

    await chrome.storage.local.set({
      [storageKey]: timestamp,
    });
  } catch (error) {
    console.error(
      "[FeedbackModal] ❌ Error storing feedback timestamp:",
      error,
    );
    // Don't throw - allow feedback submission to complete even if storage fails
  }
};

// Helper to check if feedback was submitted within last 30 days
// Now checks per user per video - feedback asked per video per user
export const shouldShowFeedbackModal = async (
  userId: string,
  videoId?: string,
): Promise<boolean> => {
  if (!userId) {
    // If userId is not available, don't show feedback to avoid spam
    return false;
  }

  try {
    const storageKey = getFeedbackStorageKey(userId, videoId);
    const result = await chrome.storage.local.get(storageKey);
    const submittedTimestamp = result[storageKey];

    if (!submittedTimestamp) {
      // No previous submission, show modal
      return true;
    }

    // Ensure timestamp is a number (handle edge case where it might be stored as string)
    const timestamp =
      typeof submittedTimestamp === "number"
        ? submittedTimestamp
        : typeof submittedTimestamp === "string"
          ? parseInt(submittedTimestamp, 10)
          : null;

    if (!timestamp || isNaN(timestamp)) {
      return true;
    }

    // Check if 30 days (30 * 24 * 60 * 60 * 1000 ms) have passed
    const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
    const timeSinceSubmission = Date.now() - timestamp;
    const shouldShow = timeSinceSubmission >= thirtyDaysInMs;

    if (!shouldShow) {
      const daysRemaining = Math.ceil(
        (thirtyDaysInMs - timeSinceSubmission) / (24 * 60 * 60 * 1000),
      );
      console.log(
        `[FeedbackModal] ⏸️ Feedback cooldown active, ${daysRemaining} days remaining`,
      );
    }

    return shouldShow;
  } catch (error) {
    console.error(
      "[FeedbackModal] ❌ Error checking feedback cooldown:",
      error,
    );
    // On error, don't show modal to avoid spam (fail-safe)
    return false;
  }
};

// Custom Checkbox Component matching Figma design
interface CustomCheckboxProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

const CustomCheckbox = ({ checked, onChange, label }: CustomCheckboxProps) => {
  return (
    <div
      className="flex gap-[10px] items-center relative rounded-[4px] shrink-0 w-full h-[40px] cursor-pointer z-10"
      onClick={onChange}
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onChange();
        }
      }}
    >
      {/* Checkbox */}
      <div className="flex items-start relative shrink-0 z-10">
        <div className="flex items-center p-[2px] relative shrink-0">
          <div className="flex items-start p-[2px] relative shrink-0">
            {checked ? (
              <div className="relative shrink-0 size-[16px] z-10">
                <div
                  className="absolute inset-0 rounded-[2px] z-10"
                  style={{ backgroundColor: "#5A4BDA" }}
                >
                  {/* Checkmark SVG */}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute inset-0 z-10"
                  >
                    <path
                      d="M13.3333 4L6 11.3333L2.66667 8"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            ) : (
              <div
                className="bg-white border border-solid rounded-[2px] shrink-0 size-[16px] z-10"
                style={{
                  borderColor: "#42424D",
                  backgroundColor: "#09090B",
                }}
              />
            )}
          </div>
        </div>
      </div>
      {/* Label */}
      <div className="flex flex-[1_0_0] flex-col font-['Reddit_Sans',sans-serif] font-normal justify-center leading-[0] min-h-px min-w-px relative shrink-0 text-[16px] z-10">
        <p
          className="leading-[24px] whitespace-pre-wrap"
          style={{ color: "#BFBFBF" }}
        >
          {label}
        </p>
      </div>
    </div>
  );
};

// Custom TextArea Component matching Figma design
interface CustomTextAreaProps {
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
}

const CustomTextArea = ({
  placeholder = "Type your reason here..",
  value,
  onChange,
}: CustomTextAreaProps) => {
  return (
    <div className="flex flex-col gap-[4px] items-end relative rounded-[4px] shrink-0 w-full z-10">
      <div
        className="border border-solid flex gap-[8px] h-[80px] items-start max-h-[200px] min-h-[80px] px-[16px] py-[12px] relative rounded-[4px] shrink-0 w-full z-10"
        style={{
          borderColor: "#5A5A6C",
          backgroundColor: "#09090B",
        }}
      >
        <div className="flex flex-[1_0_0] flex-col gap-0 items-start min-h-px min-w-px relative shrink-0 w-full z-10">
          <div className="flex flex-col isolate items-start pb-[24px] pt-0 px-0 relative rounded-[4px] shrink-0 w-full">
            {/* Textarea */}
            <textarea
              value={value}
              onChange={onChange}
              placeholder={placeholder}
              className="w-full bg-transparent border-none outline-none resize-none font-['Reddit_Sans',sans-serif] font-normal leading-[24px] text-[16px] placeholder:text-[#777777] z-10 relative"
              style={{ color: "#777777" }}
              rows={3}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const FeedbackModal = ({
  onSubmit,
  onClose,
  onBack,
  type = "LIVE_YT_POLL",
  typeId,
}: FeedbackModalProps) => {
  const [rating, setRating] = useState<number>(0);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [additionalComments, setAdditionalComments] = useState<string>("");
  const [ratingTags, setRatingTags] = useState<{
    rating_0?: { prompt: string; options: FeedbackOption[] };
    rating_6?: { prompt: string; options: FeedbackOption[] };
  } | null>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [hasFetched, setHasFetched] = useState(false);
  const hasAutoSubmittedRef = useRef(false);

  // Fetch feedback tags from new unified API on component mount
  useEffect(() => {
    const fetchFeedbackTags = async () => {
      try {
        const tagsData = await getFeedbackTags(FeedbackTypes.POLLS);

        // Convert API response to internal format with FeedbackOption[]
        const convertedTags: {
          rating_0?: { prompt: string; options: FeedbackOption[] };
          rating_6?: { prompt: string; options: FeedbackOption[] };
        } = {};

        if (tagsData.rating_0) {
          convertedTags.rating_0 = {
            prompt: tagsData.rating_0.prompt,
            options: tagsData.rating_0.options.map((optionLabel, index) => ({
              id: `rating_0-${index}-${optionLabel.toLowerCase().replace(/\s+/g, "-")}`,
              label: optionLabel,
            })),
          };
        }

        if (tagsData.rating_6) {
          convertedTags.rating_6 = {
            prompt: tagsData.rating_6.prompt,
            options: tagsData.rating_6.options.map((optionLabel, index) => ({
              id: `rating_6-${index}-${optionLabel.toLowerCase().replace(/\s+/g, "-")}`,
              label: optionLabel,
            })),
          };
        }

        setRatingTags(convertedTags);
      } catch (error) {
        console.error("[FeedbackModal] Error fetching feedback tags:", error);
        // On error, use null sentinel to indicate fetch failed (allows submission without tag selection)
        setRatingTags(null);
      } finally {
        setHasFetched(true);
      }
    };

    fetchFeedbackTags();
  }, []);

  // Reset auto-submit ref when rating changes
  useEffect(() => {
    hasAutoSubmittedRef.current = false;
  }, [rating]);

  // Determine which options to show based on rating (1-3 stars → rating_0, 4-6 stars → rating_6)
  const options = useMemo(() => {
    if (rating === 0) return [];

    // If tags fetch failed, return empty array (submission will be allowed without selection)
    if (ratingTags === null) return [];

    // Map star ratings to rating categories:
    // 1-3 stars → rating_0 (negative feedback)
    // 4-6 stars → rating_6 (positive feedback)
    const ratingKey = rating <= 3 ? "rating_0" : "rating_6";
    const tagsForRating = ratingTags[ratingKey]?.options || [];
    // Randomize the order of options
    return tagsForRating.sort(() => Math.random() - 0.5);
  }, [rating, ratingTags]);

  // Get section title based on rating (from API prompts)
  const sectionTitle = useMemo(() => {
    if (rating === 0) return "";

    // If tags fetch failed, use default prompt
    if (ratingTags === null) return "What did you think?";

    // Map star ratings to rating categories
    const ratingKey = rating <= 3 ? "rating_0" : "rating_6";
    return ratingTags[ratingKey]?.prompt || "What did you think?";
  }, [rating, ratingTags]);

  const handleOptionToggle = (optionId: string) => {
    setSelectedOptions((prev) =>
      prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId],
    );
  };

  // Handle close without submission - also sets 30-day cooldown
  const handleClose = async () => {
    try {
      // Get current userId and store feedback closed timestamp (30-day cooldown)
      const userId = await getCurrentUserId();
      if (userId) {
        await storeFeedbackSubmission(userId, typeId);
      }
    } catch (error) {
      console.error(
        "[FeedbackModal] ❌ Error storing feedback close timestamp:",
        error,
      );
      // Continue with close even if storage fails
    } finally {
      // Call the close callback
      onClose?.();
    }
  };

  const handleSubmit = async () => {
    if (rating === 0 || isSubmitting) return;

    try {
      setIsSubmitting(true);

      // Get selected option labels
      const selectedOptionLabels = selectedOptions
        .map((optionId) => {
          const option = (options ?? []).find((opt) => opt.id === optionId);
          return option ? option.label : null;
        })
        .filter((label): label is string => label !== null);

      // Format feedback string: selected tags with # prefix + additional comments
      const feedbackParts: string[] = [];

      // Add selected tags with # prefix, comma-separated if multiple
      if (selectedOptionLabels?.length > 0) {
        const tagsString = selectedOptionLabels
          .map((label) => `# ${label}`)
          .join(", ");
        feedbackParts.push(tagsString);
      }

      // Add additional comments if provided
      const trimmedComments = additionalComments.trim();
      if (trimmedComments) {
        feedbackParts.push(trimmedComments);
      }

      const feedbackString = feedbackParts?.join?.(" ")?.trim?.();

      // Submit rating to API if typeId is provided
      if (typeId) {
        try {
          // Get userId before API call to ensure we have it for storage
          const userId = await getCurrentUserId();

          await submitRating({
            ratingType: "Numeric",
            ratingValue: rating,
            feedback:
              feedbackString || selectedOptionLabels.length > 0
                ? selectedOptionLabels.map((label) => `# ${label}`).join(", ")
                : rating >= 4
                  ? "positive"
                  : "negative",
            type,
            typeId,
          });

          // Store feedback submission timestamp ONLY if API call succeeds
          // This ensures we don't block user from giving feedback if API fails
          if (userId) {
            await storeFeedbackSubmission(userId, typeId);
          } else {
            console.warn(
              "[FeedbackModal] ⚠️ userId not available, feedback won't be stored for cooldown",
            );
          }
        } catch (error) {
          console.error("[FeedbackModal] ❌ Error submitting rating:", error);
          // Don't store feedback if API call fails - user should be able to retry
          // Continue with onSubmit callback even if API call fails
        }
      }

      // Call onSubmit callback with feedback data
      const feedbackData: FeedbackData = {
        rating,
        selectedOptions,
        additionalComments: additionalComments.trim() || undefined,
      };

      onSubmit?.(feedbackData);
    } catch (error) {
      console.error("[FeedbackModal] ❌ Error in handleSubmit:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if "Other" option is selected
  const isOtherSelected = useMemo(() => {
    return selectedOptions.some((optionId) => {
      const option = (options ?? []).find((opt) => opt.id === optionId);
      return option?.label?.toLowerCase().includes("other");
    });
  }, [selectedOptions, options]);

  // When options empty: allow submit without selection (no text fields shown)
  const hasNoOptions = (options ?? []).length === 0;

  // When rating selected and options empty (after fetch): auto-submit without showing text fields
  useEffect(() => {
    if (
      hasFetched &&
      rating > 0 &&
      hasNoOptions &&
      !isSubmitting &&
      !hasAutoSubmittedRef.current
    ) {
      hasAutoSubmittedRef.current = true;
      handleSubmit();
    }
  }, [hasFetched, rating, hasNoOptions, isSubmitting]);

  const isSubmitDisabled =
    rating === 0 ||
    isSubmitting ||
    (ratingTags !== null && !hasNoOptions && selectedOptions.length === 0) ||
    (isOtherSelected && additionalComments.trim().length === 0);

  return (
    <div className="bg-grey-white flex flex-col gap-0 items-end justify-center overflow-clip relative rounded-lg size-full">
      {/* Close Button */}
      <div className="absolute flex gap-2 items-center right-4 top-4 z-10">
        <div
          className="cursor-pointer p-2 hover:bg-grey-50 transition-colors rounded-md"
          onClick={handleClose}
          aria-label="Close feedback"
        >
          <Close />
        </div>
      </div>

      {/* Content */}
      <div className="box-border flex flex-col gap-5 items-start pb-2 pt-8 px-6 relative shrink-0 w-full">
        <div className="flex flex-col gap-6 items-center relative shrink-0 w-full">
          {/* Question and Stars */}
          <div className="flex flex-col gap-4 items-center justify-center relative shrink-0">
            <div className="flex flex-col gap-1 items-start relative shrink-0">
              <p className="font-['Reddit_Sans',sans-serif] font-semibold leading-7 relative shrink-0 text-lg text-text-heading text-center whitespace-pre-wrap max-w-[329px]">
                How was your Poll experience?
              </p>
            </div>
            <StarRating rating={rating} onRatingChange={setRating} />
          </div>

          {/* Options Section (only show if rating is selected and options exist) */}
          {rating > 0 && !hasNoOptions && (
            <div
              className="flex flex-col gap-[8px] items-center p-[16px] relative rounded-[12px] shrink-0 w-full z-10"
              style={{ backgroundColor: "#101014" }}
            >
              <p className="font-['Reddit_Sans',sans-serif] font-semibold leading-[24px] relative shrink-0 text-[16px] text-[#BFBFBF] z-10">
                {sectionTitle}
              </p>
              <div className="flex flex-col gap-[2px] items-start relative shrink-0 w-full z-10">
                {(options ?? []).map((option) => (
                  <CustomCheckbox
                    key={option.id}
                    checked={selectedOptions.includes(option.id)}
                    onChange={() => handleOptionToggle(option.id)}
                    label={option.label}
                  />
                ))}
              </div>

              {/* Text Area - Only show when "Other" is selected */}
              {selectedOptions.some((optionId) => {
                const option = (options ?? []).find(
                  (opt) => opt.id === optionId,
                );
                return option?.label?.toLowerCase().includes("other");
              }) && (
                <CustomTextArea
                  placeholder="Type your reason here.."
                  value={additionalComments}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setAdditionalComments(e.target.value)
                  }
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Submit Button - Only show when rating is selected */}
      {rating > 0 && (
        <div className="box-border flex gap-3 items-center justify-center pb-8 pt-6 px-6 relative shrink-0 w-full">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
            className={`box-border flex flex-1 h-12 items-center justify-center min-h-0 min-w-0 px-6 py-3 relative rounded-md shrink-0 transition-opacity ${
              isSubmitDisabled
                ? "bg-[#89898B] opacity-50 cursor-not-allowed"
                : "bg-[#D9D9DA] hover:opacity-90 cursor-pointer"
            }`}
          >
            <p className="font-['Reddit_Sans',sans-serif] font-semibold leading-6 relative shrink-0 text-base text-center text-[#3d3d3d]">
              {isSubmitting ? "Submitting..." : "Submit"}
            </p>
          </button>
        </div>
      )}
    </div>
  );
};
