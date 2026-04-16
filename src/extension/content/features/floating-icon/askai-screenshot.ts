import { StorageKey } from "@/shared/lib/constants";

const ASKAI_PAUSE_OVERLAY_ID = "pi-lens-askai-pause-overlay";
const ASKAI_PAUSE_OVERLAY_VISIBLE_MS = 5000;
const ASKAI_PAUSE_OVERLAY_FADE_OUT_MS = 500;

const removeAskAiPauseOverlay = (): void => {
  const existing = document.getElementById(ASKAI_PAUSE_OVERLAY_ID);
  if (!existing) {
    return;
  }

  existing.remove();
};

const showAskAiPauseOverlay = (): void => {
  try {
    const playerContainer =
      document.querySelector<HTMLElement>(".html5-video-player") ??
      document.querySelector<HTMLElement>("#movie_player");

    if (!playerContainer) {
      return;
    }

    removeAskAiPauseOverlay();

    const overlayRoot = document.createElement("div");
    overlayRoot.id = ASKAI_PAUSE_OVERLAY_ID;

    const inner = document.createElement("div");
    inner.className = "pi-lens-askai-pause-overlay-inner";

    const beforeText = document.createTextNode("We\u2019ve ");
    const highlight = document.createElement("span");
    highlight.className = "pi-lens-askai-pause-overlay-word-highlight";
    highlight.textContent = "paused";
    const afterText = document.createTextNode(
      " the video so that you can focus on your doubt",
    );

    inner.appendChild(beforeText);
    inner.appendChild(highlight);
    inner.appendChild(afterText);

    overlayRoot.appendChild(inner);

    playerContainer.style.position =
      playerContainer.style.position || "relative";
    playerContainer.appendChild(overlayRoot);

    const visibleTimeout = window.setTimeout(() => {
      inner.classList.add("fade-out");

      window.setTimeout(() => {
        removeAskAiPauseOverlay();
      }, ASKAI_PAUSE_OVERLAY_FADE_OUT_MS);
    }, ASKAI_PAUSE_OVERLAY_VISIBLE_MS);

    overlayRoot.dataset.timeoutId = String(visibleTimeout);
  } catch (error) {
    console.error("[AskAiScreenshot] Error showing AskAi pause overlay", {
      error,
    });
  }
};

interface AskAiScreenshotResult {
  captured: boolean;
  time: number | null;
}

/**
 * Pauses the main player video (when playing past 0s) and shows the Ask AI
 * explanation overlay. Shared with screenshot capture and opening Ask AI from the overlay UI.
 */
export const pausePlayingVideoAndShowAskAiOverlayIfApplicable = (): void => {
  try {
    const videoElement =
      document.querySelector<HTMLVideoElement>("video.video-stream");

    if (!videoElement) {
      return;
    }

    if (!videoElement.paused && videoElement.currentTime > 0) {
      videoElement.pause();
      showAskAiPauseOverlay();
    }
  } catch (error) {
    console.error(
      "[AskAiScreenshot] Error in pausePlayingVideoAndShowAskAiOverlayIfApplicable",
      { error },
    );
  }
};

export const captureAskAiScreenshotIfPossible =
  async (): Promise<AskAiScreenshotResult> => {
    try {
      const videoElement =
        document.querySelector<HTMLVideoElement>("video.video-stream");

      if (!videoElement) {
        return { captured: false, time: null };
      }

      const currentTimeSeconds = Math.round(videoElement.currentTime || 0);

      if (typeof chrome !== "undefined" && chrome.storage?.local) {
        const existing = await chrome.storage.local.get(
          StorageKey.ASKAI_SCREENSHOT_TIME,
        );
        const previousTime = existing[
          StorageKey.ASKAI_SCREENSHOT_TIME
        ] as number | undefined;

        if (
          typeof previousTime === "number" &&
          previousTime === currentTimeSeconds
        ) {
          return { captured: false, time: currentTimeSeconds };
        }
      }

      pausePlayingVideoAndShowAskAiOverlayIfApplicable();

      const { videoWidth, videoHeight } = videoElement;

      if (!videoWidth || !videoHeight) {
        return { captured: false, time: currentTimeSeconds };
      }

      const canvas = document.createElement("canvas");
      canvas.width = videoWidth;
      canvas.height = videoHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        return { captured: false, time: currentTimeSeconds };
      }

      context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL("image/jpeg");

      if (!dataUrl) {
        return { captured: false, time: currentTimeSeconds };
      }

      if (typeof chrome !== "undefined" && chrome.storage?.local) {
        await chrome.storage.local.remove(StorageKey.ASKAI_SCREENSHOT);
        await chrome.storage.local.set({
          [StorageKey.ASKAI_SCREENSHOT]: dataUrl,
          [StorageKey.ASKAI_SCREENSHOT_TIME]: currentTimeSeconds,
        });
      }

      return { captured: true, time: currentTimeSeconds };
    } catch (error) {
      console.error("[AskAiScreenshot] Error capturing AskAi screenshot", {
        error,
      });
      return { captured: false, time: null };
    }
  };

