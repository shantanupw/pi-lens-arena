import { messaging } from "../../../shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants";
import { captureAskAiScreenshotIfPossible } from "../floating-icon/askai-screenshot";

export const registerAskAiScreenshotHandlers = (): void => {
  messaging.on(MessageAction.ASKAI_CAPTURE_SCREENSHOT, async () => {
    const result = await captureAskAiScreenshotIfPossible();
    return result;
  });
};

