import { messaging } from "@/shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants";
import { isExtensionEnvironment } from "@/shared/utils/isExtensionEnvironment";

export const stopVoiceIfExtension = async (): Promise<void> => {
  if (!isExtensionEnvironment()) {
    return;
  }

  try {
    await messaging.sendToBackground<void, { transcript?: string }>(
      MessageAction.ASKAI_VOICE_STOP,
    );
  } catch (error) {
    console.error("AskAi voice stop error", { error });
  }
};
