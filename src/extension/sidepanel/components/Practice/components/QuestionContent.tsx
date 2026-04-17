import { useRef, useEffect } from "react";
import { AnswerState, QuestionType } from "../types";
import MathRenderer from "./MathRenderer";

interface Option {
  id: string;
  label: string;
  text: string;
}

interface Question {
  id: string;
  questionNumber: number;
  year?: string;
  questionText: string;
  questionImage?: string;
  options: Option[];
  correctAnswerIds: string[];
  questionType: QuestionType;
  solution?: string;
  correctAnswer?: string;
}

interface QuestionContentProps {
  isLoading: boolean;
  loadError: string | null;
  totalQuestions: number;
  currentQuestion?: Question;
  selectedOptions: string[];
  answerState: AnswerState;
  onOptionSelect: (optionId: string) => void;
  numericValue?: string;
  onNumericChange?: (value: string) => void;
  showNumericValidationError?: boolean;
}

const QuestionContent = ({
  isLoading,
  loadError,
  totalQuestions,
  currentQuestion,
  selectedOptions,
  answerState,
  onOptionSelect,
  numericValue,
  onNumericChange,
  showNumericValidationError,
}: QuestionContentProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (
      currentQuestion?.questionType === QuestionType.NUMERIC &&
      answerState === AnswerState.UNANSWERED &&
      inputRef.current &&
      !inputRef.current.disabled
    ) {
      inputRef.current.focus();
    }
  }, [currentQuestion?.questionType, answerState]);

  if (!totalQuestions || !currentQuestion) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-auto p-4">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <span className="text-sm text-text-body text-center">
            {isLoading
              ? "Loading questions..."
              : loadError || "No questions available for this quiz."}
          </span>
        </div>
      </div>
    );
  }

  const getOptionStyles = (optionId: string) => {
    const isSelected = selectedOptions.includes(optionId);
    const isCorrectOption = currentQuestion.correctAnswerIds.includes(optionId);

    if (answerState === AnswerState.UNANSWERED) {
      if (isSelected) {
        return {
          container: "border-white bg-grey-50 border-b-[3px]",
          label: "border-white bg-[#B3B3BC] text-[#09090B]",
          radio: "border-white",
          radioInner: "bg-white",
        };
      }
      return {
        container: "border-grey-200 bg-grey-10 hover:border-grey-300",
        label: "border-grey-300 bg-grey-50 text-text-body",
        radio: "border-grey-300",
        radioInner: "bg-transparent",
      };
    }

    if (answerState === AnswerState.CORRECT) {
      // When answer is correct, highlight the correct option (which is also the selected one)
      if (isCorrectOption) {
        return {
          container: "border-secondary-green-400 bg-[#0F2E1F] border-b-[3px]",
          label:
            "border-secondary-green-400 bg-secondary-green-400 text-grey-6",
          radio: "border-secondary-green-400",
          radioInner: "bg-secondary-green-400",
        };
      }
      return {
        container: "border-grey-200 bg-grey-10 opacity-50",
        label: "border-grey-300 bg-grey-50 text-text-body",
        radio: "border-grey-300",
        radioInner: "bg-transparent",
      };
    }

    if (answerState === AnswerState.INCORRECT) {
      if (isCorrectOption) {
        return {
          container: "border-secondary-green-400 bg-[#0F2E1F] border-b-[3px]",
          label:
            "border-secondary-green-400 bg-secondary-green-400 text-grey-6",
          radio: "border-secondary-green-400",
          radioInner: "bg-secondary-green-400",
        };
      }
      if (isSelected) {
        return {
          container: "border-auxillary-red-400 bg-[#2E1414] border-b-[3px]",
          label: "border-auxillary-red-400 bg-auxillary-red-400 text-white",
          radio: "border-auxillary-red-400",
          radioInner: "bg-auxillary-red-400",
        };
      }
      return {
        container: "border-grey-200 bg-grey-10 opacity-50",
        label: "border-grey-300 bg-grey-50 text-text-body",
        radio: "border-grey-300",
        radioInner: "bg-transparent",
      };
    }

    return {
      container: "border-grey-200 bg-grey-10",
      label: "border-grey-300 bg-grey-50 text-text-body",
      radio: "border-grey-300",
      radioInner: "bg-transparent",
    };
  };

  const isMultiSelect = currentQuestion.questionType === QuestionType.MULTIPLE;
  const isNumeric = currentQuestion.questionType === QuestionType.NUMERIC;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto p-4">
      {currentQuestion.year && (
        <div className="mb-3">
          <span className="text-sm text-[#8B7BF7] font-medium">
            PYQ {currentQuestion.year}
          </span>
        </div>
      )}

      {/* Question text as rich HTML with KaTeX support */}
      <MathRenderer
        html={currentQuestion.questionText}
        className="min-w-0 break-words text-base text-text-heading leading-relaxed mb-4"
      />

      {currentQuestion.questionImage && (
        <div className="flex min-w-0 justify-center mb-6">
          <img
            src={currentQuestion.questionImage}
            alt="Question diagram"
            className="max-w-full h-auto rounded-lg bg-white object-contain"
          />
        </div>
      )}

      {isNumeric ? (
        <div className="mt-4">
          <label className="block text-sm text-text-body mb-2">
            Enter your answer
          </label>
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            value={numericValue ?? ""}
            onChange={(e) => onNumericChange?.(e.target.value)}
            disabled={answerState !== AnswerState.UNANSWERED}
            className={`w-full rounded-lg border px-3 py-2 text-sm text-text-heading focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
              answerState === AnswerState.CORRECT
                ? "border-secondary-green-400 bg-[#0F2E1F]"
                : answerState === AnswerState.INCORRECT
                  ? "border-auxillary-red-400 bg-[#2E1414]"
                  : "border-grey-300 bg-grey-10"
            }`}
          />
          {showNumericValidationError &&
            answerState === AnswerState.UNANSWERED && (
              <p className="mt-1 text-sm text-auxillary-red-400">
                Please enter a valid number
              </p>
            )}
          {answerState === AnswerState.INCORRECT &&
            currentQuestion.correctAnswer && (
              <p className="mt-2 text-sm text-text-body">
                Correct answer is:{" "}
                <span className="text-secondary-green-400">
                  {currentQuestion.correctAnswer}
                </span>
              </p>
            )}
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          {currentQuestion.options.map((option) => {
            const styles = getOptionStyles(option.id);
            const isSelected = selectedOptions.includes(option.id);
            const showRadioFill =
              isSelected ||
              (answerState !== AnswerState.UNANSWERED &&
                currentQuestion.correctAnswerIds.includes(option.id));
            const showRadioDiv =
              isSelected ||
              (answerState !== AnswerState.UNANSWERED &&
                currentQuestion.correctAnswerIds.includes(option.id));

            // Determine animation class for answer reveal
            const isAnswered = answerState !== AnswerState.UNANSWERED;
            const isCorrectOption = currentQuestion.correctAnswerIds.includes(option.id);
            const shouldAnimate =
              isAnswered && (isSelected || isCorrectOption);
            const animClass = shouldAnimate ? "quiz-option-reveal" : "";
            const labelAnimClass =
              isAnswered && isCorrectOption ? "quiz-pop-in" : "";

            return (
              <button
                key={option.id}
                onClick={() => onOptionSelect(option.id)}
                disabled={isAnswered}
                className={`flex min-w-0 items-center gap-3 p-3 sm:p-4 rounded-xl border transition-all ${styles.container} ${
                  isAnswered ? "cursor-default" : ""
                } ${animClass}`}
              >
                <div
                  className={`flex shrink-0 items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border text-sm font-semibold transition-all ${styles.label} ${labelAnimClass}`}
                >
                  {option.label}
                </div>

                {/* Option text as rich HTML with KaTeX support - scrollable when equations overflow, scrollbar shows on hover */}
                <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden scrollbar-hide-hover">
                  <MathRenderer
                    html={option.text}
                    className="min-w-0 break-words text-left text-base text-text-body leading-relaxed"
                  />
                </div>

                {showRadioDiv && (
                  <div
                    className={`flex shrink-0 w-5 h-5 ${
                      isMultiSelect ? "rounded" : "rounded-full"
                    } border-2 flex items-center justify-center transition-all ${styles.radio}`}
                  >
                    {showRadioFill && (
                      <div
                        className={`${
                          isMultiSelect
                            ? "w-3 h-3 rounded-sm"
                            : "w-2.5 h-2.5 rounded-full"
                        } transition-all ${styles.radioInner}`}
                      />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default QuestionContent;
