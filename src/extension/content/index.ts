// Content script for injecting floating icon on YouTube pages and socket detection for live class pages
import { initYouTubeNavigation } from "./features/youtube-navigation";
import { registerFloatingIconContentHandlers } from "./features/floating-icon/content-messaging";
import { registerUserContentHandlers } from "./features/user/content-messaging";
import { registerAskAiVoiceHandlers } from "./features/askai-voice/content-messaging";
import { registerAskAiScreenshotHandlers } from "./features/askai-screenshot/content-messaging";
import { initWatchHistoryBridge } from "./features/watch-history";
import {
  isSameWindowMessage,
  isValidWebToExtensionMessage,
  PI_LENS_EXTENSION_TO_WEB_TYPES,
  PI_LENS_WEB_TO_EXTENSION_TYPES,
  postExtensionToWebBridge,
} from "@/shared/messaging/web-extension-protocol";
import { messaging } from "@/shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants";

console.log("Content script loaded");

// Inject a marker to indicate extension is installed
document.documentElement.setAttribute("data-pi-lens-extension", "true");

// Set global variable to indicate extension is installed
(window as any).__PI_LENS_EXTENSION_INSTALLED__ = true;

// Listen for ping messages from the web page (YouTube watch context)
window.addEventListener("message", (event) => {
  if (!isSameWindowMessage(event)) return;
  if (event.data?.type !== PI_LENS_WEB_TO_EXTENSION_TYPES.EXTENSION_PING)
    return;
  if (!isValidWebToExtensionMessage(event.data)) return;
  postExtensionToWebBridge(
    { type: PI_LENS_EXTENSION_TO_WEB_TYPES.EXTENSION_PING_RESPONSE },
    event.origin,
  );
});

// Initialize YouTube navigation, floating icon behavior, and related listeners
initYouTubeNavigation();

// Register feature-specific messaging handlers
registerFloatingIconContentHandlers();
registerUserContentHandlers();
registerAskAiVoiceHandlers();
registerAskAiScreenshotHandlers();
initWatchHistoryBridge();

// Setup messaging listener for content script
messaging.setupListener();

// Listen for video activity from watch history page (via window.postMessage)
const setupWatchHistoryMessageListener = (): void => {
  window.addEventListener("message", async (event) => {
    if (!isSameWindowMessage(event)) return;
    if (event.origin !== window.location.origin) return;
    if (!isValidWebToExtensionMessage(event.data)) return;

    // Check if this is a video activity from watch history
    if (
      event.data.type ===
      PI_LENS_WEB_TO_EXTENSION_TYPES.VIDEO_ACTIVITY_FROM_HISTORY
    ) {
      const { videoId, activityId } =
        (event.data.payload as { videoId?: string; activityId?: string }) || {};

      if (videoId && activityId) {
        console.log("[Content] Received video activity from watch history", {
          videoId,
          activityId,
        });

        try {
          // Forward to background script
          await messaging.sendToBackground(
            MessageAction.STORE_PENDING_ACTIVITY_ID,
            {
              videoId,
              activityId,
            },
          );

          console.log("[Content] Forwarded video activity to background", {
            videoId,
            activityId,
          });
        } catch (error) {
          console.error(
            "[Content] Error forwarding video activity to background:",
            error,
          );
        }
      }
    }
  });
};

// Setup watch history message listener
setupWatchHistoryMessageListener();

// Fetch Unleash feature flags from background on content script load
const fetchUnleashFlagsFromBackground = async (): Promise<void> => {
  try {
    console.log("[Content] Requesting Unleash flags from background...");
    const flags = await messaging.sendToBackground(
      MessageAction.GET_UNLEASH_FLAGS,
    );
    console.log("[Content] Unleash flags received:", JSON.stringify(flags));
  } catch (error) {
    console.error("[Content] Error fetching Unleash flags:", error);
  }
};

// Fetch flags on initial load
fetchUnleashFlagsFromBackground();

// Re-fetch flags on YouTube SPA navigation (page reload / yt-navigate-finish)
document.addEventListener("yt-navigate-finish", () => {
  console.log("[Content] YouTube navigation detected, re-fetching Unleash flags");
  fetchUnleashFlagsFromBackground();
});

// User details are now requested above for socket connection
// This section removed - user details requested for all pages now
