import { useState, useEffect } from "react";
import { PollWidgetProps, POLL_QUESTION_TYPE } from "./types";
import { PollHeader } from "./PollHeader";
import { PollTimer } from "./PollTimer";
import { PollOption } from "./PollOption";
import { MultipleChoiceOption } from "./MultipleChoiceOption";
import { IntegerCalculator } from "./components/IntegerCalculator";
import { VotePoll } from "./components/VotePoll";
import { PollResultScreen } from "./components/PollResultScreen";
import { LeaderboardScreen } from "./components/LeaderboardScreen";
import { RecordedPollsList } from "./components/RecordedPollsList";
import { FeedbackModal } from "./components/FeedbackModal";
import { PollSubmitButton } from "./PollSubmitButton";

export const PollWidget = ({
  questionType,
  title,
  pollSeqNumber,
  options = [],
  selectedOptionIds = [],
  onOptionSelect,
  integerValue = "",
  onIntegerChange,
  onSubmit,
  onTimerComplete,
  timerDuration = 30,
  originalDuration,
  elapsedTime,
  showTimer = true,
  isLive = false,
  onClose,
  onHome,
  instructionText,
  showCorrectAnswer = false,
  showWrongAnswer = false,
  showLeaderboard = false,
  showRecordedPollsList = false,
  correctOptionLabel = "",
  userAnswerLabel = "",
  hasCorrectAnswers = true,
  topResponses = [],
  currentUserEntry,
  fullLeaderboard = [],
  recordedPolls = [],
  onViewLeaderboard,
  onBackFromLeaderboard,
  onBackFromResult,
  showBackButton = false,
  onPollSelect,
  showFeedback = false,
  onFeedbackSubmit,
  onFeedbackClose,
  submitButtonLabel,
  isLoadingLeaderboard = false,
  feedbackType,
  feedbackTypeId,
}: PollWidgetProps & { isLoadingLeaderboard?: boolean }) => {
  const [internalSelectedIds, setInternalSelectedIds] =
    useState<(string | number)[]>(selectedOptionIds);
  const [internalIntegerValue, setInternalIntegerValue] =
    useState<string>(integerValue);

  // Sync with external state
  useEffect(() => {
    setInternalSelectedIds(selectedOptionIds);
  }, [selectedOptionIds]);

  useEffect(() => {
    setInternalIntegerValue(integerValue);
  }, [integerValue]);

  const getDefaultTitle = () => {
    switch (questionType) {
      case "single":
        return "Single Choice Poll";
      case "multiple":
        return "Multi Choice Poll";
      case "integer":
        return "Integer Poll";
      case "vote":
        return "Vote Poll";
      default:
        return "Poll";
    }
  };

  const getDefaultInstruction = () => {
    if (instructionText) return instructionText;
    switch (questionType) {
      case "single":
        return "Select an option";
      case "multiple":
        return "Select an option";
      case "integer":
        return "Enter your answer";
      default:
        return "Select an option";
    }
  };

  const getTimerColor = () => {
    return questionType === "multiple" ? "red" : "green";
  };

  const handleSingleOptionClick = (optionId: string | number) => {
    // Tap to select, re-tap to deselect
    const isCurrentlySelected = internalSelectedIds.includes(optionId);
    const newSelection = isCurrentlySelected ? [] : [optionId];
    setInternalSelectedIds(newSelection);
    onOptionSelect?.(newSelection[0] || "");
  };

  const handleMultipleOptionClick = (optionId: string | number) => {
    const newSelection = internalSelectedIds.includes(optionId)
      ? internalSelectedIds.filter((id) => id !== optionId)
      : [...internalSelectedIds, optionId];
    setInternalSelectedIds(newSelection);
    onOptionSelect?.(newSelection);
  };

  const handleIntegerChange = (value: string) => {
    setInternalIntegerValue(value);
    onIntegerChange?.(value);
  };

  const handleSubmit = () => {
    if (questionType === "integer") {
      if (internalIntegerValue.trim() !== "") {
        onSubmit?.();
        // Move to 'Answer submitted' step (handled by parent)
      }
    } else if (questionType === "vote") {
      // Vote polls handle submission internally
      onSubmit?.();
    } else {
      if (internalSelectedIds.length > 0) {
        onSubmit?.();
        // Move to 'Answer submitted' step (handled by parent)
      }
    }
  };

  // Auto-submit when timer ends if user didn't submit
  const handleTimerComplete = () => {
    // Call parent's onTimerComplete if provided (for waiting timer logic)
    if (onTimerComplete) {
      onTimerComplete();
      return;
    }

    // Fallback: Only auto-submit if there's a selection/input
    if (questionType === "integer") {
      if (internalIntegerValue.trim() !== "") {
        onSubmit?.();
      } else {
        // No response submitted - move to next step with no response
        onSubmit?.();
      }
    } else if (questionType !== "vote") {
      if (internalSelectedIds.length > 0) {
        onSubmit?.();
      } else {
        // No response submitted - move to next step with no response
        onSubmit?.();
      }
    }
  };

  const isSubmitDisabled = () => {
    if (questionType === "integer") {
      return internalIntegerValue.trim() === "";
    }
    return internalSelectedIds.length === 0;
  };

  const isOptionSelected = (optionId: string | number) => {
    return internalSelectedIds.includes(optionId);
  };

  // Get the correct option label for the success message
  const getCorrectOptionLabel = () => {
    // If correctOptionLabel prop is provided, use it directly
    if (correctOptionLabel) return correctOptionLabel;

    // For INTEGER type polls, return the correct number directly
    if (questionType === POLL_QUESTION_TYPE.INTEGER) {
      const correctOptions = (options ?? []).filter((opt) => opt.isCorrect);
      if (correctOptions.length === 0) return "";
      // Return the option ID (which is the correct number for integer polls)
      return String(correctOptions?.[0]?.id);
    }

    // For MCQ polls, find all options marked as correct
    const correctOptions = (options ?? []).filter((opt) => opt.isCorrect);

    if (correctOptions.length === 0) return "";
    if (correctOptions.length === 1) return correctOptions[0].label;

    // Format multiple options: "A & B", "A, B & C", etc.
    const labels = correctOptions.map((opt) => opt.label);
    if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;

    const lastLabel = labels[labels.length - 1];
    const firstLabels = labels.slice(0, -1).join(", ");
    return `${firstLabels} & ${lastLabel}`;
  };

  // Get the user's answer label
  const getUserAnswerLabel = () => {
    if (userAnswerLabel) return userAnswerLabel;

    // Handle both single and multiple choice
    if (internalSelectedIds.length === 0) return "";

    if (internalSelectedIds.length === 1) {
      const selectedOption = options.find(
        (opt) => opt.id === internalSelectedIds[0],
      );
      return selectedOption?.label || "";
    }

    // Multiple selections - format as "A & B", "A, B & C", etc.
    const selectedOptions = internalSelectedIds
      .map((id) => (options ?? []).find((opt) => opt.id === id))
      .filter((opt) => opt !== undefined);

    const labels = selectedOptions.map((opt) => opt!.label);

    if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;

    const lastLabel = labels[labels.length - 1];
    const firstLabels = labels.slice(0, -1).join(", ");
    return `${firstLabels} & ${lastLabel}`;
  };

  // Handle close from results/leaderboard - show feedback modal if needed
  const handleCloseFromResults = () => {
    // When closing from result screen, always trigger feedback modal via onFeedbackClose
    // Parent component (Sidepanel) will check if poll was submitted and show feedback modal
    if (onFeedbackClose) {
      onFeedbackClose();
    } else {
      onClose?.();
    }
  };

  // IMPORTANT: Check showFeedback FIRST before any other screens
  // This ensures feedback modal shows even when result screens are active

  if (showFeedback) {
    return (
      <div className="conic-gradient-border relative size-full flex flex-col overflow-hidden">
        <FeedbackModal
          onSubmit={(feedback) => {
            onFeedbackSubmit?.(feedback);
            onFeedbackClose?.();
          }}
          onClose={() => {
            onFeedbackClose?.();
          }}
          onBack={() => {
            onFeedbackClose?.();
          }}
          type={feedbackType}
          typeId={feedbackTypeId}
        />
      </div>
    );
  }

  // If showing recorded polls list, render it
  if (showRecordedPollsList) {
    return (
      <RecordedPollsList
        polls={recordedPolls}
        onPollSelect={onPollSelect}
        onClose={onClose}
        onHome={onHome}
        showTimer={showTimer}
        timerDuration={timerDuration}
        isLive={isLive}
      />
    );
  }

  // If showing leaderboard screen, render it (NO TIMER)
  if (showLeaderboard) {
    return (
      <LeaderboardScreen
        leaderboard={
          fullLeaderboard.length > 0 ? fullLeaderboard : topResponses
        }
        currentUserEntry={currentUserEntry}
        onClose={onClose ? handleCloseFromResults : undefined}
        onHome={onHome}
        onBack={onBackFromLeaderboard}
        showTimer={false}
        timerDuration={timerDuration}
        isLive={isLive}
      />
    );
  }

  // If showing result screen (correct or wrong answer), render it
  if (
    (showCorrectAnswer || showWrongAnswer) &&
    questionType !== POLL_QUESTION_TYPE.VOTE
  ) {
    return (
      <div className="conic-gradient-border relative size-full flex flex-col overflow-hidden">
        {/* Header Section - Fixed at top (NO TIMER on result screen) */}
        <div className="flex-shrink-0">
          <PollHeader
            title={title || getDefaultTitle()}
            pollSeqNumber={pollSeqNumber}
            isLive={isLive}
            questionType={questionType}
          />
        </div>

        {/* Unified Poll Result Screen */}
        <PollResultScreen
          isCorrect={showCorrectAnswer}
          correctOptionLabel={getCorrectOptionLabel()}
          userAnswerLabel={showWrongAnswer ? getUserAnswerLabel() : undefined}
          topResponses={topResponses}
          hasCorrectAnswers={hasCorrectAnswers}
          currentUserEntry={currentUserEntry}
          onViewLeaderboard={onViewLeaderboard}
          showBackButton={false}
          isLoadingLeaderboard={isLoadingLeaderboard}
        />
      </div>
    );
  }

  return (
    <div className="conic-gradient-border relative size-full flex flex-col overflow-hidden">
      {/* Header Section - Fixed at top */}
      <div className="flex-shrink-0">
        <PollHeader
          title={title || getDefaultTitle()}
          pollSeqNumber={pollSeqNumber}
          isLive={isLive}
          onHome={onHome}
          questionType={questionType}
        />
      </div>

      {/* Content Section - Scrollable */}
      <div className="bg-grey-6 flex flex-1 flex-col items-start min-h-0 min-w-0 overflow-y-auto w-full scrollbar-hide">
        {/* Instruction + Timer on same line (timer right-aligned) */}
        <div className="box-border flex flex-row items-center justify-between gap-3 pb-2 pt-6 px-6 shrink-0 w-full">
          <p className="font-['Reddit_Sans',sans-serif] font-semibold leading-6 shrink-0 text-base text-text-body whitespace-pre-wrap">
            {getDefaultInstruction()}
          </p>
          {showTimer &&
            timerDuration !== undefined &&
            timerDuration !== null && (
              <PollTimer
                duration={timerDuration}
                originalDuration={originalDuration}
                elapsedTime={elapsedTime}
                onComplete={handleTimerComplete}
                color={getTimerColor()}
                className="!w-auto shrink-0"
              />
            )}
        </div>

        {/* Options/Input Section */}
        <div className="box-border flex flex-col gap-3 items-start px-6 shrink-0 w-full">
          {questionType === "integer" ? (
            <IntegerCalculator
              value={internalIntegerValue}
              onChange={handleIntegerChange}
              onSubmit={handleSubmit}
              disabled={!!submitButtonLabel && submitButtonLabel !== "Submit"}
            />
          ) : questionType === "vote" ? (
            <VotePoll
              pollId=""
              userId=""
              videoUrl=""
              onVote={() => {}}
              onAnimationComplete={onClose}
            />
          ) : (
            (options ?? []).map((option) => {
              const isSelected = isOptionSelected(option.id);
              if (questionType === "multiple") {
                return (
                  <MultipleChoiceOption
                    key={option.id}
                    option={option}
                    isSelected={isSelected}
                    onClick={() => handleMultipleOptionClick(option.id)}
                  />
                );
              } else {
                return (
                  <PollOption
                    key={option.id}
                    option={option}
                    isSelected={isSelected}
                    onClick={() => handleSingleOptionClick(option.id)}
                    questionType="single"
                  />
                );
              }
            })
          )}
        </div>
      </div>

      {/* Footer Section - Fixed at bottom (not shown for vote type only) */}
      {questionType !== POLL_QUESTION_TYPE.VOTE && (
        <div className="bg-grey-10 box-border flex flex-col gap-2 items-start justify-center p-6 flex-shrink-0 w-full">
          <PollSubmitButton
            label={submitButtonLabel || "Submit"}
            onClick={handleSubmit}
            disabled={isSubmitDisabled()}
            isAwaitingResult={
              !!(submitButtonLabel && submitButtonLabel !== "Submit")
            }
          />
        </div>
      )}
    </div>
  );
};
