import { createPortal } from "react-dom";

import FeedbackCheckIcon from "../../assets/FeedbackCheckIcon";
import FeedbackHintInfoIcon from "../../assets/FeedbackHintInfoIcon";

interface AssistantFeedbackModalProps {
  isOpen: boolean;
  selectedReasons: string[];
  otherReason: string;
  onReasonToggle: (reason: string) => void;
  onOtherReasonChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void | Promise<void>;
  isSubmitting?: boolean;
}

const FEEDBACK_PROMPT = "Please tell us what went wrong";
const FEEDBACK_OPTIONS = [
  "Incorrect answer",
  "Took too much time",
  "Formatting issues (formula / equations)",
  "Voice issues",
  "Couldn't understand the question",
  "Other",
];

const AssistantFeedbackModal = (props: AssistantFeedbackModalProps) => {
  const {
    isOpen,
    selectedReasons,
    otherReason,
    onReasonToggle,
    onOtherReasonChange,
    onClose,
    onSubmit,
    isSubmitting = false,
  } = props;

  const isOthersSelected = selectedReasons.includes("Other");
  const isOthersSelectedWithoutText = isOthersSelected && !otherReason.trim();
  const isSubmitDisabled =
    isSubmitting || selectedReasons.length === 0 || isOthersSelectedWithoutText;

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      <div className="relative mx-4 w-full max-w-sm overflow-hidden rounded-2xl bg-grey-10">
        <div className="px-4 pt-6 pb-4">
          <h2 className="text-center text-xl font-semibold text-text-heading">
            {FEEDBACK_PROMPT}
          </h2>
        </div>

        <div className="mb-4 max-h-[50vh] overflow-y-auto px-4">
          <div className="flex flex-col gap-4">
            {FEEDBACK_OPTIONS.map((reason) => (
              <button
                key={reason}
                type="button"
                className="flex items-center gap-3 text-left"
                onClick={() => onReasonToggle(reason)}
              >
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded border-2 transition-colors ${
                    selectedReasons.includes(reason)
                      ? "border-primary-400 bg-primary-400"
                      : "border-grey-300 bg-transparent"
                  }`}
                >
                  {selectedReasons.includes(reason) ? <FeedbackCheckIcon /> : null}
                </div>
                <span className="text-base text-text-heading">{reason}</span>
              </button>
            ))}
          </div>
        </div>

        {isOthersSelected ? (
          <div className="mb-2 px-4">
            <textarea
              value={otherReason}
              onChange={(event) => {
                onOtherReasonChange(event.target.value);
              }}
              placeholder="Enter your feedback here..."
              className="h-24 w-full resize-none rounded-xl border border-grey-200 bg-grey-50 px-4 py-3 text-base text-text-heading placeholder:text-text-option focus:border-primary-400 focus:outline-none"
            />
            <p className="mt-2 flex items-center gap-1 text-sm text-text-option">
              <FeedbackHintInfoIcon />
              This is mandatory when 'Other' is selected!
            </p>
          </div>
        ) : null}

        <div className="flex gap-3 px-4 pt-4 pb-6">
          <button
            type="button"
            className="flex-1 rounded-xl bg-grey-200 px-4 py-3.5 font-semibold text-text-heading transition-colors hover:bg-grey-300"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`flex-1 rounded-xl px-4 py-3.5 font-semibold transition-colors ${
              isSubmitDisabled
                ? "cursor-not-allowed bg-grey-200 text-text-option"
                : "bg-grey-900 text-grey-6 hover:bg-grey-300 hover:text-text-heading"
            }`}
            onClick={onSubmit}
            disabled={isSubmitDisabled}
          >
            {isSubmitting ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default AssistantFeedbackModal;
