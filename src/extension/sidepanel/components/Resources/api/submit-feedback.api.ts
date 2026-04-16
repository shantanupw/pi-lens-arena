import { apiClient } from "@/shared/services/api-client";
import { API_URLS } from "@/shared/constants/api.constants";
import { getUser } from "@/shared/utils/storage.utils";
import { FeedbackTypes } from "@/shared/types/feedback.types";

export type FeedbackType =
  | FeedbackTypes.RESOURCE
  | FeedbackTypes.RESOURCE_ITEM
  | FeedbackTypes.RESOURCE_SUMMARY;

export interface FeedbackItem {
  sectionName: string;
  title?: string;
  url?: string;
}

/**
 * Feedback submission request payload
 */
export interface SubmitFeedbackRequest {
  typeId: string;
  type: FeedbackType;
  reasons: string[];
  rating: number; // 1 for thumbs up, 0 for thumbs down
  description?: string;
  feedbackItem?: FeedbackItem;
}

/**
 * Check feedback status response
 */
export interface FeedbackStatusResponse {
  success: boolean;
  statusCode: number;
  data: {
    isRated: boolean;
  };
}

/**
 * Feedback submission response structure
 */
export interface SubmitFeedbackResponse {
  success: boolean;
  data?: any;
  message?: string;
}

/**
 * Helper to get userId from storage
 */
const getUserId = async (): Promise<string | null> => {
  try {
    const user = await getUser();

    if (!user) {
      return null;
    }

    const userId =
      (user as any)?.userId || (user as any)?.id || (user as any)?._id;

    return userId || null;
  } catch (error) {
    console.error("getUserId error", { error });
    return null;
  }
};

export interface CheckFeedbackStatusParams {
  /**
   * Resource entity ID
   */
  typeId: string;
  /**
   * Feedback type.
   * - RESOURCE: General resource feedback (no url)
   * - RESOURCE_ITEM: PDF-level feedback for a specific resource item (requires url)
   * - RESOURCE_SUMMARY: Summary-level feedback (no url query param)
   */
  type?: FeedbackType;
  /**
   * Fully qualified PDF URL for RESOURCE_ITEM feedback.
   * Required for RESOURCE_ITEM, ignored for RESOURCE_SUMMARY.
   */
  url?: string;
}

/**
 * Check feedback status for a resource.
 * When API returns null (no feedback or 30-day window elapsed), caller should show feedback input.
 * When API returns data, user has already given feedback — don't prompt again.
 * - For RESOURCE_ITEM, we pass the PDF url so backend can determine per-PDF feedback.
 * - For RESOURCE_SUMMARY, we do NOT send the url query parameter.
 * @returns Feedback status response (data null or isRated false = show feedback UI)
 */
export const checkFeedbackStatus = async (
  params: CheckFeedbackStatusParams
): Promise<FeedbackStatusResponse> => {
  try {
    const resolvedType: FeedbackType =
      params.type ?? FeedbackTypes.RESOURCE_ITEM;

    const searchParams = new URLSearchParams({
      type: resolvedType,
      typeId: params.typeId,
    });

    if (resolvedType === FeedbackTypes.RESOURCE_ITEM && params.url) {
      searchParams.append("url", params.url);
    }

    const userId = await getUserId();
    const customHeaders: Record<string, string> = {};

    if (userId) {
      customHeaders["userid"] = userId;
    }

    const response = (await apiClient.get(
      `${API_URLS.submitFeedback}?${searchParams.toString()}`,
      {
        customHeaders,
      }
    )) as FeedbackStatusResponse | null;

    // API returns null when no feedback (or after 30 days) — treat as not rated
    const normalized: FeedbackStatusResponse = response?.data != null
      ? response
      : { success: true, statusCode: 200, data: { isRated: false } };

    return normalized;
  } catch (error) {
    console.error("checkFeedbackStatus error", { error, params });
    throw error;
  }
};

/**
 * Submit feedback for video summary
 * @param payload - Feedback submission payload
 * @returns Feedback submission response
 */
export const submitFeedback = async (
  payload: SubmitFeedbackRequest
): Promise<SubmitFeedbackResponse> => {
  try {
    console.log("submitFeedback payload", payload);

    const userId = await getUserId();
    const customHeaders: Record<string, string> = {};

    if (userId) {
      customHeaders["userid"] = userId;
    }

    const response = (await apiClient.post(API_URLS.submitFeedback, payload, {
      customHeaders,
    })) as SubmitFeedbackResponse;

    return response;
  } catch (error) {
    console.error("submitFeedback error", { error, payload });
    throw error;
  }
};
