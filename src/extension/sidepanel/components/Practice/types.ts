/**
 * Question Type Enum
 * Represents the type of question (single choice, multiple choice, or numeric)
 */
export enum QuestionType {
  SINGLE = "single",
  MULTIPLE = "multiple",
  NUMERIC = "numeric",
}

/**
 * Answer State Enum
 * Represents the state of an answer (unanswered, correct, incorrect, or partial)
 */
export enum AnswerState {
  UNANSWERED = "unanswered",
  CORRECT = "correct",
  INCORRECT = "incorrect",
  PARTIAL = "partial",
}

/**
 * Backend Question Type Constants
 * Maps backend question types to our internal QuestionType enum
 */
export const BACKEND_QUESTION_TYPES = {
  SINGLE_CORRECT_CHOICE: "SingleCorrectChoice",
  MULTIPLE_CORRECT_CHOICE: "MultipleCorrectChoice",
  NUMERICAL_QUESTION: "NumericalQuestion",
} as const;
