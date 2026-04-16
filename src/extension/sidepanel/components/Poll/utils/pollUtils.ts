import type { PollQuestionType, PollOption } from "../types";
import { POLL_QUESTION_TYPE } from "../types";

/**
 * Get poll title based on question type
 * @param questionType - The type of poll question
 * @returns The formatted title string for the poll
 */
export const getPollTitle = (questionType: PollQuestionType): string => {
  switch (questionType) {
    case POLL_QUESTION_TYPE.SINGLE:
      return "Single Choice Poll";
    case POLL_QUESTION_TYPE.MULTIPLE:
      return "Multi Choice Poll";
    case POLL_QUESTION_TYPE.INTEGER:
      return "Integer Poll";
    case POLL_QUESTION_TYPE.VOTE:
      return "Vote Poll";
    default:
      return "Poll";
  }
};

/**
 * Get poll options with disabled state applied
 * Only applies to SINGLE and MULTIPLE question types
 * @param questionType - The type of poll question
 * @param pollOptions - Array of poll options
 * @param isSubmitted - Whether the poll has been submitted
 * @param isAwaitingResult - Whether the poll is awaiting results
 * @returns Poll options with disabled state, or empty array for INTEGER/VOTE types
 */
export const getPollOptionsWithDisabledState = (
  questionType: PollQuestionType,
  pollOptions: PollOption[],
  isSubmitted: boolean,
  isAwaitingResult: boolean,
): PollOption[] => {
  // Only apply disabled state to SINGLE and MULTIPLE question types
  if (
    questionType !== POLL_QUESTION_TYPE.INTEGER &&
    questionType !== POLL_QUESTION_TYPE.VOTE
  ) {
    return (
      pollOptions?.map((opt: PollOption) => ({
        ...opt,
        disabled: isSubmitted || isAwaitingResult,
      })) || []
    );
  }

  // Return empty array for INTEGER and VOTE types (no options to display)
  return [];
};

/**
 * Get the user's answer label for display on the result screen
 * - INTEGER: returns the numeric value directly
 * - SINGLE: returns the single selected option label
 * - MULTIPLE: formats as "A & B" or "A, B & C"
 */
export const getUserAnswerLabelForResult = (
  questionType: PollQuestionType,
  selectedOptionIds: (string | number)[],
  pollOptions: PollOption[],
  integerValue: string,
): string => {
  // For INTEGER type polls, return the integer value directly
  if (questionType === POLL_QUESTION_TYPE.INTEGER) {
    return integerValue || "";
  }

  if (!selectedOptionIds || selectedOptionIds.length === 0) {
    return "";
  }

  if (selectedOptionIds.length === 1) {
    const selectedOption = pollOptions?.find(
      (opt) => opt?.id === selectedOptionIds[0],
    );
    return selectedOption?.label || "";
  }

  // Multiple selections - format as "A & B", "A, B & C", etc.
  const labels =
    selectedOptionIds
      ?.map((id) => pollOptions?.find((opt) => opt?.id === id)?.label || "")
      ?.filter((label) => label !== "") || [];

  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;

  const lastLabel = labels[labels.length - 1];
  const firstLabels = labels.slice(0, -1).join(", ");
  return `${firstLabels} & ${lastLabel}`;
};
