/**
 * Feedback Tags API Service
 * Handles fetching dynamic feedback tags for different feedback types
 */

import { apiClient } from "@/shared/services/api-client";
import { API_URLS, AUTH_CONFIG } from "@/shared/constants/api.constants";
import { getOrCreateRandomId } from "@/shared/utils/storage.utils";
import {
  FeedbackTypes,
  FeedbackTagsResponse,
  FeedbackTagsData,
} from "@/shared/types/feedback.types";

/**
 * Get feedback tags for a specific feedback type
 * @param type - Feedback type (POLLS, RESOURCE, RESOURCE_ITEM, RESOURCE_SUMMARY, PYQS, etc.)
 * @returns Normalized feedback tags data with rating_0 and rating_6 configurations
 */
export const getFeedbackTags = async (
  type: FeedbackTypes,
): Promise<FeedbackTagsData> => {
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
    const response = (await apiClient.get(API_URLS.getFeedbackTags(type), {
      customHeaders,
    })) as FeedbackTagsResponse;

    // Return the data property from the response (rating_0 and rating_6 configs)
    return response?.data || {};
  } catch (error) {
    console.error(
      `[FeedbackTagsAPI] ❌ Error fetching feedback tags for type ${type}:`,
      error,
    );
    // Return empty object on error - allows feedback to continue with text-only input
    return {};
  }
};

/**
 * Feedback tags API service
 */
export const feedbackTagsService = {
  getFeedbackTags,
};
