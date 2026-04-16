import { messaging } from "../../../shared/lib/messaging";
import { MessageAction } from "../../../shared/lib/constants";

export const initWatchHistoryBridge = (): void => {
  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;

    if (event.data?.type === "PI_LENS_VIDEO_ACTIVITY_FROM_HISTORY") {
      const { videoId, activityId } = event.data.payload || {};

      if (videoId && activityId) {
        console.log("[Content] Received video activity from watch history", {
          videoId,
          activityId,
        });

        try {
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

