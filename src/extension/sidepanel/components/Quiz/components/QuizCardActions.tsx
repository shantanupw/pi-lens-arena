import type { QuizCardActionsProps } from "../types";
import AttemptIcon from "./svg/Attempt.svg";

const QuizCardActions = ({
  quizState,
  isRefreshing = false,
  onResumeClick,
  onReattemptClick,
  onAttemptClick,
  onShareClick,
}: QuizCardActionsProps) => {
  if (quizState === "not-started") {
    return (
      <div className="flex w-full gap-2">
        <button
          onClick={onAttemptClick}
          className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#f8f8f8] px-4 py-2 transition-colors hover:bg-[#eeeeee]"
        >
          <img src={AttemptIcon} />
          <span className="text-xs font-semibold leading-[18px] text-[#3d3d3d]">
            Attempt Quiz
          </span>
        </button>
      </div>
    );
  }

  if (quizState === "in-progress") {
    return (
      <div className="flex w-full gap-2">
        <button
          onClick={onReattemptClick}
          disabled={isRefreshing}
          className={`flex h-9 flex-1 items-center justify-center rounded-md border border-[#3d3d3d] bg-[#101014] px-4 py-2 transition-colors ${
            isRefreshing
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:bg-[#1a1a20]"
          }`}
        >
          <span className="text-xs font-semibold leading-[18px] text-[#bfbfbf]">
            Reattempt
          </span>
        </button>
        <button
          onClick={onResumeClick}
          className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#f8f8f8] px-4 py-2 transition-colors hover:bg-[#eeeeee]"
        >
          <img src={AttemptIcon} />
          <span className="text-xs font-semibold leading-[18px] text-[#3d3d3d]">
            Resume
          </span>
        </button>
      </div>
    );
  }

  if (quizState === "completed") {
    return (
      <div className="flex w-full gap-2">
        <button
          onClick={onReattemptClick}
          className="flex h-9 flex-1 items-center justify-center rounded-md border border-[#3d3d3d] bg-[#101014] px-4 py-2 transition-colors cursor-pointer hover:bg-[#1a1a20]"
        >
          <span className="text-xs font-semibold leading-[18px] text-[#bfbfbf]">
            Reattempt
          </span>
        </button>
        <button
          onClick={onShareClick}
          className="flex h-9 flex-1 items-center justify-center rounded-md bg-[#7c58f1]/10 border border-[#7c58f1]/30 px-4 py-2 transition-colors cursor-pointer hover:bg-[#7c58f1]/20"
        >
          <span className="mr-1.5 text-xs">🔗</span>
          <span className="text-xs font-semibold leading-[18px] text-[#7c58f1]">
            Share
          </span>
        </button>
      </div>
    );
  }

  return null;
};

export default QuizCardActions;
