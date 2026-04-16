import { MessageAction } from "@/shared/lib/constants";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";

let setCurrentVideoIdRef: ((value: string | null) => void) | null = null;
let setVideoEntityRef: ((value: any | null) => void) | null = null;

interface RegisterSettersParams {
  setCurrentVideoId: (value: string | null) => void;
  setVideoEntity: (value: any | null) => void;
}

export const registerSidepanelContextSetters = (
  params: RegisterSettersParams
) => {
  setCurrentVideoIdRef = params.setCurrentVideoId;
  setVideoEntityRef = params.setVideoEntity;
};

/**
 * Get the video ID of the active tab in the current window.
 * This ensures the sidepanel only responds to updates for its associated tab.
 */
const getActiveTabVideoId = async (): Promise<string | null> => {
  if (typeof chrome === "undefined" || !chrome.tabs) {
    return null;
  }
  
  try {
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    
    if (tabs.length > 0 && tabs[0].url) {
      return getVideoIdFromUrl(tabs[0].url);
    }
  } catch (error) {
    console.log("[messageListeners] Error getting active tab video ID:", error);
  }
  
  return null;
};

// Top-level listener so it stays active while sidepanel page is loaded
if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
    if (message?.action === MessageAction.VIDEO_ENTITY_UPDATE) {
      const { videoId, videoEntity } = message.payload || {};

      // Verify this update is for the sidepanel's active tab
      getActiveTabVideoId().then((activeVideoId) => {
        // Only update if the video ID matches the active tab's video
        // or if we don't have a video ID yet (initial load)
        if (!activeVideoId || activeVideoId === videoId) {
          if (setCurrentVideoIdRef) {
            setCurrentVideoIdRef(videoId || null);
          }

          if (setVideoEntityRef) {
            setVideoEntityRef(videoEntity?.data || null);
          }
        } else {
          console.log(
            "[messageListeners] Ignoring video entity update for different tab",
            { receivedVideoId: videoId, activeVideoId }
          );
        }
      });
    }
  });
}
