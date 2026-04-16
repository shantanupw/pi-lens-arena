import { isYouTube, isWatchPage } from "../../lib/utils";
import {
  initializeFloatingIcon,
  handleToggleMessage,
} from "../../services/floating-icon.service";
import {
  removeFloatingIcon,
  handleVideoEntityUpdateForFloatingIcon,
  hideNotification,
  showNotification,
  closeDropdown,
} from "../floating-icon/floating-icon";
import { messaging } from "../../../shared/lib/messaging";
import { MessageAction, SidepanelOptionId } from "../../../shared/lib/constants";
import { getVideoIdFromUrl } from "../../../shared/utils/video.utils";
import {
  initializeVideoActivityMonitor,
  cleanupVideoActivityMonitor,
} from "../video-activity-monitor";

/**
 * Wait for the floating icon wrapper to appear in the DOM.
 * Polls every 200 ms, up to `maxWaitMs` (default 5 s).
 * Resolves `true` when found, `false` on timeout.
 */
const waitForFloatingIconWrapper = (
  maxWaitMs = 5000,
): Promise<boolean> => {
  return new Promise((resolve) => {
    if (document.getElementById("pi-lens-wrapper")) {
      resolve(true);
      return;
    }
    const interval = 200;
    let elapsed = 0;
    const timer = setInterval(() => {
      elapsed += interval;
      if (document.getElementById("pi-lens-wrapper")) {
        clearInterval(timer);
        resolve(true);
      } else if (elapsed >= maxWaitMs) {
        clearInterval(timer);
        resolve(false);
      }
    }, interval);
  });
};

/**
 * Read PENDING_DEEP_LINK from chrome.storage.local, validate it, and show
 * a tooltip on the floating icon so the user can tap to open the sidepanel.
 */
const consumePendingDeepLink = (currentVideoId: string): void => {
  chrome.storage.local
    .get("PENDING_DEEP_LINK")
    .then(async (result) => {
      const pendingDeepLink = result.PENDING_DEEP_LINK as
        | { videoId: string; redirectionType?: string; timestamp: number }
        | undefined;

      if (!pendingDeepLink) return;

      const DEEP_LINK_MAX_AGE_MS = 24 * 60 * 60 * 1000;
      const isExpired =
        Date.now() - pendingDeepLink.timestamp > DEEP_LINK_MAX_AGE_MS;

      if (isExpired) {
        console.log("[Content] 🗑️ Pending deep link expired, clearing");
        await chrome.storage.local.remove("PENDING_DEEP_LINK");
        return;
      }

      if (pendingDeepLink.videoId !== currentVideoId) {
        console.log("[Content] ⏭️ Deep link videoId mismatch", {
          pending: pendingDeepLink.videoId,
          current: currentVideoId,
        });
        return;
      }

      // Match — clear storage to prevent re-trigger
      await chrome.storage.local.remove("PENDING_DEEP_LINK");

      const optionMap: Record<string, SidepanelOptionId> = {
        resources: SidepanelOptionId.RESOURCES,
        pyq: SidepanelOptionId.PYQS,
        quiz: SidepanelOptionId.QUIZ,
      };
      const targetOption = pendingDeepLink.redirectionType
        ? optionMap[pendingDeepLink.redirectionType] || SidepanelOptionId.RESOURCES
        : SidepanelOptionId.RESOURCES;

      const labelMap: Record<string, string> = {
        resources: "Resources",
        pyq: "PYQs",
        quiz: "Quiz",
      };
      const label = pendingDeepLink.redirectionType
        ? labelMap[pendingDeepLink.redirectionType] || "Pi Lens"
        : "Pi Lens";

      console.log("[Content] 🔗 Consuming deep link, waiting for floating icon", {
        videoId: currentVideoId,
        redirectionType: pendingDeepLink.redirectionType,
        targetOption,
      });

      // Wait for the floating icon wrapper to appear in the DOM
      // (it's created asynchronously by initializeFloatingIcon)
      const wrapperReady = await waitForFloatingIconWrapper();
      if (!wrapperReady) {
        console.warn(
          "[Content] ⚠️ Floating icon wrapper not found after timeout, cannot show deep link tooltip",
        );
        return;
      }

      // Show tooltip on the existing floating icon.
      // The user's click provides the user-gesture that
      // chrome.sidePanel.open() requires in MV3.
      showNotification(
        `Open ${label}`,
        0, // no auto-hide — wait for user click
        async () => {
          try {
            await messaging.sendToBackground(MessageAction.OPEN_SIDE_PANEL, {
              optionId: targetOption,
              videoId: currentVideoId,
            });
            await hideNotification();
          } catch (error) {
            console.error(
              "[Content] ⚠️ Failed to open sidepanel via deep link click:",
              error,
            );
          }
        },
        targetOption,
        undefined, // default WATCH_PAGE category
      );
    })
    .catch((err) => {
      console.log("[Content] ⚠️ Error checking pending deep link:", err);
    });
};

// Track current URL to detect navigation
let currentUrl = window.location.href;
let navigationTimeout: ReturnType<typeof setTimeout> | null = null;

// Function to check and initialize floating icon and video activity monitor
const checkAndInitialize = (): void => {
  if (!isYouTube()) {
    // Remove icon if not on YouTube
    removeFloatingIcon();
    cleanupVideoActivityMonitor();
    return;
  }

  const isWatch = isWatchPage();

  // Show floating icon only on watch pages
  if (isWatch) {
    console.log("YouTube watch page detected, checking extension state");
    // Remove existing icon first to ensure clean injection
    removeFloatingIcon();
    // Small delay to ensure DOM is ready
    setTimeout(() => {
      initializeFloatingIcon();
      // Initialize video activity monitor for seek tracking
      initializeVideoActivityMonitor();

      // Check for a pending deep link.
      // We use a standalone DOM notification instead of showNotification()
      // because the floating icon wrapper (#pi-lens-wrapper) is created
      // asynchronously and may not exist yet.
      const currentVideoId = getVideoIdFromUrl(window.location.href);
      if (currentVideoId) {
        consumePendingDeepLink(currentVideoId);
      }
    }, 200);
    // Hide notification on watch page (if any)
    hideNotification().catch((error) => {
      console.error("[Content] Error hiding notification on watch page", {
        error,
      });
    });
  } else {
    // Remove icon, cleanup video monitor, and hide notification on other pages
    removeFloatingIcon();
    cleanupVideoActivityMonitor();
    hideNotification().catch((error) => {
      console.error("[Content] Error hiding notification", { error });
    });
  }
};

// Debounced navigation handler
const handleNavigation = (): void => {
  if (navigationTimeout) {
    clearTimeout(navigationTimeout);
  }
  navigationTimeout = setTimeout(() => {
    if (window.location.href !== currentUrl) {
      currentUrl = window.location.href;
      console.log("Navigation detected to:", currentUrl);

      // Notify background script about video change for video entity fetch
      if (
        currentUrl.includes("youtube.com/watch") &&
        !currentUrl.includes("/shorts/")
      ) {
        const videoId = new URLSearchParams(new URL(currentUrl).search).get("v");
        if (videoId) {
          console.log(
            "[Content] Notifying background about video change:",
            videoId,
          );
          messaging
            .sendToBackground(MessageAction.REQUEST_VIDEO_ENTITY, {
              videoId,
              url: currentUrl,
            })
            .catch((error) => {
              console.log(
                "[Content] Failed to request video entity from background:",
                error,
              );
            });
        }
      }

      checkAndInitialize();
    }
  }, 300);
};

const setupYouTubeNavigationListener = (): void => {
  if (!isYouTube()) return;

  // Listen for YouTube's navigation events (primary method)
  document.addEventListener("yt-navigate-finish", () => {
    console.log("YouTube navigation finished (yt-navigate-finish)");
    handleNavigation();
  });

  // Also listen for yt-navigate-start
  document.addEventListener("yt-navigate-start", () => {
    console.log("YouTube navigation started (yt-navigate-start)");
  });

  // Intercept history API calls (pushState/replaceState)
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function (...args) {
    originalPushState.apply(history, args);
    handleNavigation();
  };

  history.replaceState = function (...args) {
    originalReplaceState.apply(history, args);
    handleNavigation();
  };

  // Listen for popstate (back/forward navigation)
  window.addEventListener("popstate", () => {
    console.log("Popstate navigation detected");
    handleNavigation();
  });

  // More frequent URL check (every 500ms) for better detection
  setInterval(() => {
    if (window.location.href !== currentUrl) {
      console.log("URL changed detected via interval check");
      handleNavigation();
    }
  }, 500);

  // Observe DOM changes in YouTube's main content area
  const observer = new MutationObserver(() => {
    // Check if URL changed
    if (window.location.href !== currentUrl) {
      console.log("URL changed detected via DOM observer");
      handleNavigation();
    }
  });

  // Start observing when body is available
  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  } else {
    const bodyObserver = new MutationObserver(() => {
      if (document.body) {
        observer.observe(document.body, {
          childList: true,
          subtree: true,
        });
        bodyObserver.disconnect();
      }
    });
    bodyObserver.observe(document.documentElement, {
      childList: true,
    });
  }
};

export const initYouTubeNavigation = (): void => {
  // Initial check
  checkAndInitialize();

  // Setup navigation listener
  setupYouTubeNavigationListener();
};

