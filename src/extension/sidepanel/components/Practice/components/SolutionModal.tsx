import { SolutionEyeIcon, CloseIcon, ThumbsUpIcon, ThumbsDownIcon } from "./Icons";
import MathRenderer from "./MathRenderer";

type FeedbackType = "upvote" | "downvote";

interface SolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  solution: string;
  onFeedbackClick?: (type: FeedbackType) => void;
}

const SolutionModal = ({ isOpen, onClose, solution, onFeedbackClick }: SolutionModalProps) => {
  if (!isOpen) return null;

  const handleFeedbackClick = (type: FeedbackType) => {
    onFeedbackClick?.(type);
  };

  // Check if actual solution content is available
  const hasSolution = solution && 
    solution.trim() !== "" && 
    solution !== "Solution not available for this question." &&
    solution !== "Solution not available" &&
    !solution.toLowerCase().includes("not available");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative mx-4 w-full max-w-md bg-grey-50 rounded-2xl border border-grey-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-grey-200">
          <div className="flex items-center gap-2">
            <SolutionEyeIcon />
            <span className="text-lg font-semibold text-text-heading">
              See Solution
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-grey-200 rounded-lg transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Solution Content */}
        <div className="p-4 max-h-[300px] overflow-y-auto">
          <MathRenderer
            html={solution}
            className="text-sm text-text-body leading-relaxed whitespace-pre-wrap"
          />
        </div>

        {/* Feedback Section - Only show when actual solution is available */}
        {hasSolution && (
          <div className="px-4 py-3 border-t border-grey-200">
            <div className="flex flex-col items-center gap-2">
              <p className="text-base font-semibold text-text-heading">
                How was your experience?
              </p>
              <p className="text-sm text-text-body">
                Your rating will help us improve
              </p>
              <div className="flex items-center gap-4 mt-1">
                <button
                  onClick={() => handleFeedbackClick("upvote")}
                  className="p-2 rounded-lg transition-colors hover:bg-grey-200"
                >
                  <ThumbsUpIcon />
                </button>
                <button
                  onClick={() => handleFeedbackClick("downvote")}
                  className="p-2 rounded-lg transition-colors hover:bg-grey-200"
                >
                  <ThumbsDownIcon />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-grey-200">
          <button
            onClick={onClose}
            className="w-full py-3 px-4 bg-grey-200 text-text-heading font-semibold rounded-lg hover:bg-grey-300 transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default SolutionModal;
