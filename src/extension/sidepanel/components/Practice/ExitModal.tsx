type ExitModalVariant = "finish" | "exit";

interface ExitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  notAnsweredCount: number;
  variant?: ExitModalVariant;
}

const ExitModal = ({
  isOpen,
  onClose,
  onConfirm,
  totalQuestions,
  correctCount,
  incorrectCount,
  notAnsweredCount,
  variant = "finish",
}: ExitModalProps) => {
  if (!isOpen) return null;

  const isFinishVariant = variant === "finish";
  const title = isFinishVariant ? "Finish?" : "Exit Quiz";
  const subtitle = isFinishVariant
    ? "You can reattempt it later."
    : "Progress saved. Resume anytime.";

  // Button configuration based on variant
  const secondaryButtonText = isFinishVariant ? "Cancel" : "Exit";
  const primaryButtonText = isFinishVariant ? "Finish" : "Continue quiz";
  const onSecondaryClick = isFinishVariant ? onClose : onConfirm;
  const onPrimaryClick = isFinishVariant ? onConfirm : onClose;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative mx-4 w-full max-w-sm bg-grey-50 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="relative pt-6 px-4">
          <h2 className="text-xl font-semibold text-text-heading text-center">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="absolute right-4 top-6 p-1 hover:bg-grey-200 rounded-lg transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Subtitle */}
        <p className="text-sm text-text-body text-center px-4 mb-6">
          {subtitle}
        </p>

        {/* Stats Card */}
        <div className="mx-4 mb-6 bg-grey-200 rounded-xl p-4">
          {/* Total Questions */}
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
              <GridIcon />
              <span className="text-sm text-text-heading">Total Questions</span>
            </div>
            <span className="text-sm font-semibold text-text-heading">
              {totalQuestions}
            </span>
          </div>

          {/* Correct */}
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded bg-secondary-green-400" />
              <span className="text-sm text-text-heading">Correct</span>
            </div>
            <span className="text-sm font-semibold text-text-heading">
              {correctCount}
            </span>
          </div>

          {/* Incorrect */}
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded bg-auxillary-red-400" />
              <span className="text-sm text-text-heading">Incorrect</span>
            </div>
            <span className="text-sm font-semibold text-text-heading">
              {incorrectCount}
            </span>
          </div>

          {/* Not Answered */}
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded border-2 border-grey-300 bg-transparent" />
              <span className="text-sm text-text-heading">Not Answered</span>
            </div>
            <span className="text-sm font-semibold text-text-heading">
              {notAnsweredCount}
            </span>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-4 pb-6 flex gap-3">
          <button
            onClick={onSecondaryClick}
            className="flex-none w-24 py-3 px-4 bg-grey-200 text-text-heading font-semibold rounded-lg hover:bg-grey-300 transition-colors"
          >
            {secondaryButtonText}
          </button>
          <button
            onClick={onPrimaryClick}
            className="flex-1 py-3 px-4 bg-white text-grey-6 font-semibold rounded-lg hover:bg-grey-100 transition-colors"
          >
            {primaryButtonText}
          </button>
        </div>
      </div>
    </div>
  );
};

// Grid Icon for Total Questions
const GridIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
  >
    <rect x="1" y="1" width="6" height="6" rx="1" fill="#D9D9DA" />
    <rect x="9" y="1" width="6" height="6" rx="1" fill="#D9D9DA" />
    <rect x="1" y="9" width="6" height="6" rx="1" fill="#D9D9DA" />
    <rect x="9" y="9" width="6" height="6" rx="1" fill="#D9D9DA" />
  </svg>
);

// Close Icon
const CloseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M18 6L6 18M6 6L18 18"
      stroke="#D9D9DA"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default ExitModal;
