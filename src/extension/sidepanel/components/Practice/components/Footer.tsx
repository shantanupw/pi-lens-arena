import { AnswerState } from "../types";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckIcon,
  SolutionEyeIcon,
} from "./Icons";

interface FooterProps {
  answerState: AnswerState;
  currentQuestionIndex: number;
  isFinalQuestion: boolean;
  selectedOptionsCount: number;
  isNumeric: boolean;
  hasNumericValue: boolean;
  isSubmittingAnswer?: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onExit: () => void;
  onSubmit: () => void;
  onShowSolution: () => void;
}

const Footer = ({
  answerState,
  currentQuestionIndex,
  isFinalQuestion,
  selectedOptionsCount,
  isNumeric,
  hasNumericValue,
  isSubmittingAnswer = false,
  onPrevious,
  onNext,
  onExit,
  onSubmit,
  onShowSolution,
}: FooterProps) => {
  const showAnsweredState = answerState !== AnswerState.UNANSWERED;

  if (showAnsweredState) {
    return (
      <div
        className={`p-4 ${
          answerState === AnswerState.CORRECT ? "bg-[#0F2E1F]" : "bg-[#2E1414]"
        }`}
      >
        <div className="mb-4">
          {answerState === AnswerState.CORRECT ? (
            <span className="text-secondary-green-400 font-semibold text-lg">
              Correct answer
            </span>
          ) : (
            <span className="text-auxillary-red-400 font-semibold text-lg">
              Incorrect answer
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onPrevious}
            disabled={currentQuestionIndex === 0}
            className={`flex items-center justify-center w-12 h-12 rounded-lg border transition-colors ${
              currentQuestionIndex === 0
                ? "border-grey-200 bg-grey-50 opacity-50 cursor-not-allowed"
                : "border-grey-200 bg-grey-50 hover:bg-grey-200"
            }`}
          >
            <ChevronLeftIcon />
          </button>

          <button
            onClick={onShowSolution}
            className="flex-1 flex items-center justify-center gap-2 bg-grey-50 text-text-heading font-semibold py-3 px-4 rounded-lg border border-grey-200 hover:bg-grey-200 transition-colors"
          >
            <SolutionEyeIcon />
            <span>Show Solution</span>
          </button>

          {isFinalQuestion ? (
            <button
              onClick={onExit}
              className="flex items-center justify-center w-12 h-12 rounded-lg bg-white text-black hover:bg-gray-100 transition-colors"
            >
              <CheckIcon />
            </button>
          ) : (
            <button
              onClick={onNext}
              className="flex items-center justify-center w-12 h-12 rounded-lg border border-grey-200 bg-grey-50 hover:bg-grey-200 transition-colors"
            >
              <ChevronRightIcon />
            </button>
          )}
        </div>
      </div>
    );
  }

  const canSubmit = isNumeric ? hasNumericValue : selectedOptionsCount > 0;

  return (
    <div className="p-4 border-t border-grey-200">
      <div className="flex items-center gap-3">
        <button
          onClick={onPrevious}
          disabled={currentQuestionIndex === 0}
          className={`flex items-center justify-center w-12 h-12 rounded-lg border transition-colors ${
            currentQuestionIndex === 0
              ? "border-grey-200 bg-grey-50 opacity-50 cursor-not-allowed"
              : "border-grey-200 bg-grey-50 hover:bg-grey-200"
          }`}
        >
          <ChevronLeftIcon />
        </button>

        {canSubmit ? (
          <button
            onClick={onSubmit}
            disabled={isSubmittingAnswer}
            className={`flex-1 flex items-center justify-center gap-2 bg-white text-grey-6 font-semibold py-3 px-4 rounded-lg transition-colors ${
              isSubmittingAnswer
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-grey-900"
            }`}
          >
            <span>{isSubmittingAnswer ? "Submitting..." : "Submit Answer"}</span>
          </button>
        ) : (
          <div className="flex-1" />
        )}

        {isFinalQuestion ? (
          <button
            onClick={onExit}
            className="flex items-center justify-center w-12 h-12 rounded-lg bg-white text-black hover:bg-gray-100 transition-colors"
          >
            <CheckIcon />
          </button>
        ) : (
          <button
            onClick={onNext}
            className="flex items-center justify-center w-12 h-12 rounded-lg border border-grey-200 bg-grey-50 hover:bg-grey-200 transition-colors"
          >
            <ChevronRightIcon />
          </button>
        )}
      </div>
    </div>
  );
};

export default Footer;
