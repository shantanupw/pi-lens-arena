/**
 * Video Entity Service
 * Service to fetch video entity data for YouTube videos
 */

import { apiClient } from "./api-client";
import { getVideoIdFromUrl } from "../utils/video.utils";
import { API_URLS } from "../constants/api.constants";
import { getUser, getTokenFromStorage } from "../utils/storage.utils";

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
    language: string;
    entities: VideoEntity[];
    isRejected: boolean;
    isLive?: boolean;
    rejectionReasons: string[] | null;
    academic?: boolean | null;
  };
}

/**
 * Helper to get userId from storage
 * Uses chrome.storage.local "user" key instead of API
 */
const getUserId = async (): Promise<string> => {
  try {
    const user = await getUser();

    if (!user) {
      throw new Error("User not found in storage");
    }

    const userId =
      (user as any)?.userId || (user as any)?.id || (user as any)?._id;

    if (!userId) {
      throw new Error("User ID not found in user object");
    }

    return userId;
  } catch (error) {
    console.error(
      "[VideoEntityService] ❌ Error getting userId from storage:",
      error,
    );
    throw new Error("Failed to get user ID from storage");
  }
};

export const getVideoEntity = async (
  videoIdOrUrl: string,
  process?: boolean,
): Promise<VideoEntityResponse> => {
  if (!videoIdOrUrl) {
    throw new Error("Video ID or URL is required");
  }

  // Extract videoId from URL if a full URL is provided
  let videoId: string;
  const extractedId = getVideoIdFromUrl(videoIdOrUrl);
  if (extractedId) {
    // It's a URL, use extracted ID
    videoId = extractedId;
  } else {
    // Assume it's already a video ID
    videoId = videoIdOrUrl;
  }

  try {
    // Check if token is available before making API call
    const token = await getTokenFromStorage();
    if (!token) {
      throw new Error(
        "Token not available. Please login to fetch video entity.",
      );
    }

    // Get userId from storage (using chrome.storage.local "user" key)
    const userId = await getUserId();

    const response = await apiClient.get(
      API_URLS.getVideoEntity(videoId, process),
      {
        customHeaders: {
          "xx-kong-userid": userId,
        },
      },
    );

    return response as VideoEntityResponse;
  } catch (error) {
    throw error;
  }
};
