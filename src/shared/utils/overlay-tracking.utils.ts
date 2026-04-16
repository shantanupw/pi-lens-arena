/**
 * Overlay Tracking Utilities
 * Helper functions to detect overlay state, video state, position, mode, etc.
 */

import { isExtensionContext } from "./platform.utils";
import { getVideoIdFromUrl } from "./video.utils";

/**
 * Get video playback state from YouTube page
 * @returns "playing" | "paused" | "no_video"
 */
export const getVideoState = (): "playing" | "paused" | "no_video" => {
  try {
    // Check if we're on a YouTube watch page
    if (!window.location.href.includes("youtube.com/watch")) {
      return "no_video";
    }

    // Try to get video element from YouTube
    const videoElement =
      document.querySelector<HTMLVideoElement>("video.video-stream");

    if (!videoElement) {
      return "no_video";
    }

    // Check if video is paused
    if (videoElement.paused) {
      return "paused";
    }

    // Check if video is playing
    if (!videoElement.paused && videoElement.currentTime > 0) {
      return "playing";
    }

    return "paused";
  } catch (error) {
    console.log("[Overlay Tracking] Error detecting video state:", error);
    return "no_video";
  }
};

/**
 * Get video type (live or recorded)
 * @param videoId - Optional video ID to check
 * @returns "live" | "recorded"
 */
export const getVideoType = async (
  videoId?: string,
): Promise<"live" | "recorded"> => {
  try {
    // If videoId not provided, try to get from URL
    if (!videoId) {
      const urlVideoId = getVideoIdFromUrl(window.location.href);
      videoId = urlVideoId || undefined;
    }

    if (!videoId) {
      return "recorded";
    }

    // Check if video is live by looking for live indicator on YouTube page
    const liveIndicator = document.querySelector(
      '[aria-label*="live"], .ytp-live-badge, [class*="live"]',
    );

    if (liveIndicator) {
      return "live";
    }

    // Fallback: Check video entity from storage if available
    if (isExtensionContext() && chrome.storage) {
      try {
        const result = await chrome.storage.local.get([
          `VIDEO_ENTITY_${videoId}`,
        ]);
        const videoEntity = result[`VIDEO_ENTITY_${videoId}`];
        if (videoEntity?.data?.isLive === true) {
          return "live";
        }
      } catch (error) {
        // Ignore storage errors
      }
    }

    return "recorded";
  } catch (error) {
    console.log("[Overlay Tracking] Error detecting video type:", error);
    return "recorded";
  }
};

/**
 * Get overlay position (left or right)
 * In extension sidepanel, it's typically on the right side
 * @returns "left" | "right"
 */
export const getOverlayPosition = (): "left" | "right" => {
  try {
    // For Chrome extension sidepanel, it's always on the right
    if (isExtensionContext()) {
      return "right";
    }

    // For web, check if sidepanel is on left or right
    // This would depend on your web implementation
    // Default to right for now
    return "right";
  } catch (error) {
    console.log("[Overlay Tracking] Error detecting overlay position:", error);
    return "right";
  }
};

/**
 * Get overlay mode (half or full) - web only
 * @returns "half" | "full" | null (null for extension)
 */
export const getOverlayMode = (): "half" | "full" | null => {
  try {
    // In extension, sidepanel is always full, but this param is web-only
    if (isExtensionContext()) {
      return null;
    }

    // For web, check if overlay is in half or full mode
    // This would depend on your web implementation
    // You might check CSS classes, width, etc.
    const overlay = document.querySelector(
      '[class*="overlay"], [class*="sidepanel"]',
    );

    if (overlay) {
      const width = overlay.getBoundingClientRect().width;
      const viewportWidth = window.innerWidth;

      // If overlay takes more than 50% of viewport, consider it full
      if (width >= viewportWidth * 0.5) {
        return "full";
      }
      return "half";
    }

    return "half"; // Default
  } catch (error) {
    console.log("[Overlay Tracking] Error detecting overlay mode:", error);
    return null;
  }
};

/**
 * Get screen orientation (portrait or landscape) - Android only
 * @returns "portrait" | "landscape" | null (null for non-Android)
 */
export const getScreenOrientation = (): "portrait" | "landscape" | null => {
  try {
    // This is Android-only, so for web/extension return null
    if (!isExtensionContext()) {
      // Check if we're on Android
      const userAgent = navigator.userAgent.toLowerCase();
      if (!userAgent.includes("android")) {
        return null;
      }
    } else {
      // Extension context - not Android
      return null;
    }

    // Check orientation
    if (window.screen.orientation) {
      const orientation = window.screen.orientation.type;
      if (orientation.includes("portrait")) {
        return "portrait";
      }
      if (orientation.includes("landscape")) {
        return "landscape";
      }
    }

    // Fallback: check window dimensions
    if (window.innerHeight > window.innerWidth) {
      return "portrait";
    }
    return "landscape";
  } catch (error) {
    console.log(
      "[Overlay Tracking] Error detecting screen orientation:",
      error,
    );
    return null;
  }
};

/**
 * Get current video ID from URL
 * @returns video ID or null
 */
export const getCurrentVideoId = (): string | null => {
  return getVideoIdFromUrl(window.location.href);
};

/**
 * Map sidepanel option ID to tool name
 * @param optionId - Sidepanel option ID
 * @returns tool name
 */
export const mapOptionIdToTool = (
  optionId: string,
):
  | "quiz"
  | "notes"
  | "doubts"
  | "resources"
  | "polls"
  | "launch_app"
  | null => {
  const optionIdLower = optionId.toLowerCase();

  if (optionIdLower === "quiz" || optionIdLower.includes("quiz")) return "quiz";
  if (optionIdLower === "pyqs" || optionIdLower.includes("pyq")) return "notes"; // PYQS maps to notes
  if (optionIdLower.includes("doubts")) return "doubts";
  if (optionIdLower === "resources" || optionIdLower.includes("resource"))
    return "resources";
  if (optionIdLower === "polls" || optionIdLower.includes("poll"))
    return "polls";
  if (optionIdLower.includes("launch") || optionIdLower.includes("app"))
    return "launch_app";

  return null;
};

/**
 * Determine action type when tool is clicked
 * @param optionId - Sidepanel option ID
 * @returns "open_in_overlay" | "open_in_app" | "redirect"
 */
export const getToolAction = (
  _optionId: string,
): "open_in_overlay" | "open_in_app" | "redirect" => {
  // Most tools open in overlay (sidepanel)
  // This might need adjustment based on your implementation
  return "open_in_overlay";
};

/**
 * Detect reason for overlay disappearance
 * @param context - Optional context object with additional info
 * @returns reason string
 */
export const getOverlayDisappearReason = async (context?: {
  isExtensionDisabled?: boolean;
  isTabBackground?: boolean;
  isDormant?: boolean;
  isUserDrag?: boolean;
}): Promise<
  | "yt_background"
  | "extension_disabled"
  | "app_killed"
  | "user_drag_hide"
  | "dormant"
> => {
  try {
    // Check if extension is disabled
    if (context?.isExtensionDisabled) {
      return "extension_disabled";
    }

    // Check if tab went to background (YouTube background)
    if (context?.isTabBackground || document.hidden) {
      return "yt_background";
    }

    // Check if overlay went dormant (auto-hide due to inactivity)
    if (context?.isDormant) {
      return "dormant";
    }

    // Check if user dragged to hide
    if (context?.isUserDrag) {
      return "user_drag_hide";
    }

    // Check extension enabled state from storage
    if (isExtensionContext() && chrome.storage) {
      try {
        const result = await chrome.storage.local.get("EXTENSION_ENABLED");
        const isEnabled = result.EXTENSION_ENABLED !== false;
        if (!isEnabled) {
          return "extension_disabled";
        }
      } catch (error) {
        // Ignore storage errors
      }
    }

    // Default to user_drag_hide (most common case - user manually closed)
    return "user_drag_hide";
  } catch (error) {
    console.log("[Overlay Tracking] Error detecting disappear reason:", error);
    return "user_drag_hide";
  }
};
