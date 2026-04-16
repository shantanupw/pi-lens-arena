import { getVideoIdFromUrl } from "@/shared/utils/video.utils";

// Re-export from shared utils
export { getVideoIdFromUrl } from "@/shared/utils/video.utils";

/**
 * Get current YouTube video ID from active tab or URL params
 * Works in extension context (sidepanel) and new window context
 * @param fallbackVideoId - Fallback video ID to use if not found (default: "dQw4w9WgXcQ")
 */
export const getCurrentVideoId = async (
  fallbackVideoId: string = "693bdae578688b1948dd7fb1"
): Promise<string> => {
  try {
    // First, try to get videoId from URL query params (for new window context)
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const videoIdFromParams = urlParams.get("videoId");
      if (videoIdFromParams) {
        console.log("getCurrentVideoId: Found videoId from URL params", {
          videoIdFromParams,
        });
        return videoIdFromParams;
      }

      // Also check if current window URL is a YouTube URL
      const currentUrl = window.location.href;
      const videoIdFromCurrentUrl = getVideoIdFromUrl(currentUrl);
      if (videoIdFromCurrentUrl) {
        console.log("getCurrentVideoId: Found videoId from current URL", {
          videoIdFromCurrentUrl,
        });
        return videoIdFromCurrentUrl;
      }
    }

    // Try to get from chrome.tabs (for sidepanel context)
    if (typeof chrome !== "undefined" && chrome.tabs) {
      try {
        const tabs = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (tabs.length > 0 && tabs[0].url) {
          const videoId = getVideoIdFromUrl(tabs[0].url);
          if (videoId) {
            console.log("getCurrentVideoId: Found videoId from chrome.tabs", {
              videoId,
            });
            return videoId;
          }
        }
      } catch (tabsError) {
        console.log("getCurrentVideoId: chrome.tabs.query failed", {
          tabsError,
        });
      }
    }

    // Use fallback videoId if not found
    console.log("getCurrentVideoId: Using fallback videoId", {
      fallbackVideoId,
    });
    return fallbackVideoId;
  } catch (error) {
    console.log("getCurrentVideoId error", { error });
    // Return fallback on error
    return fallbackVideoId;
  }
};
