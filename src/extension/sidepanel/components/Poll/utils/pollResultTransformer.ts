import type { LeaderboardEntry, SocketPollResultData } from "../types";
import { OPTION_ID_TO_LABEL } from "../types";

/**
 * Converts option ID to label (1 -> A, 2 -> B, etc.)
 * Falls back to optionLabel or optionDescription from socket data if available
 */
export const getOptionLabel = (
  optionId: number,
  optionLabel?: string,
  optionDescription?: string,
): string => {
  // First try to use provided label/description
  if (optionLabel) return optionLabel;
  if (optionDescription) return optionDescription;

  // Fallback to ID-to-Label mapping
  return OPTION_ID_TO_LABEL[optionId] || String(optionId);
};

/**
 * Formats milliseconds into a human-readable time string
 * @param ms - Time in milliseconds as string
 * @returns Formatted time string (e.g., "15 sec", "1 min 23 sec")
 */
export const formatTime = (ms: string): string => {
  const milliseconds = parseInt(ms, 10);
  if (isNaN(milliseconds)) return "0 sec";

  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0) {
    if (remainingSeconds > 0) {
      return `${minutes} min ${remainingSeconds} sec`;
    }
    return `${minutes} min`;
  }

  return `${seconds} sec`;
};

/**
 * Transforms socket poll result data into LeaderboardEntry array
 * @param socketData - Raw socket response data
 * @param currentUserId - Current user's ID to mark their entry
 * @returns Array of LeaderboardEntry objects
 */
export const transformSocketResultToLeaderboard = (
  socketData: SocketPollResultData,
  currentUserId?: string,
): LeaderboardEntry[] => {
  const leaderboardData = socketData.data.leaderboard;

  if (!leaderboardData || !Array.isArray(leaderboardData)) {
    return [];
  }

  return leaderboardData.map((entry) => ({
    userId: entry.createdBy._id,
    userName:
      `${entry.createdBy.firstName || ""} ${entry.createdBy.lastName || ""}`.trim(),
    rank: entry.rank,
    time: formatTime(entry.timeTaken),
    isCurrentUser: currentUserId
      ? entry.createdBy._id === currentUserId
      : false,
  }));
};

/**
 * Gets the correct option label from socket result data
 * @param socketData - Raw socket response data
 * @returns Correct option label (e.g., "A", "B & C", "A, B & D")
 */
export const getCorrectOptionLabel = (
  socketData: SocketPollResultData,
): string => {
  const correctOptionIds = socketData.data.result.correctOption;
  if (!correctOptionIds || correctOptionIds.length === 0) return "";

  // Handle multiple correct options (for multiple choice)
  if (correctOptionIds.length > 1) {
    const labels = correctOptionIds.map((optionId) => {
      const correctOption = socketData.data.result.pollOptions.find(
        (opt) => opt.optionId === optionId,
      );
      return getOptionLabel(
        optionId,
        correctOption?.optionLabel,
        correctOption?.optionDescription,
      );
    });

    // Format: "A & B", "A, B & C", etc.
    if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;

    const lastLabel = labels[labels.length - 1];
    const firstLabels = labels.slice(0, -1).join(", ");
    return `${firstLabels} & ${lastLabel}`;
  }

  // Handle single correct option
  const correctOptionId = correctOptionIds[0];
  const correctOption = socketData.data.result.pollOptions.find(
    (opt) => opt.optionId === correctOptionId,
  );

  return getOptionLabel(
    correctOptionId,
    correctOption?.optionLabel,
    correctOption?.optionDescription,
  );
};

/**
 * Checks if user's answer is correct
 * @param socketData - Raw socket response data
 * @param userSelectedOptionId - Option ID(s) that user selected (for MCQ/single choice)
 * @param userIntegerAnswer - Integer answer (for integer type polls)
 * @returns true if user's answer is correct, false otherwise
 */
export const isUserAnswerCorrect = (
  socketData: SocketPollResultData,
  userSelectedOptionId?: number | number[],
  userIntegerAnswer?: string,
): boolean => {
  const correctOptionIds = socketData.data.result.correctOption;
  if (!correctOptionIds || correctOptionIds.length === 0) return false;

  // Check if this is an INTEGER type poll
  const pollType = socketData.data.result.type;

  if (
    pollType === "INTEGER" &&
    userIntegerAnswer !== undefined &&
    userIntegerAnswer !== ""
  ) {
    // For integer polls: compare user's integer answer with correct option
    const userAnswer = parseInt(userIntegerAnswer, 10);
    if (isNaN(userAnswer)) return false;

    // correctOption contains the correct integer value
    return correctOptionIds.includes(userAnswer);
  }

  // For MCQ/single/multiple choice polls
  if (Array.isArray(userSelectedOptionId)) {
    // For multiple choice:
    // 1. User must select exactly same number of options as correct options
    // 2. All user's selections must be in correct options
    // 3. All correct options must be in user's selections
    if (userSelectedOptionId.length !== correctOptionIds.length) return false;

    return (
      userSelectedOptionId.every((id) => correctOptionIds.includes(id)) &&
      correctOptionIds.every((id) => userSelectedOptionId.includes(id))
    );
  }

  // For single choice: user's selection must match the correct option
  return (
    correctOptionIds.length === 1 &&
    correctOptionIds.includes(userSelectedOptionId || -1)
  );
};

/**
 * Gets the user's answer label
 * @param socketData - Raw socket response data
 * @param userSelectedOptionId - Option ID(s) that user selected
 * @returns User's answer label (e.g., "A", "B & C", "A, B & D")
 */
export const getUserAnswerLabel = (
  socketData: SocketPollResultData,
  userSelectedOptionId?: number | number[],
): string => {
  if (!userSelectedOptionId) return "";

  // Handle multiple choice - convert all selected IDs to labels
  if (Array.isArray(userSelectedOptionId)) {
    if (userSelectedOptionId.length === 0) return "";

    const labels = userSelectedOptionId.map((optionId) => {
      const userOption = socketData.data.result.pollOptions.find(
        (opt) => opt.optionId === optionId,
      );
      return getOptionLabel(
        optionId,
        userOption?.optionLabel,
        userOption?.optionDescription,
      );
    });

    // Format: "A", "A & B", "A, B & C"
    if (labels.length === 1) return labels[0];
    if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;

    // For 3+ options: "A, B & C" or "A, B, C & D"
    const lastLabel = labels[labels.length - 1];
    const firstLabels = labels.slice(0, -1).join(", ");
    return `${firstLabels} & ${lastLabel}`;
  }

  // Handle single choice
  const userOption = socketData.data.result.pollOptions.find(
    (opt) => opt.optionId === userSelectedOptionId,
  );

  return getOptionLabel(
    userSelectedOptionId,
    userOption?.optionLabel,
    userOption?.optionDescription,
  );
};

/**
 * Gets user's answer label directly from socket event leaderboard
 * This ensures consistency across devices (Android/Web) by using server data
 * @param socketData - Raw socket response data
 * @param currentUserId - Current user's ID
 * @returns User's answer label (e.g., "A", "B & C") or empty string if not found
 */
export const getUserAnswerLabelFromSocket = (
  socketData: SocketPollResultData,
  currentUserId?: string,
): string => {
  const userSubmittedAnswer = getUserSubmittedAnswerFromSocket(
    socketData,
    currentUserId,
  );

  if (!userSubmittedAnswer) {
    return "";
  }

  // For INTEGER polls, return the integer value directly
  if (userSubmittedAnswer.integerValue !== undefined) {
    return userSubmittedAnswer.integerValue;
  }

  // For SINGLE/MULTIPLE choice polls, use getUserAnswerLabel
  if (userSubmittedAnswer.optionId !== undefined) {
    return getUserAnswerLabel(socketData, userSubmittedAnswer.optionId);
  }

  return "";
};

/**
 * Checks if any student answered correctly
 * @param socketData - Raw socket response data
 * @returns true if at least one student answered correctly, false otherwise
 */
export const hasCorrectAnswers = (
  socketData: SocketPollResultData,
): boolean => {
  return socketData.data.leaderboard && socketData.data.leaderboard.length > 0;
};

/**
 * Gets top N responses from leaderboard
 * @param leaderboard - Full leaderboard array
 * @param count - Number of top responses to get (default 5)
 * @returns Top N responses
 */
export const getTopResponses = (
  leaderboard: LeaderboardEntry[],
  count: number = 5,
): LeaderboardEntry[] => {
  return leaderboard.slice(0, count);
};

/**
 * Finds current user's entry in leaderboard
 * @param leaderboard - Full leaderboard array
 * @param currentUserId - Current user's ID
 * @returns Current user's entry or undefined
 */
export const getCurrentUserEntry = (
  leaderboard: LeaderboardEntry[],
  currentUserId?: string,
): LeaderboardEntry | undefined => {
  if (!currentUserId) return undefined;
  return leaderboard.find((entry) => entry.userId === currentUserId);
};

/**
 * Gets user's submitted answer from socket event leaderboard
 * This ensures consistency across devices (Android/Web) by using server data
 *
 * NOTE: Leaderboard only contains correct answers for ALL poll types (INTEGER, SINGLE, MULTIPLE).
 * If user answered incorrectly, they won't be in leaderboard.
 * In such cases, this function returns undefined and caller should handle fallback to local state.
 *
 * @param socketData - Raw socket response data
 * @param currentUserId - Current user's ID
 * @returns User's submitted optionId(s) or undefined if not found
 */
export const getUserSubmittedAnswerFromSocket = (
  socketData: SocketPollResultData,
  currentUserId?: string,
): { optionId?: number | number[]; integerValue?: string } | undefined => {
  if (!currentUserId) {
    return undefined;
  }

  // Check if leaderboard exists and has entries
  const leaderboard = socketData.data.leaderboard;
  if (!leaderboard || !Array.isArray(leaderboard) || leaderboard.length === 0) {
    // Leaderboard is empty - this can happen for ANY poll type when no one answered correctly
    // or when user answered incorrectly (leaderboard only shows correct answers)
    return undefined;
  }

  // Find user's entry in leaderboard
  const userEntry = leaderboard.find(
    (entry) => entry.createdBy._id === currentUserId,
  );

  if (!userEntry || !userEntry.optionId || userEntry.optionId.length === 0) {
    // User not found in leaderboard - they either didn't submit or answered incorrectly
    // (leaderboard only contains correct answers for all poll types)
    return undefined;
  }

  const resultType = socketData.data.result.type;

  // For INTEGER polls, return as integerValue string
  if (resultType === "INTEGER") {
    return {
      integerValue: String(userEntry.optionId[0]),
    };
  }

  // For SINGLE/MULTIPLE choice polls, return as optionId
  return {
    optionId:
      userEntry.optionId.length === 1
        ? userEntry.optionId[0]
        : userEntry.optionId,
  };
};
