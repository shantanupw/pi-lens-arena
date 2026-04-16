import { API_URLS } from "@/shared/constants/api.constants";
import type { LeaderboardEntry } from "../types";
import { apiClient } from "@/shared/services/api-client";

/**
 * Leaderboard API Response Structure
 */
interface LeaderboardApiResponse {
  success: boolean;
  data: {
    totalPollConducted: number;
    leaderboard: Array<{
      entityId: string;
      entityType: string;
      userId: {
        _id: string;
        firstName: string;
        lastName: string;
        username: string;
      };
      rank: number;
      averageCorrectAnsweredTime: number; // in milliseconds
      correctAnswered: number;
      totalPollAttempted: number;
      totalPollConducted: number;
      isNewlyJoined: boolean;
      prevRank: number;
    }>;
  };
}

/**
 * Fetches full leaderboard for a poll entity
 * @param entityId - The poll entity ID (e.g., schedule ID)
 * @returns Promise with leaderboard data
 */
export const fetchLeaderboard = async (
  entityId: string,
): Promise<LeaderboardEntry[]> => {
  try {
    // Use API client wrapper which handles token automatically
    const result: LeaderboardApiResponse = await apiClient.get(
      API_URLS.getLeaderboard(entityId),
    );

    // Transform API response to LeaderboardEntry format
    return (
      result?.data?.leaderboard?.map((entry) => ({
        userId: entry?.userId?._id,
        userName:
          `${entry?.userId?.firstName || ""} ${entry?.userId?.lastName || ""}`.trim() ||
          entry?.userId?.username ||
          "",
        rank: entry?.rank,
        time: formatTime(entry?.averageCorrectAnsweredTime),
        correctCount: entry?.correctAnswered, // Number of correct answers
        isCurrentUser: false, // Will be set by caller
      })) || []
    );
  } catch (error) {
    console.error("[LeaderboardAPI] Error fetching leaderboard:", error);
    return [];
  }
};

/**
 * Formats milliseconds to readable time string
 * @param ms - Time in milliseconds
 * @returns Formatted time string (e.g., "15 sec", "1 min 23 sec")
 */
const formatTime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0) {
    if (remainingSeconds > 0) {
      return `${minutes} min ${remainingSeconds} sec`;
    }
    return `${minutes} min`;
  }

  const secondsWithMs = (ms / 1000).toFixed(2).replace(/\.00$/, "");
  return `${secondsWithMs} sec`;
};

/**
 * Extract user ID from JWT token
 */
const extractUserIdFromToken = (token: string): string | undefined => {
  try {
    const payload = token.split(".")[1];
    if (payload) {
      const decoded = JSON.parse(atob(payload));
      return (
        decoded?.data?._id ||
        decoded?.data?.userId ||
        decoded?.data?.id ||
        decoded?._id ||
        decoded?.userId ||
        decoded?.id ||
        undefined
      );
    }
  } catch {
    // Silently fail if token is invalid
  }
  return undefined;
};

/**
 * Leaderboard self API response structure
 */
interface LeaderboardSelfResponse {
  success: boolean;
  data?: {
    entityId: string;
    entityType: string;
    userId: string;
    rank: number;
    averageCorrectAnsweredTime: number; // milliseconds
    correctAnswered: number;
    totalPollAttempted: number;
    totalPollConducted: number;
    isNewlyJoined: boolean;
    prevRank: number;
  };
}

/**
 * Fetches current user's leaderboard entry when they are not in the full leaderboard list
 * @param entityId - The poll entity ID (e.g., schedule ID)
 * @param currentUserId - Current user's ID (for validation)
 * @returns Promise with LeaderboardEntry or null if not found/failed
 */
export const fetchLeaderboardSelf = async (
  scheduleId: string,
  currentUserId: string,
): Promise<LeaderboardEntry | null> => {
  try {
    const result = (await apiClient.get(
      API_URLS.getLeaderboardSelf(scheduleId),
    )) as LeaderboardSelfResponse;

    const data = result?.data;
    if (!data || !result?.success) {
      return null;
    }

    // Don't show in sticky footer when rank is 0 (no participation or no correct answers)
    if (data.rank === 0) {
      return null;
    }

    const userName = await getCurrentUserDisplayName();
    const isCurrentUser = data.userId === currentUserId;

    return {
      userId: data.userId,
      userName: userName || "You",
      rank: data.rank,
      time: formatTime(data.averageCorrectAnsweredTime),
      correctCount: data.correctAnswered,
      isCurrentUser,
    };
  } catch (error) {
    console.error("[LeaderboardAPI] Error fetching leaderboard/self:", error);
    return null;
  }
};

/**
 * Show-user-result API response structure
 */
interface ShowUserResultResponse {
  success: boolean;
  data?: {
    createdAt: string;
    pollId: string;
    optionId: number[];
    rank: number;
    createdBy: string;
    timeTaken: number; // milliseconds
    pollEntityId: string;
    entityType: string;
    pointsEarned: number;
  };
}

/**
 * Fetches current user's poll result when they are not in the poll_result leaderboard
 * @param scheduleId - The poll/schedule entity ID
 * @param currentUserId - Current user's ID (for validation)
 * @returns Promise with LeaderboardEntry or null if not found/failed
 */
export const fetchShowUserResult = async (
  pollId: string,
  currentUserId: string,
): Promise<LeaderboardEntry | null> => {
  try {
    const result = (await apiClient.get(
      API_URLS.getShowUserResult(pollId),
    )) as ShowUserResultResponse;

    const data = result?.data;
    if (!data || !result?.success) {
      return null;
    }

    // Don't show when rank is 0 (e.g. wrong answer, no points)
    if (data.rank === 0) {
      return null;
    }

    const userName = await getCurrentUserDisplayName();
    const isCurrentUser = data.createdBy === currentUserId;

    return {
      userId: data.createdBy,
      userName: userName || "You",
      rank: data.rank,
      time: formatTime(data.timeTaken),
      correctCount: 1,
      isCurrentUser,
    };
  } catch (error) {
    console.error("[LeaderboardAPI] Error fetching show-user-result:", error);
    return null;
  }
};

/**
 * Helper to get current user display name from Chrome storage
 */
const getCurrentUserDisplayName = (): Promise<string> => {
  return new Promise((resolve) => {
    if (typeof chrome === "undefined" || !chrome.storage) {
      resolve("");
      return;
    }
    chrome.storage.local.get(["USER_DETAILS"], (result) => {
      try {
        const userDetails = result.USER_DETAILS;
        if (userDetails) {
          const parsed =
            typeof userDetails === "string"
              ? JSON.parse(userDetails)
              : userDetails;
          const firstName = parsed?.firstName || parsed?.first_name || "";
          const lastName = parsed?.lastName || parsed?.last_name || "";
          const name = `${firstName} ${lastName}`.trim();
          resolve(name || parsed?.username || "");
          return;
        }
      } catch {
        // ignore
      }
      resolve("");
    });
  });
};

/**
 * Helper to get current user ID from Chrome storage
 * Tries multiple sources: USER_DETAILS, TOKEN_CONTEXT
 */
export const getCurrentUserId = (): Promise<string | undefined> => {
  return new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get(["USER_DETAILS", "TOKEN_CONTEXT"], (result) => {
        try {
          // Try USER_DETAILS first
          const userDetails = result.USER_DETAILS;
          if (userDetails) {
            const parsed =
              typeof userDetails === "string"
                ? JSON.parse(userDetails)
                : userDetails;

            const extractedId =
              parsed?.userId || parsed?.id || parsed?._id || undefined;

            if (extractedId) {
              resolve(extractedId);
              return;
            }
          }

          // Fallback to TOKEN_CONTEXT
          const token = result.TOKEN_CONTEXT;
          if (token) {
            const idFromToken = extractUserIdFromToken(token);
            if (idFromToken) {
              resolve(idFromToken);
              return;
            }
          }

          resolve(undefined);
        } catch {
          resolve(undefined);
        }
      });
    } else {
      resolve(undefined);
    }
  });
};
