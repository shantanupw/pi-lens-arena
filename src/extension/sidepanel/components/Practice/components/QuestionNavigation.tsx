import { GridIcon, ReportIcon } from "./Icons";

interface Question {
  id: string;
  questionNumber: number;
  year?: string;
  questionText: string;
  questionImage?: string;
  options: Array<{ id: string; label: string; text: string }>;
  correctAnswerIds: string[];
  questionType: string;
  solution?: string;
}

interface QuestionNavProps {
  totalQuestions: number;
  currentQuestion?: Question;
  progress: number;
  attemptedCount: number;
  elapsedSeconds: number;
  totalTimeSeconds: number;
  onOpenLegend: () => void;
  onReport: () => void;
  onEndSubmit: () => void;
}

/**
 * Format seconds into MM:SS display string
 */
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const TimerIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
  >
    <circle
      cx="12"
      cy="13"
      r="8"
      stroke="currentColor"
      strokeWidth="2"
    />
    <path
      d="M12 9V13L15 15"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9 2H15"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const QuestionNavigation = ({
  totalQuestions,
  currentQuestion,
  progress,
  attemptedCount,
  elapsedSeconds,
  totalTimeSeconds,
  onOpenLegend,
  onReport,
  onEndSubmit,
}: QuestionNavProps) => {
  if (!totalQuestions || !currentQuestion) return null;

  const timeRemaining = Math.max(0, totalTimeSeconds - elapsedSeconds);
  const timeRatio = totalTimeSeconds > 0 ? timeRemaining / totalTimeSeconds : 1;
  const isTimeLow = timeRatio < 0.2;

  return (
    <>
      <div className="flex items-center justify-between px-4 pb-2">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={onOpenLegend}
        >
          <GridIcon />
          <span className="text-base font-semibold text-text-heading">
            Q{currentQuestion.questionNumber}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onEndSubmit}
            className="px-4 py-2 bg-grey-50 text-text-heading font-semibold text-sm rounded-lg border border-grey-200 hover:bg-grey-200 transition-colors"
          >
            End & Submit
          </button>
          <div className="cursor-pointer p-2" onClick={onReport}>
            <ReportIcon />
          </div>
        </div>
      </div>

      {/* Progress info row */}
      <div className="flex items-center justify-between px-4 pb-1.5">
        <span className="text-xs font-medium text-text-option">
          {attemptedCount} of {totalQuestions} questions
        </span>
        {totalTimeSeconds > 0 && (
          <span
            className={`flex items-center gap-1 text-xs font-medium ${
              isTimeLow
                ? "text-auxillary-red-400 quiz-pulse-glow"
                : "text-text-option"
            }`}
          >
            <TimerIcon />
            {formatTime(timeRemaining)} left
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-grey-200 mx-4 rounded-full overflow-hidden">
        <div
          className="h-full bg-secondary-green-400 quiz-progress-fill rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>
    </>
  );
};

export default QuestionNavigation;
