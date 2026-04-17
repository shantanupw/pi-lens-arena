import QuizAchievementBadge from "../Quiz/components/QuizAchievementBadge";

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
  /** Called when user taps "Challenge a Friend" after finishing */
  onChallengeClick?: () => void;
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
  onChallengeClick,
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

  const accuracyPct =
    correctCount + incorrectCount > 0
      ? Math.round(
          (correctCount / (correctCount + incorrectCount)) * 100,
        )
      : 0;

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
        <div className="mx-4 mb-4 bg-grey-200 rounded-xl p-4">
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

        {/* Achievement Badge — only on finish variant */}
        {isFinishVariant && (
          <div className="mx-4 mb-4">
            <QuizAchievementBadge
              correctCount={correctCount}
              totalQuestions={totalQuestions}
            />
          </div>
        )}

        {/* Challenge a Friend — only on finish variant */}
        {isFinishVariant && (
          <div className="mx-4 mb-4">
            <button
              onClick={() => {
                onConfirm(); // Finish the quiz first
                onChallengeClick?.();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#8B7BF7] to-[#6C5CE7] text-white font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              <ChallengeIcon />
              <span>
                Challenge a Friend
                {accuracyPct > 0 && (
                  <span className="ml-1 font-normal opacity-80">
                    — beat my {accuracyPct}%!
                  </span>
                )}
              </span>
            </button>
            <p className="text-[11px] text-text-option text-center mt-1.5">
              Share this quiz with a friend and see who scores higher
            </p>
          </div>
        )}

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

// Challenge Icon
const ChallengeIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M16 21V19C16 17.9391 15.5786 16.9217 14.8284 16.1716C14.0783 15.4214 13.0609 15 12 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle
      cx="8.5"
      cy="7"
      r="4"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20 8V14"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M23 11H17"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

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
