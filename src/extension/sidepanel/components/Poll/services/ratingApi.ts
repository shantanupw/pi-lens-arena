/**
 * Rating API Service
 * Handles fetching rating tags and submitting ratings for feedback modal
 */

import { getOrCreateRandomId } from "@/shared/utils/storage.utils";
import { API_URLS, AUTH_CONFIG } from "@/shared/constants/api.constants";
import { apiClient } from "@/shared/services/api-client";

/**
 * Rating tag response structure
 */
export interface RatingTag {
  name: string;
}

export interface RatingTagsResponse {
  success: boolean;
  data: {
    [key: string]: RatingTag[]; // Key is rating value (1-5)
  };
  dataFrom: string;
}

/**
 * Submit rating request payload
 */
export interface SubmitRatingRequest {
  ratingType: string;
  ratingValue: number; // 1-5
  feedback: string; // Selected tags prefixed with # and additional comments
  type: string; // e.g., "LIVE_YT_POLL"
  typeId: string; // e.g., scheduleId
}

/**
 * Submit rating response structure
 */
export interface SubmitRatingResponse {
  success: boolean;
  data: {
    rating: string;
    feedback: string;
    type: string;
    typeId: string;
    createdBy: string;
    status: string;
    skippedByUser: boolean;
    _id: string;
    createdAt: string;
    updatedAt: string;
  };
  dataFrom: string;
}

/**
 * Get rating tags for all ratings (1-5)
 * @deprecated Use getFeedbackTags from @/shared/services/feedback-tags.api instead
 * This API is maintained for backward compatibility only. New implementations should use the unified feedback tags API.
 * @returns Rating tags organized by rating value
 */
export const getRatingTags = async (): Promise<RatingTagsResponse["data"]> => {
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

    // Use apiClient for consistent API calling
    const response = (await apiClient.get(API_URLS.getRatingTags, {
      customHeaders: customHeaders,
    })) as RatingTagsResponse;

    return response?.data || {};
  } catch (error) {
    console.error("[RatingAPI] ❌ Error fetching rating tags:", error);
    // Return empty object on error
    return {};
  }
};

/**
 * Submit rating feedback
 * @param payload - Rating submission payload
 * @returns Rating submission response
 */
export const submitRating = async (
  payload: SubmitRatingRequest,
): Promise<SubmitRatingResponse> => {
  try {
    // Get randomId for the request
    const randomId = await getOrCreateRandomId();

    // Prepare custom headers required by the API
    // Note: Content-Type is automatically set by apiClient
    const customHeaders: Record<string, string> = {
      accept: "*/*",
      "client-id": AUTH_CONFIG.clientId,
      "client-type": "PI_LENS_WEB",
      "client-version": process.env.PUBLIC_APP_VERSION as string,
      randomid: randomId,
    };

    // Use apiClient for consistent API calling
    const response = (await apiClient.post(API_URLS.submitRating, payload, {
      customHeaders: customHeaders,
    })) as SubmitRatingResponse;

    return response;
  } catch (error) {
    console.error("[RatingAPI] ❌ Error submitting rating:", error);
    throw error;
  }
};

export const ratingApiService = {
  getRatingTags,
  submitRating,
};
