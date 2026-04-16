/**
 * Poll API Service
 * Handles synchronization of poll data across platforms (App, MWeb, DWeb)
 * Stores poll states against user_id<>video_url
 */

import { getOrCreateRandomId } from "@/shared/utils/storage.utils";
import { API_URLS, AUTH_CONFIG } from "@/shared/constants/api.constants";
import { apiClient } from "@/shared/services/api-client";

/**
 * Submit poll response via upvote-poll API endpoint
 * @param pollId - The poll ID
 * @param optionIds - Array of option IDs or integer answer
 */
const submitPollResponseV2 = async (
  pollId: string,
  optionIds: (string | number)[],
): Promise<void> => {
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

    // Convert optionIds to string array as required by API
    const optionIdStrings = optionIds.map((id) => String(id));

    // Use apiClient for consistent API calling
    await apiClient.put(
      API_URLS.upvotePoll,
      {
        optionId: optionIdStrings,
        pollId: pollId,
      },
      {
        customHeaders: customHeaders,
      },
    );
  } catch (error) {
    throw error;
  }
};

/**
 * Get active poll for a poll entity
 *
 * NOTE:
 * Backend expects **scheduleId** (poll entity id) in the URL:
 * `/v2/poll/entity/{scheduleId}/active-poll`
 *
 * @param entityId - Typically the scheduleId for the class/session
 * @returns Active poll data or null if no active poll
 */
const getActivePoll = async (entityId: string): Promise<any | null> => {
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
    const response = await apiClient.get(API_URLS.getActivePoll(entityId), {
      customHeaders: customHeaders,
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

      console.log("[PollAPI] ⏱️ Poll expiration check:", {
        pollStartTime: pollData.pollStartTime,
        expiryDuration: pollData.expiryDuration,
        pollEndTime,
        serverTime,
        isExpired,
        remainingSeconds: isExpired ? 0 : pollEndTime - serverTime,
      });

      if (isExpired) {
        console.log("[PollAPI] ⏰ Poll has expired, not returning active poll");
        return null;
      }
    }

    // Attach serverTime to poll data for client-side validation
    if (serverTime) {
      pollData.serverTime = serverTime;
    }

    return pollData;
  } catch (error) {
    console.error("[PollAPI] ❌ Error fetching active poll:", error);
    // Return null if no active poll (404) or other error
    return null;
  }
};

export const pollApiService = {
  submitPollResponseV2,
  getActivePoll,
};
