import { useState, useEffect } from "react";
import { getFeedbackTags } from "@/shared/services/feedback-tags.api";
import { FeedbackTypes } from "@/shared/types/feedback.types";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: FeedbackSubmitData) => void;
  isSubmitting?: boolean;
  feedbackType?: FeedbackTypes;
}

export interface FeedbackSubmitData {
  reasons: string[];
  description?: string;
}

const FeedbackModal = (props: FeedbackModalProps) => {
  const {
    isOpen,
    onClose,
    onSubmit,
    isSubmitting = false,
    feedbackType = FeedbackTypes.RESOURCE_ITEM,
  } = props;
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [otherReason, setOtherReason] = useState("");
  const [feedbackOptions, setFeedbackOptions] = useState<string[]>([]);
  const [feedbackPrompt, setFeedbackPrompt] =
    useState<string>("What went wrong?");
  const [supportsTextInput, setSupportsTextInput] = useState<boolean>(false);
  const [hasFetched, setHasFetched] = useState(false);

  // Fetch feedback tags from API when modal opens or feedbackType changes
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setHasFetched(false);

    const fetchFeedbackTags = async () => {
      try {
        const tagsData = await getFeedbackTags(feedbackType);

        // Check if this effect has been cancelled
        if (cancelled) return;

        // Use rating_0 data for downvote feedback (negative feedback)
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
        console.error("[FeedbackModal] Error fetching feedback tags:", error);

        // Check if this effect has been cancelled
        if (cancelled) return;

        // Fallback to text-only input on error
        setFeedbackOptions(["Other"]);
        setFeedbackPrompt("What went wrong?");
        setSupportsTextInput(true);
      } finally {
        if (!cancelled) setHasFetched(true);
      }
    };

    fetchFeedbackTags();

    return () => {
      cancelled = true;
    };
  }, [isOpen, feedbackType]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedReasons([]);
      setOtherReason("");
    }
  }, [isOpen]);

  // When options empty: auto-submit without showing text fields (Resources is always thumbs down)
  useEffect(() => {
    if (isOpen && hasFetched && feedbackOptions.length === 0) {
      onSubmit({ reasons: [], description: "negative" });
    }
  }, [isOpen, hasFetched, feedbackOptions.length, onSubmit]);

  if (!isOpen) return null;

  // When options empty: auto-submit runs via useEffect - don't render modal (no text fields)
  const hasNoOptions = feedbackOptions.length === 0;
  if (hasFetched && hasNoOptions) return null;

  // Check if any option that triggers text input is selected
  // Common triggers: "Other", "Others" - check if supportsTextInput is enabled
  const hasTextInputOption = feedbackOptions.some((opt) =>
    ["Other", "Others"].includes(opt),
  );
  const showTextarea =
    supportsTextInput &&
    hasTextInputOption &&
    selectedReasons.some((r) => ["Other", "Others"].includes(r));

  const isOthersSelectedWithoutText = showTextarea && !otherReason.trim();

  const handleReasonToggle = (reason: string) => {
    setSelectedReasons((prev) =>
      prev.includes(reason)
        ? prev.filter((r) => r !== reason)
        : [...prev, reason],
    );
  };

  const handleSubmit = () => {
    // Build description from selected reasons or free-form text
    let description = selectedReasons.join(", ");
    if (showTextarea && otherReason.trim()) {
      // Replace "Other" or "Others" with actual text input
      description = selectedReasons
        .map((r) => (["Other", "Others"].includes(r) ? otherReason.trim() : r))
        .join(", ");
    }

    onSubmit({
      reasons: selectedReasons,
      description: description || undefined,
    });
  };

  const handleClose = () => {
    // Reset state on close
    setSelectedReasons([]);
    setOtherReason("");
    onClose();
  };

  // Require selection (we return early when options empty, so no hasNoOptions case here)
  const hasValidSelection =
    selectedReasons.length > 0 ||
    (supportsTextInput && otherReason.trim().length > 0);
  const isSubmitDisabled =
    isSubmitting || !hasValidSelection || isOthersSelectedWithoutText;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={handleClose} />

      {/* Modal Content */}
      <div className="relative mx-4 w-full max-w-sm bg-grey-10 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="pt-6 pb-4 px-4">
          <h2 className="text-xl font-semibold text-text-heading text-center">
            {feedbackPrompt}
          </h2>
        </div>

        {/* Feedback Reasons */}
        <div className="px-4 mb-4 max-h-[50vh] overflow-y-auto">
          <div className="flex flex-col gap-4">
            {feedbackOptions.map((reason) => (
              <label
                key={reason}
                className="flex items-center gap-3 cursor-pointer"
                onClick={() => handleReasonToggle(reason)}
              >
                <div
                  className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-colors ${
                    selectedReasons.includes(reason)
                      ? "bg-primary-400 border-primary-400"
                      : "border-grey-300 bg-transparent"
                  }`}
                >
                  {selectedReasons.includes(reason) && <CheckIcon />}
                </div>
                <span className="text-base text-text-heading">{reason}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Other Reason Textarea - Only show when "Others" is selected */}
        {showTextarea && (
          <div className="px-4 mb-2">
            <textarea
              value={otherReason}
              onChange={(e) => setOtherReason(e.target.value)}
              placeholder="Enter your feedback here..."
              className="w-full h-24 px-4 py-3 bg-grey-50 border border-grey-200 rounded-xl text-base text-text-heading placeholder:text-text-option resize-none focus:outline-none focus:border-primary-400"
            />
            <p className="text-sm text-text-option mt-2 flex items-center gap-1">
              <InfoIcon />
              This is mandatory when 'Others' is selected!
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="px-4 pb-6 pt-4 flex gap-3">
          <button
            onClick={handleClose}
            className="flex-1 py-3.5 px-4 font-semibold rounded-xl transition-colors bg-grey-200 text-text-heading hover:bg-grey-300"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
            className={`flex-1 py-3.5 px-4 font-semibold rounded-xl transition-colors ${
              isSubmitDisabled
                ? "bg-grey-200 text-text-option cursor-not-allowed"
                : "bg-grey-900 text-grey-6 hover:bg-grey-300 hover:text-text-heading"
            }`}
          >
            {isSubmitting ? "Submitting..." : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
};

// Check Icon for checkboxes
const CheckIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
  >
    <path
      d="M3 7L6 10L11 4"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Info Icon for mandatory field hint
const InfoIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
  >
    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M8 7V11"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="8" cy="5" r="0.75" fill="currentColor" />
  </svg>
);

export default FeedbackModal;
