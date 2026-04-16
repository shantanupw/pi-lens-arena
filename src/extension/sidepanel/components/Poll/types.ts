export type PollQuestionType = "single" | "multiple" | "integer" | "vote";
export type PollTiming = "timed" | "untimed";

// Constants for poll question types (for comparison/usage)
export const POLL_QUESTION_TYPE = {
  SINGLE: "single",
  MULTIPLE: "multiple",
  INTEGER: "integer",
  VOTE: "vote",
} as const;

// Constants for poll timing types
export const POLL_TIMING = {
  TIMED: "timed",
  UNTIMED: "untimed",
} as const;
export type PollStatus = "active" | "completed" | "pending";

// Option ID to Label mapping (1->A, 2->B, 3->C, 4->D, etc.)
export enum PollOptionLabel {
  A = 1,
  B = 2,
  C = 3,
  D = 4,
  E = 5,
  F = 6,
}

// Reverse mapping: ID to Label
export const OPTION_ID_TO_LABEL: Record<number, string> = {
  1: "A",
  2: "B",
  3: "C",
  4: "D",
  5: "E",
  6: "F",
};

export interface PollOption {
  id: string | number;
  label: string;
  value: string;
  disabled?: boolean;
  isCorrect?: boolean; // For single/multi choice correct polls
}

export interface PollWidgetProps {
  questionType: PollQuestionType;
  title?: string;
  pollSeqNumber?: number; // Question number (e.g., 2 → "Q2"), shown on Question and Result screens
  options?: PollOption[]; // Required for single/multiple, not for integer
  selectedOptionIds?: (string | number)[]; // Array for multiple choice, single value for single choice
  onOptionSelect?: (optionIds: string | number | (string | number)[]) => void;
  integerValue?: string; // For integer type
  onIntegerChange?: (value: string) => void;
  onSubmit?: () => void;
  onTimerComplete?: () => void; // Callback when timer completes
  timerDuration?: number;
  originalDuration?: number; // Original total duration (for timer sync)
  elapsedTime?: number; // Already elapsed time (for timer sync)
  showTimer?: boolean;
  isLive?: boolean;
  submitButtonLabel?: string; // Custom label for submit button
  onClose?: () => void;
  onHome?: () => void;
  instructionText?: string; // Custom instruction text
  // Answer result screen props
  showCorrectAnswer?: boolean; // Whether to show correct answer screen
  showWrongAnswer?: boolean; // Whether to show wrong answer screen
  showLeaderboard?: boolean; // Whether to show leaderboard screen
  showRecordedPollsList?: boolean; // Whether to show recorded polls list
  correctOptionLabel?: string; // Label of the correct answer (for result screen)
  userAnswerLabel?: string; // Label of the option user selected (for wrong answer screen)
  hasCorrectAnswers?: boolean; // Whether any students answered correctly (for wrong answer screen)
  topResponses?: LeaderboardEntry[]; // Top responses for leaderboard
  currentUserEntry?: LeaderboardEntry; // Current user's entry
  fullLeaderboard?: LeaderboardEntry[]; // Full leaderboard data
  recordedPolls?: RecordedPoll[]; // List of recorded polls
  onViewLeaderboard?: () => void; // Callback when "View Leaderboard" is clicked
  onBackFromLeaderboard?: () => void; // Callback when back button is clicked from leaderboard
  onBackFromResult?: () => void; // Callback when back button is clicked from result screen
  showBackButton?: boolean; // Whether to show back button on result screen
  onPollSelect?: (poll: RecordedPoll) => void; // Callback when a recorded poll is selected
  // Feedback props
  showFeedback?: boolean; // Whether to show feedback modal
  onFeedbackSubmit?: (feedback: FeedbackData) => void; // Callback when feedback is submitted
  onFeedbackClose?: () => void; // Callback when feedback is closed/dismissed
  videoResources?: any; // Video resources data from API
  feedbackType?: string; // Type for rating submission (e.g., "LIVE_YT_POLL")
  feedbackTypeId?: string; // TypeId for rating submission (e.g., scheduleId)
}

export interface PollHeaderProps {
  title?: string;
  pollSeqNumber?: number; // Question number (e.g., 2 → "Q2"), shown only on Question and Result screens
  isLive?: boolean;
  onClose?: () => void;
  onHome?: () => void;
  onBack?: () => void;
  questionType?: PollQuestionType; // For showing poll type heading
}

export interface PollTimerProps {
  duration?: number;
  originalDuration?: number; // Original total duration (for calculating initial progress)
  elapsedTime?: number; // Already elapsed time (for calculating initial progress)
  onComplete?: () => void;
  className?: string;
  color?: "green" | "red"; // green for single/integer, red for multiple
}

export interface PollOptionProps {
  option: PollOption;
  isSelected: boolean;
  onClick: () => void;
  questionType?: "single" | "multiple";
}

export interface MultipleChoiceOptionProps {
  option: PollOption;
  isSelected: boolean;
  onClick: () => void;
}

export interface IntegerInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export interface PollSubmitButtonProps {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  isAwaitingResult?: boolean;
}

// Backend Data Structures
export interface PollData {
  pollId: string;
  type: PollQuestionType;
  question: string;
  options?: PollOption[]; // For single/multiple choice
  timing: PollTiming;
  duration?: number; // In seconds (30, 60, etc.)
  status: PollStatus;
  videoUrl: string;
  createdAt: string;
  expiresAt?: string;
}

export interface PollResponse {
  userId: string;
  pollId: string;
  videoUrl: string;
  response: string | number | (string | number)[]; // Single value, array for multiple, number for integer
  submittedAt: string;
}

export interface PollResult {
  pollId: string;
  totalResponses: number;
  optionStats?: {
    optionId: string | number;
    count: number;
    percentage: number;
  }[];
  leaderboard?: {
    userId: string;
    userName: string;
    score: number;
    rank: number;
  }[];
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  rank: number;
  time: string; // e.g., "15 sec", "45 sec", "53s"
  correctCount?: number; // Number of correct answers
  isCurrentUser?: boolean;
}

export interface CorrectAnswerScreenProps {
  correctOptionLabel: string; // e.g., "A"
  topResponses: LeaderboardEntry[];
  currentUserEntry?: LeaderboardEntry;
  onViewLeaderboard?: () => void;
  onClose?: () => void;
  onHome?: () => void;
  onBack?: () => void; // Callback when back button is clicked (triggers feedback)
  showBackButton?: boolean; // Whether to show back button
}

export interface WrongAnswerScreenProps {
  correctOptionLabel: string; // e.g., "A"
  userAnswerLabel: string; // e.g., "B" - what the user answered
  topResponses?: LeaderboardEntry[]; // Top responses (only if hasCorrectAnswers is true)
  hasCorrectAnswers?: boolean; // Whether any students answered correctly
  currentUserEntry?: LeaderboardEntry; // Current user's entry
  onViewLeaderboard?: () => void;
  onBack?: () => void; // Callback when back button is clicked (triggers feedback)
  showBackButton?: boolean; // Whether to show back button
}

export interface PollResultScreenProps {
  isCorrect: boolean; // Whether user's answer is correct
  correctOptionLabel: string; // e.g., "A"
  userAnswerLabel?: string; // e.g., "B" - what the user answered (optional, only needed if wrong)
  topResponses?: LeaderboardEntry[]; // Top responses from leaderboard
  hasCorrectAnswers?: boolean; // Whether any students answered correctly
  currentUserEntry?: LeaderboardEntry; // Current user's entry
  onViewLeaderboard?: () => void;
  onBack?: () => void; // Callback when back button is clicked (triggers feedback)
  showBackButton?: boolean; // Whether to show back button
}

// Socket response types for poll result
export interface SocketPollResultData {
  operation: "result";
  pollId: string;
  data: {
    result: {
      _id: string;
      pollId: string;
      type: "SINGLE" | "MULTIPLE" | "INTEGER";
      expiryDuration: number;
      pollStartTime: number;
      hasPollEnded: boolean;
      isResultGenerated: boolean;
      totalVotes: number;
      correctOption: number[];
      pollOptions: {
        optionId: number;
        optionLabel: string;
        optionDescription: string;
        voteCount: number;
        votePercentage: number;
      }[];
      orgId: string;
      org_id: string;
      correctVotes: number;
      poll_question: string;
      is_comment_allowed: boolean;
      user_details: {
        name: string;
      };
      pollSeqNumber: number;
    };
    leaderboard: {
      optionId: number[];
      pollId: string;
      timeTaken: string; // milliseconds as string
      createdBy: {
        _id: string;
        firstName: string;
        lastName: string;
      };
      pollEntityId: string;
      pollEntityType: string;
      createdAt: string;
      pointsEarned: number;
      rank: number;
    }[];
  };
  topic: string;
  room: string;
  event: string;
}

export interface LeaderboardScreenProps {
  leaderboard: LeaderboardEntry[];
  currentUserEntry?: LeaderboardEntry;
  onClose?: () => void;
  onHome?: () => void;
  onBack?: () => void;
  showTimer?: boolean;
  timerDuration?: number;
  originalDuration?: number; // Original total duration (for timer sync)
  elapsedTime?: number; // Already elapsed time (for timer sync)
  isLive?: boolean;
}

export interface VotePollProps {
  pollId: string;
  userId: string;
  videoUrl: string;
  onVote: (vote: "upvote" | "downvote") => void;
  onAnimationComplete?: () => void;
}

export interface IntegerCalculatorProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  disabled?: boolean;
}

export interface DraggablePollProps {
  children: React.ReactNode;
  initialPosition?: { x: number; y: number };
  onPositionChange?: (position: { x: number; y: number }) => void;
  snapThreshold?: number;
}

export interface RecordedPoll {
  pollId: string;
  type: PollQuestionType;
  title: string;
  timestamp: string; // e.g., "00:02:10", "00:13:12"
  videoUrl: string;
  createdAt: string;
}

export interface RecordedPollsListProps {
  polls: RecordedPoll[];
  onPollSelect?: (poll: RecordedPoll) => void;
  onClose?: () => void;
  onHome?: () => void;
  showTimer?: boolean;
  timerDuration?: number;
  originalDuration?: number; // Original total duration (for timer sync)
  elapsedTime?: number; // Already elapsed time (for timer sync)
  isLive?: boolean;
}

export interface FeedbackOption {
  id: string;
  label: string;
}

export interface FeedbackData {
  rating: number; // 1-5 stars
  selectedOptions: string[]; // IDs of selected options
  additionalComments?: string;
}

export interface FeedbackModalProps {
  onSubmit?: (feedback: FeedbackData) => void;
  onClose?: () => void;
  onBack?: () => void;
  type?: string; // e.g., "LIVE_YT_POLL"
  typeId?: string; // e.g., scheduleId
}

export interface FeedbackNotificationProps {
  message: string;
  onClose?: () => void;
}
