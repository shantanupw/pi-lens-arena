import { MessageAction } from "@/shared/lib/constants";

export type SidePanelOpenResult = {
  opened?: boolean;
  closed?: boolean;
};

/**
 * Opens the extension side panel from a content-script user gesture without awaiting
 * chrome.runtime.sendMessage — required so Chrome keeps the gesture for
 * chrome.sidePanel.open() in the service worker.
 *
 * When `toggle` is true and the sidepanel is already open for this tab, the background
 * closes it instead (floating icon open/close).
 */
export function openSidePanelFromContentScript(
  payload: {
    optionId?: string;
    videoId?: string | null;
    toggle?: boolean;
  },
  onHandled?: (result: SidePanelOpenResult) => void,
): void {
  const openPayload: {
    optionId?: string;
    videoId?: string;
    toggle?: boolean;
  } = {};
  if (payload.optionId) {
    openPayload.optionId = payload.optionId;
  }
  if (payload.videoId) {
    openPayload.videoId = payload.videoId;
  }
  if (payload.toggle === true) {
    openPayload.toggle = true;
  }

  try {
    chrome.runtime.sendMessage(
      {
        action: MessageAction.OPEN_SIDE_PANEL,
        payload: openPayload,
      },
      (response: { success?: boolean; data?: SidePanelOpenResult; error?: string }) => {
        if (chrome.runtime.lastError) {
          console.error(
            "[openSidePanelFromContentScript]",
            chrome.runtime.lastError.message,
          );
          return;
        }
        if (response && response.success === false) {
          console.error(
            "[openSidePanelFromContentScript] Rejected:",
            response.error,
          );
          return;
        }
        console.log("[openSidePanelFromContentScript] Request handled");
        if (response?.data) {
          onHandled?.(response.data);
        }
      },
    );
  } catch (error) {
    console.error("[openSidePanelFromContentScript]", error);
  }
}
