// API client for background service worker
import {
  getUserDetailsFromStorage,
  getUserIdFromStorage,
  getTokenFromStorage,
} from "./storage";
import {
  API_URLS,
  API_BASE_URL,
  AUTH_CONFIG,
} from "@/shared/constants/api.constants";
import { getOrCreateRandomId } from "@/shared/utils/storage.utils";
import {
  CreateVideoActivityParams,
  CreateVideoActivityResponse,
} from "./index.types";
import { apiClient } from "@/shared/services/api-client";
import { StorageKey } from "@/shared/lib/constants";

/**
 * Export apiRequest as alias to apiClient for backward compatibility
 * @deprecated Use apiClient directly from @/shared/services/api-client
 */
export const apiRequest = apiClient;

/**
 * Fetch user details from API
 * Uses /v1/users/self endpoint to get actual user details with id field
 *
 * @deprecated This API is deprecated. Use getUserDetailsFromStorage() instead.
 * User details are now stored in chrome.storage.local with key "user" after login.
 */
export const getUserDetails = async () => {
  return getUserDetailsFromStorage();
};

/**
 * Video Entity Response Types
 */
export interface VideoEntity {
  _id: string;
  type: string;
  state: string;
  type_id?: string;
  meta?: {
    batchId?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface VideoEntityResponse {
  success: boolean;
  statusCode: number;
  data: {
    videoId: string;
    state: string;
    entities: VideoEntity[];
    isRejected: boolean;
    isLive?: boolean;
    rejectionReasons: string[] | null;
    academic?: boolean | null;
  };
}

/**
 * Get video entity data for a YouTube video ID
 * Similar pattern to getUserDetails - automatically gets userId from storage
 * @param videoId - YouTube video ID
 * @param process - when true, appends ?process=true to trigger server-side processing (e.g. for academic=false PENDING)
 */
export const getVideoEntity = async (
  videoId: string,
  process?: boolean,
): Promise<VideoEntityResponse> => {
  if (!videoId) {
    throw new Error("Video ID is required");
  }

  // Check if token is available before making API call
  const token = await getTokenFromStorage();
  if (!token) {
    throw new Error("Token not available. Please login to fetch video entity.");
  }

  // Get userId from storage using shared helper
  const userId = await getUserIdFromStorage();

  if (!userId) {
    throw new Error("User details not found in storage");
  }

  const endpoint = API_URLS.getVideoEntity(videoId, process);

  try {
    const response = await apiRequest.get<VideoEntityResponse>(endpoint, {
      customHeaders: {
        "xx-kong-userid": userId,
      },
      errorMessage: `Failed to fetch video entity for video: ${videoId}`,
    });

    return response;
  } catch (error) {
    console.error("[Background] Video entity API error:", {
      error: error instanceof Error ? error.message : String(error),
      videoId,
      userId,
      endpoint,
    });
    throw error;
  }
};

/**
 * Video Resource Response Types
 */
export interface VideoResourceResponse {
  success: boolean;
  statusCode: number;
  data?: any;
  message?: string;
}

/**
 * Get video resources for a given video ID
 * @param videoId - YouTube video ID
 */
export const getVideoResources = async (
  videoId: string,
): Promise<VideoResourceResponse> => {
  if (!videoId) {
    throw new Error("Video ID is required");
  }

  // Check if token is available before making API call
  const token = await getTokenFromStorage();
  if (!token) {
    throw new Error(
      "Token not available. Please login to fetch video resources.",
    );
  }

  const endpoint = API_URLS.getVideoEntity(videoId);

  try {
    const response = await apiRequest.get<VideoResourceResponse>(endpoint, {
      errorMessage: `Failed to fetch video resources for video: ${videoId}`,
      baseUrl: API_BASE_URL,
    });

    return response;
  } catch (error) {
    console.error("[Background] Video resources API error:", {
      error: error instanceof Error ? error.message : String(error),
      videoId,
      endpoint,
    });
    throw error;
  }
};

/**
 * Active Poll Response Type
 */
export interface ActivePollResponse {
  success?: boolean;
  data?: any;
  pollId?: string;
  _id?: string;
  [key: string]: any;
}

/**
 * Get active poll for a given scheduleId (entityId)
 * @param scheduleId - The scheduleId (poll entity id)
 * @returns Active poll data or null if no active poll
 */
export const getActivePoll = async (
  scheduleId: string,
): Promise<ActivePollResponse | null> => {
  if (!scheduleId) {
    throw new Error("ScheduleId is required");
  }

  try {
    // Get randomId for the request
    const randomId = await getOrCreateRandomId();

    // Prepare custom headers required by the API
    const customHeaders: Record<string, string> = {
      accept: "*/*",
      "client-id": AUTH_CONFIG.clientId,
      "client-type": "PI_LENS_WEB",
      "client-version": process.env.PUBLIC_APP_VERSION as string,
      randomid: randomId,
    };

    const endpoint = API_URLS.getActivePoll(scheduleId);

    console.log("[Background] 📊 Calling getActivePoll API:", {
      scheduleId,
      endpoint,
    });

    const response = await apiRequest.get<ActivePollResponse>(endpoint, {
      customHeaders,
      errorMessage: `Failed to fetch active poll for scheduleId: ${scheduleId}`,
    });

    // API can return either:
    // { success, data: [ { ...poll } ], serverTime, ... } OR a single poll object
    const raw: any = response;
    let pollData: any = null;
    const serverTime = raw?.serverTime || null;

    if (Array.isArray(raw?.data)) {
      pollData = raw.data[0] || null;
    } else if (raw?.data) {
      pollData = raw.data;
    } else {
      pollData = raw;
    }

    if (!pollData) {
      return null;
    }

    // Normalise id fields
    if (!pollData.pollId && pollData._id) {
      pollData.pollId = pollData._id;
    }

    // Edge case: Check if poll is still active using serverTime
    // pollStartTime is Unix timestamp in seconds, expiryDuration is in seconds
    if (
      serverTime &&
      pollData.pollStartTime &&
      pollData.expiryDuration &&
      pollData.expiryDuration > 0
    ) {
      const pollEndTime = pollData.pollStartTime + pollData.expiryDuration;
      const isExpired = serverTime >= pollEndTime;

      console.log("[Background] ⏱️ Poll expiration check:", {
        pollStartTime: pollData.pollStartTime,
        expiryDuration: pollData.expiryDuration,
        pollEndTime,
        serverTime,
        isExpired,
        remainingSeconds: isExpired ? 0 : pollEndTime - serverTime,
      });

      if (isExpired) {
        console.log(
          "[Background] ⏰ Poll has expired, not returning active poll",
        );
        return null;
      }
    }

    // Attach serverTime to poll data for client-side validation
    if (serverTime) {
      pollData.serverTime = serverTime;
    }

    return pollData;
  } catch (error) {
    console.error("[Background] ❌ Error fetching active poll:", {
      error: error instanceof Error ? error.message : String(error),
      scheduleId,
    });
    // Return null if no active poll (404) or other error
    return null;
  }
};

export const createVideoActivity = async (
  params: CreateVideoActivityParams,
): Promise<CreateVideoActivityResponse> => {
  // Check if extension is enabled before making API call
  const result = await chrome.storage.local.get(StorageKey.EXTENSION_ENABLED);
  const isEnabled = result[StorageKey.EXTENSION_ENABLED] !== false; // Default to enabled

  if (!isEnabled) {
    console.log(
      "[Background] ⏸️ Extension is disabled, skipping video activity creation",
      { videoId: params.videoId },
    );
    throw new Error("Extension is disabled");
  }

  const { videoId, lastVisitedAtSecond } = params;

  const url = `pi-lens-service/video-activity`;

  const response = await apiRequest.post(url, {
    videoId,
    lastVisitedAtSecond,
  });

  return response as CreateVideoActivityResponse;
};
