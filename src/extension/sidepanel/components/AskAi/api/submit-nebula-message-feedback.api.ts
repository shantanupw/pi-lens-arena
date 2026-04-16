import { apiClient } from "@/shared/services/api-client";
import { API_URLS, AUTH_CONFIG } from "@/shared/constants/api.constants";
import { getAccessToken, getUser } from "@/shared/utils/storage.utils";

export interface NebulaMessageFeedbackRequest {
  /**
   * The assistant message id for the entity feedback is attached to.
   */
  entityId: string;
  conversationId: string;
  answerText: string;

  /**
   * 0 for thumbs down, 6 for thumbs up.
   */
  feedbackRating: 0 | 6;

  /**
   * Free-form feedback string (empty for thumbs up).
   */
  feedback: string;

  /**
   * Currently kept empty as per requirement.
   */
  questionText?: string;

  /**
   * Tools used while generating the message.
   */
  toolsUsed?: unknown[];
}

export const submitNebulaMessageFeedback = async (
  payload: NebulaMessageFeedbackRequest,
): Promise<unknown> => {
  const user = await getUser();
  let userId = (user as any)?._id as string | undefined;
  let userIdSource: "storage" | "token" | "unknown" = userId ? "storage" : "unknown";

  // Fallback: sometimes `user` isn't populated in storage for the current context.
  // In that case, extract `_id` from the JWT payload (`data._id`) without verifying signature.
  if (!userId) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      const parts = accessToken.split(".");
      if (parts.length >= 2) {
        try {
          const base64Url = parts[1];
          const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
          const decoded = decodeURIComponent(
            atob(base64)
              .split("")
              .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
              .join(""),
          );
          const json = JSON.parse(decoded) as any;
          userId = (json?.data?._id as string | undefined) || (json?.data?.userId as string | undefined);
          userIdSource = userId ? "token" : "unknown";
        } catch (error) {
          console.error("submitNebulaMessageFeedback JWT decode failed", {
            error,
          });
        }
      }
    }
  }

  if (!userId) {
    throw new Error(
      "submitNebulaMessageFeedback: missing userId (storage and token both empty)",
    );
  }

  // These headers match the sample curl structure closely.
  // Header builder already injects auth token + `randomid`, but we override what is required.
  const customHeaders: Record<string, string> = {
    accept: "*/*",
    "client-id": AUTH_CONFIG.clientId,
    "client-type": "WEB",
    // Used by backend for analytics/versioning; keep in sync with sample curl.
    "x-sdk-version": "0.0.20-maintenance-4",
    "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
  };

  if (typeof window !== "undefined") {
    customHeaders.origin = window.location.origin;
    customHeaders.referer = window.location.href;
  }

  const requestBody = {
    feedback: payload.feedback,
    feedbackType: "message",
    feedbackRating: payload.feedbackRating,
    userId,
    entityId: payload.entityId,
    questionText: payload.questionText ?? "",
    answerText: payload.answerText,
    conversationId: payload.conversationId,
    toolsUsed: payload.toolsUsed ?? [],
  };

  console.log("submitNebulaMessageFeedback payload", {
    endpoint: API_URLS.nebulaFeedback,
    userIdSource,
    entityId: payload.entityId,
    conversationId: payload.conversationId,
    feedbackRating: payload.feedbackRating,
    feedbackType: "message",
    questionText: payload.questionText ?? "",
    answerTextLength: payload.answerText?.length ?? 0,
  });

  return apiClient.post(API_URLS.nebulaFeedback, requestBody, {
    customHeaders,
  });
};

