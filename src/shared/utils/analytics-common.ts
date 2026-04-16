/**
 * Common analytics event property helpers.
 * Gathers reusable properties (video_url, platform, session_id) from chrome.storage.local
 * so future events can share the same base shape.
 */

import { StorageKey } from "@/shared/lib/constants";

export interface CommonEventProperties {
  video_url: string;
  platform: string;
  session_id: string;
  user_id: string;
}

/**
 * Read common event properties from chrome.storage.local.
 * - video_url: built from the videoId stored in CURRENT_VIDEO_ENTITY
 * - platform: always "dweb" for the desktop extension
 * - session_id: TOKEN_CONTEXT.randomId
 * - user_id: from the "user" storage key
 */
export const getCommonEventProperties =
  async (): Promise<CommonEventProperties> => {
    const defaults: CommonEventProperties = {
      video_url: "",
      platform: "dweb",
      session_id: "",
      user_id: "",
    };

    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return defaults;
    }

    const result = await chrome.storage.local.get([
      StorageKey.TOKEN_CONTEXT,
      "CURRENT_VIDEO_ENTITY",
      "user",
    ]);

    // session_id from TOKEN_CONTEXT.randomId
    let sessionId = "";
    try {
      const raw = result[StorageKey.TOKEN_CONTEXT];
      const tokenContext =
        typeof raw === "string" ? JSON.parse(raw) : raw;
      sessionId = tokenContext?.randomId ?? "";
    } catch {
      // ignore parse errors
    }

    // video_url from CURRENT_VIDEO_ENTITY.videoId
    const videoId = result.CURRENT_VIDEO_ENTITY?.videoId ?? "";
    const videoUrl = videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : "";

    // user_id from "user" storage key
    let userId = "";
    try {
      const rawUser = result.user;
      const user = typeof rawUser === "string" ? JSON.parse(rawUser) : rawUser;
      userId = user?._id ?? user?.id ?? "";
    } catch {
      // ignore parse errors
    }

    return {
      video_url: videoUrl,
      platform: "dweb",
      session_id: sessionId,
      user_id: userId,
    };
  };

/**
 * Check whether the ASK_AI entity inside CURRENT_VIDEO_ENTITY has state === "COMPLETED"
 * (i.e. the transcript is ready).
 */
export const getHasTranscript = async (): Promise<boolean> => {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return false;
  }

  const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
  const videoEntity = result.CURRENT_VIDEO_ENTITY?.videoEntity;
  const entities: Array<{ type?: string; state?: string }> =
    videoEntity?.data?.entities ?? videoEntity?.entities ?? [];

  const askAiEntity = entities.find(
    (e) => e.type?.toUpperCase().trim() === "ASK_AI",
  );
  return askAiEntity?.state?.toUpperCase().trim() === "COMPLETED";
};

/**
 * Returns true if this is the first time the user clicks Ask AI
 * (i.e. ASK_AI_HAS_CLICKED has not been set yet). Also persists the flag.
 */
export const consumeIsFirstAskAiClick = async (): Promise<boolean> => {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return true;
  }

  const key = StorageKey.ASK_AI_HAS_CLICKED;
  const existing = await chrome.storage.local.get(key);

  if (existing[key]) {
    return false;
  }

  await chrome.storage.local.set({ [key]: true });
  return true;
};
