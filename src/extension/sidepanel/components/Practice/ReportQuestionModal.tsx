import { useState, useEffect } from "react";
import { REPORT_REASONS } from "@/shared/constants/constants";
import { getFeedbackTags } from "@/shared/services/feedback-tags.api";
import { FeedbackTypes } from "@/shared/types/feedback.types";

type ReportType = "question" | "explanation";

interface ReportQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ReportQuestionSubmitData) => void;
  isSubmitting?: boolean;
  type?: ReportType;
}

export interface ReportQuestionSubmitData {
  type: ReportType;
  rating: 0; // Always 0 for report (downvote)
  reason?: string;
}

const ReportQuestionModal = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  type = "question",
}: ReportQuestionModalProps) => {
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [otherReason, setOtherReason] = useState("");
  const [feedbackOptions, setFeedbackOptions] = useState<string[]>(
    [...REPORT_REASONS],
  );
  const [feedbackPrompt, setFeedbackPrompt] =
    useState<string>("Tell us about the issue");
  const [supportsTextInput, setSupportsTextInput] = useState<boolean>(true);
  const [hasFetched, setHasFetched] = useState(false);

  // Fetch feedback tags from API when modal opens (REPORT_QUESTION type)
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setHasFetched(false);

    const fetchFeedbackTags = async () => {
      try {
        const tagsData = await getFeedbackTags(FeedbackTypes.REPORT_QUESTION);

        if (cancelled) return;

        if (tagsData.rating_0) {
          setFeedbackOptions(tagsData.rating_0.options ?? []);
          setFeedbackPrompt(tagsData.rating_0.prompt);
          setSupportsTextInput(tagsData.rating_0.supportsTextInput ?? true);
        }
        // Fallback: keep REPORT_REASONS (already set as initial state)
      } catch (error) {
        console.error(
          "[ReportQuestionModal] Error fetching feedback tags:",
          error,
        );
        if (cancelled) return;
        // Fallback: keep REPORT_REASONS
      } finally {
        if (!cancelled) setHasFetched(true);
      }
    };

    fetchFeedbackTags();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedReasons([]);
      setOtherReason("");
    }
  }, [isOpen]);

  // When options empty: auto-submit without showing text fields (report is always negative)
  useEffect(() => {
    if (isOpen && hasFetched && feedbackOptions.length === 0) {
      onSubmit({ type, rating: 0, reason: "negative" });
    }
  }, [isOpen, hasFetched, feedbackOptions.length, type, onSubmit]);

  if (!isOpen) return null;

  // When options empty: don't render modal (auto-submit runs via useEffect)
  if (hasFetched && feedbackOptions.length === 0) return null;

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
        : [...prev, reason]
    );
  };

  const handleSubmit = () => {
    // Build reason string from selected reasons
    let reason = selectedReasons.join(", ");
    if (showTextarea && otherReason.trim()) {
      reason = selectedReasons
        .map((r) => (["Other", "Others"].includes(r) ? otherReason.trim() : r))
        .join(", ");
    }

    onSubmit({
      type,
      rating: 0, // Always 0 for report
      reason: reason || undefined,
    });

    // Clear state after submission
    setSelectedReasons([]);
    setOtherReason("");
  };

  const handleClose = () => {
    // Reset state on close
    setSelectedReasons([]);
    setOtherReason("");
    onClose();
  };

  const isSubmitDisabled =
    isSubmitting || selectedReasons.length === 0 || isOthersSelectedWithoutText;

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
            {isSubmitting ? "Submitting..." : "Submit"}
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

export default ReportQuestionModal;
