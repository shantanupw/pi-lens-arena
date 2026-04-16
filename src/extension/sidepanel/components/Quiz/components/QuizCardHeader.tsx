import type { QuizCardHeaderProps, QuizScoreBadgeProps } from "../types";
import QuizIcon from "./svg/QuizIcon.svg";
const QuizScoreBadge = ({
  correctCount,
  totalQuestions,
}: QuizScoreBadgeProps) => {
  return (
    <div className="flex shrink-0 flex-col items-end justify-center rounded-lg bg-[#101014] px-4 py-2 self-stretch">
      <div className="flex items-baseline text-center text-[#3ccb7f]">
        <span className="text-2xl font-bold leading-[22px]">
          {correctCount}
        </span>
        <span className="text-xs font-normal leading-[18px]">
          /{totalQuestions}
        </span>
      </div>
    </div>
  );
};

const QuizCardHeader = ({
  totalQuestions,
  videoTitle,
  quizState,
  correctCount = 0,
  quizOrder,
}: QuizCardHeaderProps) => {
  const quizLabel = quizOrder ? `Quiz ${quizOrder}` : "Quiz";

  return (
    <div className="flex w-full items-start gap-3">
      <img src={QuizIcon} />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-normal leading-[18px] text-[#BFBFBF]">
            {quizLabel}
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <p className="text-base font-semibold leading-6 text-[#D9D9DA]">
            {totalQuestions} Questions
          </p>
          {videoTitle && (
            <p className="h-[18px] overflow-hidden text-ellipsis whitespace-nowrap text-xs font-normal leading-[18px] text-[#BFBFBF]">
              {videoTitle}
            </p>
          )}
        </div>
      </div>

      {quizState === "completed" && (
        <QuizScoreBadge
          correctCount={correctCount}
          totalQuestions={totalQuestions}
        />
      )}
    </div>
  );
};

export default QuizCardHeader;
