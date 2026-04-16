/**
 * Video Activity Monitor
 * Monitors video elements in DOM for play, seek, and leave.
 * POST only: once on first play, on seek, and on video navigate/destroy.
 */

import { messaging } from "@/shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import { isWatchPage } from "../../lib/utils";


// Local state tracking
let currentVideoElement: HTMLVideoElement | null = null;
let currentVideoId: string | null = null;
let seekedHandler: ((e: Event) => void) | null = null;
let videoLoadedHandler: ((e: Event) => void) | null = null;
let sentVideoLoadedForVideoId: string | null = null; // Track which videoId we've sent event for
let isMonitoring = false;

// Navigation and polling state (to prevent leaks)
let navigationHandler: (() => void) | null = null;
let urlPollIntervalId: number | null = null;
let lastUrl: string | null = null;
let isInitialized = false;

/**
 * Find the active video element (one with duration > 0)
 */
const findActiveVideoElement = (): HTMLVideoElement | null => {
  try {
    const videos = document.getElementsByTagName("video");
    const video = videos[0] as HTMLVideoElement | undefined;

    if (video) {
      if (
        video.duration &&
        !isNaN(video.duration) &&
        video.duration > 0 &&
        isFinite(video.duration)
      ) {
        return video;
      }
    }
    return null;
  } catch (error) {
    console.error("[VideoMonitor] Error finding video element:", error);
    return null;
  }
};


/**
 * Handle seeked event - video was seeked
 * Sends VIDEO_SEEKED message to background for POST call
 */
const handleSeeked = (e: Event): void => {
  const video = e.target as HTMLVideoElement;
  if (!video) return;

  const currentTime = Math.floor(video.currentTime);
  const videoId = getVideoIdFromUrl(window.location.href);
  if (!videoId) return;

  console.log("[VideoMonitor] Video seeked - sending to background", {
    videoId,
    currentTime,
  });

  messaging
    .sendToBackground(MessageAction.VIDEO_SEEKED, {
      videoId,
      currentTime,
    })
    .catch((error) => {
      console.error("[VideoMonitor] Error sending seeked event:", error);
    });
};

/**
 * Send video loaded event - sends VIDEO_PLAYED once per video
 */
const sendVideoLoadedEvent = (video: HTMLVideoElement): void => {
  const currentTime = Math.floor(video.currentTime);
  const videoId = getVideoIdFromUrl(window.location.href);
  if (!videoId) return;

  // Only send if we haven't already sent for THIS specific videoId
  if (sentVideoLoadedForVideoId === videoId) {
    console.log("[VideoMonitor] Already sent video loaded for this videoId, skipping", {
      videoId,
    });
    return;
  }

  sentVideoLoadedForVideoId = videoId;

  console.log("[VideoMonitor] Video loaded - sending to background", {
    videoId,
    currentTime,
  });

  messaging
    .sendToBackground(MessageAction.VIDEO_PLAYED, {
      videoId,
      currentTime,
    })
    .catch((error) => {
      console.error("[VideoMonitor] Error sending video loaded event:", error);
    });
};

/**
 * Handle video loaded - video is ready to play. Sends VIDEO_PLAYED once per video for POST.
 * This fires when the video can start playing (canplay event).
 */
const handleVideoLoaded = (e: Event): void => {
  const video = e.target as HTMLVideoElement;
  if (!video) return;

  sendVideoLoadedEvent(video);
};

/**
 * Send VIDEO_ACTIVITY_LEAVE with current video time before cleanup (navigate/destroy).
 */
const sendLeaveAndCleanup = (): void => {
  if (currentVideoElement && currentVideoId) {
    const currentTime = Math.floor(currentVideoElement.currentTime);
    messaging
      .sendToBackground(MessageAction.VIDEO_ACTIVITY_LEAVE, {
        videoId: currentVideoId,
        currentTime,
      })
      .catch((error) => {
        console.error("[VideoMonitor] Error sending leave event:", error);
      });
  }

  // Remove all event listeners
  if (currentVideoElement && seekedHandler) {
    currentVideoElement.removeEventListener("seeked", seekedHandler);
  }
  if (currentVideoElement && videoLoadedHandler) {
    currentVideoElement.removeEventListener("canplay", videoLoadedHandler);
  }

  currentVideoElement = null;
  currentVideoId = null;
  seekedHandler = null;
  videoLoadedHandler = null;
  // Note: We keep sentVideoLoadedForVideoId to prevent duplicates during navigation transitions
  isMonitoring = false;
};

/**
 * Clean up video element event listeners (sends leave then removes listeners).
 */
const cleanupVideoListeners = (): void => {
  sendLeaveAndCleanup();
};

/**
 * Setup video activity monitoring for current video element
 */
const setupVideoActivityMonitoring = (): void => {
  if (!isWatchPage()) return;

  if (isMonitoring) {
    cleanupVideoListeners();
  }

  const video = findActiveVideoElement();
  if (!video) {
    // Retry after a delay if video not found yet
    setTimeout(() => {
      if (!isMonitoring && isInitialized) {
        setupVideoActivityMonitoring();
      }
    }, 1000);
    return;
  }

  currentVideoElement = video;
  currentVideoId = getVideoIdFromUrl(window.location.href);

  console.log("[VideoMonitor] Setting up monitoring for video loaded and seek events", {
    videoId: currentVideoId,
  });

  // Add event listeners
  seekedHandler = handleSeeked;
  video.addEventListener("seeked", seekedHandler);

  videoLoadedHandler = handleVideoLoaded;
  video.addEventListener("canplay", videoLoadedHandler);

  isMonitoring = true;

  // If video is already ready to play (has duration and is canplay state), trigger immediately
  if (video.readyState >= 3) {
    console.log("[VideoMonitor] Video already ready, sending video loaded immediately");
    sendVideoLoadedEvent(video);
  }
};

/**
 * Initialize video activity monitoring
 */
export const initializeVideoActivityMonitor = (): void => {
  // Guard against multiple initializations
  if (isInitialized) {
    // If already initialized, just re-setup monitoring for current video
    setupVideoActivityMonitoring();
    return;
  }

  console.log("[VideoMonitor] Initializing video activity monitor");
  isInitialized = true;

  setupVideoActivityMonitoring();

  // Create navigation handler and store reference
  navigationHandler = () => {
    cleanupVideoListeners();
    setTimeout(() => {
      if (isInitialized) {
        setupVideoActivityMonitoring();
      }
    }, 500);
  };

  // Register yt-navigate-finish listener
  document.addEventListener("yt-navigate-finish", navigationHandler);

  // Fallback URL change detection (store interval ID for cleanup)
  lastUrl = window.location.href;
  urlPollIntervalId = window.setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      if (navigationHandler) {
        navigationHandler();
      }
    }
  }, 500);
};

/**
 * Cleanup video activity monitor - removes all listeners and intervals
 */
export const cleanupVideoActivityMonitor = (): void => {
  // Clean up video element listeners
  cleanupVideoListeners();

  // Remove yt-navigate-finish listener
  if (navigationHandler) {
    document.removeEventListener("yt-navigate-finish", navigationHandler);
    navigationHandler = null;
  }

  // Clear URL polling interval
  if (urlPollIntervalId !== null) {
    clearInterval(urlPollIntervalId);
    urlPollIntervalId = null;
  }

  // Reset state
  lastUrl = null;
  currentVideoId = null;
  isInitialized = false;
};
