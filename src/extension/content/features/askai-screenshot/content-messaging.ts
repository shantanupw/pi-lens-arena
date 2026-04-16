import { messaging } from "@/shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants";
import {
  captureAskAiScreenshotIfPossible,
  pausePlayingVideoAndShowAskAiOverlayIfApplicable,
} from "../floating-icon/askai-screenshot";

export const registerAskAiScreenshotHandlers = (): void => {
  messaging.on(MessageAction.ASKAI_CAPTURE_SCREENSHOT, async () => {
    const result = await captureAskAiScreenshotIfPossible();
    return result;
  });

  messaging.on(MessageAction.PAUSE_VIDEO_FOR_ASK_AI, async () => {
    pausePlayingVideoAndShowAskAiOverlayIfApplicable();
    return { ok: true as const };
  });
};
