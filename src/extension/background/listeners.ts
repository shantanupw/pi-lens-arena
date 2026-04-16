// Event listeners for background service worker
import {
  getVideoEntity,
  getVideoResources,
  getActivePoll,
  createVideoActivity,
} from "./api";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import { sendGa4Event } from "@/shared/services/ga-tracking/ga-tracking.service";
import {
  getSidepanelState,
  peekSidepanelState,
  setSidepanelState,
  getUserDetailsFromStorage,
  getUserIdFromStorage,
  getTokenFromStorage,
} from "./storage";
import { messaging } from "@/shared/lib/messaging";
import {
  setupSocketEventListeners,
  sendToSidepanelAndContent,
} from "./socket/socketEventHandler";
import {
  connectSocket,
  disconnectSocket,
  isSocketConnected,
  SocketConnectParams,
} from "./socket/socketInstance";
import { sendToSidepanel } from "./socket/socketEventHandler";
import {
  SidepanelOptionId,
  MessageAction,
  StorageKey,
} from "@/shared/lib/constants";
import { registerGlobalStateMessageHandlers } from "./global-state";
import { fetchUnleashFlags } from "./unleash";
import { EmitContext } from "@/shared/lib/constants/socketEnum";
import { clearAuthData } from "@/shared/utils/storage.utils";

const DOMAIN = "staging.physicswallah.live";
const VIDEO_ENTITY_POLL_INTERVAL_MS = 4000;
const VIDEO_TIME_UPDATE_INTERVAL_MS = 5000; // Update video time every 5 seconds

let currentPollingVideoId: string | null = null;
let videoEntityPollIntervalId: number | null = null;
// Guard to prevent concurrent calls to startVideoEntityPolling
let pollingStartPromise: Promise<void> | null = null;

/**
 * Stop AskAi voice recognition on a specific YouTube tab.
 * Used when the side panel closes, so STT does not keep listening.
 */
const stopAskAiVoiceInTab = async (
  tabId: number,
): Promise<{ transcript?: string } | null> => {
  try {
    const result = await messaging.sendToTab<unknown, { transcript?: string }>(
      tabId,
      MessageAction.ASKAI_VOICE_STOP,
      {},
    );
    return result;
  } catch (error) {
    console.error(
      "[Background][AskAi STT] Error stopping voice input in content script",
      { tabId, error },
    );
    return null;
  }
};

// Track video info per tab: { tabId: { videoId, lastVisitedAtSecond, activityId } }
const tabVideoInfo = new Map<
  number,
  { videoId: string; lastVisitedAtSecond: number; activityId?: string }
>();

// Track URL per tab to detect non-internal navigation (ignoring hash changes)
const tabUrlTracker = new Map<number, string>();

// Track for which tabs we should NEVER create a new activity via POST
// Once an activity exists for the current video (from watch history or a previous POST),
// we don't want the 5s interval to create another one.
const disableCreateForTab = new Set<number>();

// Store pending activityIds from watch history (keyed by videoId)
// When a video is opened from watch history, we store the activityId here
// and use it when handleVideoChange is called for that videoId
const pendingActivityIds = new Map<string, string>();

// Intervals to update video time per tab
const videoTimeUpdateIntervals = new Map<number, number>();

// Track tabs where video-activity was deferred due to PENDING entity state.
// When entity transitions to IN_PROCESS/COMPLETED, these tabs get their activity call.
const deferredActivityTabs = new Set<number>();

// Prevent concurrent video-activity API calls per tab (in-flight guard).
const activityCallInFlight = new Set<number>();

/**
 * Check if extension is enabled
 */
const isExtensionEnabled = async (): Promise<boolean> => {
  const result = await chrome.storage.local.get(StorageKey.EXTENSION_ENABLED);
  return result[StorageKey.EXTENSION_ENABLED] !== false; // Default to enabled
};

const CURRENT_VIDEO_ENTITY_KEY = "CURRENT_VIDEO_ENTITY";

/**
 * Get CURRENT_VIDEO_ENTITY state for a specific videoId from chrome.storage.local.
 */
const getStoredVideoEntityState = async (
  videoId: string,
): Promise<string | undefined> => {
  const stored = await chrome.storage.local.get(CURRENT_VIDEO_ENTITY_KEY);
  const storedEntity = stored?.CURRENT_VIDEO_ENTITY;
  if (!storedEntity?.videoId || storedEntity.videoId !== videoId) {
    return undefined;
  }

  const state =
    storedEntity?.videoEntity?.data?.state ??
    (storedEntity?.videoEntity as { state?: string })?.state;

  return state;
};

/**
 * Returns true if video-activity API is allowed for this videoId based on CURRENT_VIDEO_ENTITY.
 * We only call video-activity when state is IN_PROCESS or COMPLETED.
 * If there is no CURRENT_VIDEO_ENTITY for this videoId yet, we allow the call.
 */
const isVideoActivityAllowed = async (videoId: string): Promise<boolean> => {
  const state = await getStoredVideoEntityState(videoId);
  if (!state) {
    // No cached entity yet for this videoId – allow video-activity call.
    return true;
  }

  return state === "IN_PROCESS" || state === "COMPLETED";
};

/**
 * Returns true if CURRENT_VIDEO_ENTITY exists for this videoId and its state is REJECTED.
 * Used to skip video-entity API when video is rejected (e.g. SHORT_VIDEO).
 */
const isVideoEntityRejected = async (videoId: string): Promise<boolean> => {
  const state = await getStoredVideoEntityState(videoId);
  return state === "REJECTED";
};

/**
 * Returns true if we already have this videoId stored with state PENDING and academic === false.
 * When true, we should not start polling (or re-fetch) unless user clicks floating icon (process=true).
 */
const isStoredPendingNonAcademic = async (
  videoId: string,
): Promise<boolean> => {
  const stored = await chrome.storage.local.get(CURRENT_VIDEO_ENTITY_KEY);
  const storedEntity = stored?.CURRENT_VIDEO_ENTITY;
  if (!storedEntity?.videoId || storedEntity.videoId !== videoId) {
    return false;
  }
  const state =
    storedEntity?.videoEntity?.data?.state ??
    (storedEntity?.videoEntity as { state?: string })?.state;
  const academic =
    storedEntity?.videoEntity?.data?.academic ??
    (storedEntity?.videoEntity as { data?: { academic?: boolean } })?.data
      ?.academic;
  return state === "PENDING" && academic === false;
};

const stopVideoEntityPolling = () => {
  if (videoEntityPollIntervalId !== null) {
    clearInterval(videoEntityPollIntervalId);
    videoEntityPollIntervalId = null;
  }
  currentPollingVideoId = null;
  // Note: We don't clear pollingStartPromise here because it will be cleared
  // in the finally block of startVideoEntityPolling. This prevents issues
  // where stop is called while start is in progress.
};

/**
 * Process deferred video-activity calls for a given videoId.
 * Called when video-entity transitions to IN_PROCESS or COMPLETED.
 * Uses the latest lastVisitedAtSecond from tabVideoInfo so the server gets up-to-date progress.
 */
const processDeferredVideoActivities = async (videoId: string) => {
  const tabsToProcess: number[] = [];
  for (const tabId of deferredActivityTabs) {
    const info = tabVideoInfo.get(tabId);
    if (info && info.videoId === videoId) {
      tabsToProcess.push(tabId);
    }
  }

  for (const tabId of tabsToProcess) {
    deferredActivityTabs.delete(tabId);
    const info = tabVideoInfo.get(tabId);
    if (!info || info.videoId !== videoId) continue;
    if (activityCallInFlight.has(tabId)) continue;

    activityCallInFlight.add(tabId);
    try {
      console.log("[Background] 🔄 Executing deferred video-activity call", {
        videoId,
        tabId,
        lastVisitedAtSecond: info.lastVisitedAtSecond,
      });
      const response = await createVideoActivity({
        videoId,
        lastVisitedAtSecond: info.lastVisitedAtSecond,
      });
      const activityId = response?.data?._id;
      tabVideoInfo.set(tabId, { ...info, activityId });
      try {
        await messaging.sendToTab(tabId, MessageAction.VIDEO_ACTIVITY_CREATED, {
          success: true,
          data: response,
          videoId,
        });
      } catch {
        // Tab might have closed
      }
    } catch (error) {
      console.error(
        "[Background] ❌ Error executing deferred video-activity:",
        error,
      );
    } finally {
      activityCallInFlight.delete(tabId);
    }
  }
};

const updateCurrentVideoEntity = async (
  videoId: string,
  options?: { process?: boolean },
) => {
  try {
    // Check if token is available before calling API
    const token = await getTokenFromStorage();
    if (!token) {
      console.log(
        "[Background] ⏭️ Skipping video entity update - no token available",
        {
          videoId,
        },
      );
      // Send update to content scripts with no entities - this will allow content script
      // to decide whether to show loading or default state based on login status
      try {
        await messaging.sendToAllTabs(
          "*://*.youtube.com/*",
          MessageAction.VIDEO_ENTITY_UPDATE,
          {
            videoId,
            videoEntity: { data: { entities: [], state: "NOT_LOGGED_IN" } },
          },
        );
      } catch (e) {
        // Ignore errors
      }
      return null;
    }
    // Check if extension is enabled before making API calls
    const enabled = await isExtensionEnabled();
    if (!enabled) {
      console.log(
        "[Background] ⏸️ Extension is disabled, skipping video entity update",
        { videoId },
      );
      stopVideoEntityPolling();
      return null;
    }

    // Skip video-entity API if we already have this videoId with state REJECTED in storage
    if (await isVideoEntityRejected(videoId)) {
      console.log(
        "[Background] ⏭️ Skipping video-entity API - CURRENT_VIDEO_ENTITY is REJECTED for this videoId",
        { videoId },
      );
      const stored = await chrome.storage.local.get(CURRENT_VIDEO_ENTITY_KEY);
      return stored?.CURRENT_VIDEO_ENTITY?.videoEntity ?? null;
    }

    // Check if user details are ready before calling API
    const userDetails = await getUserDetailsFromStorage();
    if (!userDetails) {
      console.log(
        "[Background] ⏳ User details not ready yet, notifying content scripts to enable options for login",
      );

      // Send update to content scripts with no entities - this will allow content script
      // to decide whether to show loading or default state based on login status
      try {
        await messaging.sendToAllTabs(
          "*://*.youtube.com/*",
          MessageAction.VIDEO_ENTITY_UPDATE,
          {
            videoId,
            videoEntity: { data: { entities: [], state: "NOT_LOGGED_IN" } },
          },
        );
      } catch (e) {
        // Ignore errors
      }
      return null;
    }

    console.log("[Background] 🎬 Fetching video entity for videoId:", videoId, {
      process: options?.process,
    });
    try {
      const videoEntity = await getVideoEntity(videoId, options?.process);
      console.log("[Background] ✅ Video entity fetched:", videoEntity);

      // Validate videoEntity response structure
      if (!videoEntity) {
        console.error(
          "[Background] ❌ Video entity response is null or undefined",
          { videoId },
        );
        return null;
      }

      // Extract overall entity state (data.state) and isLive (default to false)
      const overallEntityState = videoEntity?.data?.state;
      const isLive = videoEntity?.data?.isLive ?? false;
      const academic = videoEntity?.data?.academic;

      // Stop polling ONLY if this is the video currently being polled AND it reached a terminal state
      // This prevents stopping polling for one video when another video's entity is updated
      if (
        currentPollingVideoId === videoId &&
        (overallEntityState === "REJECTED" ||
          overallEntityState === "COMPLETED" ||
          overallEntityState === "FAILED" ||
          isLive)
      ) {
        console.log(
          `[Background] 🛑 ${
            isLive
              ? "Live video detected"
              : "Overall entity state reached terminal state"
          }, stopping video entity polling`,
          {
            videoId,
            currentPollingVideoId,
            overallEntityState,
            isLive,
          },
        );
        stopVideoEntityPolling();
      } else if (
        currentPollingVideoId === videoId &&
        overallEntityState === "PENDING" &&
        academic === false &&
        options?.process !== true
      ) {
        // Started with academic=null so we polled; now response has academic=false → stop polling without process
        console.log(
          "[Background] 🛑 Stopping video entity polling: response has academic=false (poll without process not allowed), wait for icon click with process=true",
          { videoId, academic },
        );
        stopVideoEntityPolling();
      } else if (
        overallEntityState === "REJECTED" ||
        overallEntityState === "COMPLETED" ||
        overallEntityState === "FAILED" ||
        isLive
      ) {
        console.log(
          `[Background] 🛑 ${
            isLive
              ? "Live video detected"
              : "Overall entity state reached terminal state"
          }, stopping video entity polling`,
          {
            videoId,
            currentPollingVideoId,
            overallEntityState,
            isLive,
          },
        );
        stopVideoEntityPolling();
      } else if (
        overallEntityState === "REJECTED" ||
        overallEntityState === "COMPLETED" ||
        overallEntityState === "FAILED" ||
        isLive
      ) {
        // Log when a terminal state is detected but we're not polling this video
        console.log(
          `[Background] ℹ️ Terminal state detected for video that's not currently being polled`,
          {
            videoId,
            currentPollingVideoId,
            overallEntityState,
            isLive,
          },
        );
      }

      // Store the current video entity in chrome.storage.local under a single key
      try {
        const storageData = {
          CURRENT_VIDEO_ENTITY: {
            videoId,
            videoEntity,
          },
        };
        await chrome.storage.local.set(storageData);
        console.log("[Background] 💾 Current video entity updated in storage", {
          videoId,
          hasVideoEntity: !!videoEntity,
          videoEntityState: videoEntity?.data?.state,
          videoEntitySuccess: videoEntity?.success,
        });

        // Verify the storage update was successful
        const verifyStorage = await chrome.storage.local.get(
          "CURRENT_VIDEO_ENTITY",
        );
        if (
          verifyStorage?.CURRENT_VIDEO_ENTITY?.videoId === videoId &&
          verifyStorage?.CURRENT_VIDEO_ENTITY?.videoEntity
        ) {
          console.log(
            "[Background] ✅ Verified CURRENT_VIDEO_ENTITY storage update",
            {
              videoId,
              storedVideoId: verifyStorage.CURRENT_VIDEO_ENTITY.videoId,
            },
          );
        } else {
          console.error(
            "[Background] ❌ Failed to verify CURRENT_VIDEO_ENTITY storage update",
            {
              videoId,
              verifyStorage,
            },
          );
        }
      } catch (storageError) {
        console.error(
          "[Background] ❌ Error storing CURRENT_VIDEO_ENTITY in storage",
          {
            videoId,
            error: storageError,
            videoEntity,
          },
        );
      }

      // Trigger deferred video-activity calls when entity becomes actionable
      if (
        overallEntityState === "IN_PROCESS" ||
        overallEntityState === "COMPLETED"
      ) {
        processDeferredVideoActivities(videoId).catch((error) => {
          console.error(
            "[Background] ❌ Error processing deferred video activities:",
            error,
          );
        });
      }

      // Send to content scripts (for floating icon dropdown) - always send
      try {
        await messaging.sendToAllTabs(
          "*://*.youtube.com/*",
          MessageAction.VIDEO_ENTITY_UPDATE,
          {
            videoId,
            videoEntity,
          },
        );
        console.log(
          "[Background] ✅ Video entity update sent to content scripts",
          {
            videoId,
          },
        );
      } catch (contentScriptError) {
        console.log(
          "[Background] ⚠️ Failed to send video entity update to content scripts",
          {
            videoId,
            contentScriptError,
          },
        );
      }

      // Also send to sidepanel if it's marked as open
      try {
        const sidepanelState = await getSidepanelState();
        if (!sidepanelState.isOpen) {
          return videoEntity;
        }

        await chrome.runtime.sendMessage({
          action: MessageAction.VIDEO_ENTITY_UPDATE,
          payload: {
            videoId,
            videoEntity,
          },
        });
      } catch (messageError) {
        const message =
          messageError instanceof Error
            ? messageError.message
            : String(messageError);

        // Ignore the common "receiving end does not exist" noise
        if (message.includes("Receiving end does not exist")) {
          console.log(
            "[Background] ℹ️ Sidepanel not ready for VIDEO_ENTITY_UPDATE message",
            {
              videoId,
            },
          );
          return videoEntity;
        }

        console.log(
          "[Background] ⚠️ Failed to send video entity update to sidepanel",
          {
            videoId,
            messageError,
          },
        );
      }
      return videoEntity;
    } catch (error) {
      console.log("[Background] ❌ Error fetching video entity:", error);
      return null;
    }
  } catch (error) {
    console.log("[Background] ❌ Error in updateCurrentVideoEntity:", error);
    return null;
  }
};

const startVideoEntityPolling = async (
  videoId: string,
  options?: { process?: boolean },
) => {
  // Check if token is available before starting polling
  const token = await getTokenFromStorage();
  if (!token) {
    console.log(
      "[Background] ⏭️ Skipping video entity polling - no token available",
      {
        videoId,
      },
    );
    stopVideoEntityPolling();
    return;
  }
  // Check if extension is enabled before starting polling
  const enabled = await isExtensionEnabled();
  if (!enabled) {
    console.log(
      "[Background] ⏸️ Extension is disabled, skipping video entity polling",
      { videoId },
    );
    stopVideoEntityPolling();
    return;
  }

  // If already polling the same video, return early
  if (currentPollingVideoId === videoId && videoEntityPollIntervalId !== null) {
    console.log("[Background] ⏭️ Already polling this videoId, skipping", {
      videoId,
    });
    return;
  }

  // If there's already a start operation in progress, wait for it to complete
  if (pollingStartPromise) {
    console.log(
      "[Background] ⏳ Waiting for existing polling start to complete",
      {
        videoId,
      },
    );
    await pollingStartPromise;
    // After waiting, check again if we're already polling this video
    if (
      currentPollingVideoId === videoId &&
      videoEntityPollIntervalId !== null
    ) {
      console.log(
        "[Background] ⏭️ Already polling this videoId after wait, skipping",
        {
          videoId,
        },
      );
      return;
    }
  }

  // Don't start polling or call video-entity API if we already have this videoId with state REJECTED
  if (await isVideoEntityRejected(videoId)) {
    console.log(
      "[Background] ⏭️ Skipping video entity polling - CURRENT_VIDEO_ENTITY is REJECTED for this videoId",
      { videoId },
    );
    return;
  }

  // Create a promise to track this start operation
  pollingStartPromise = (async () => {
    try {
      // Stop any existing polling before starting a new one
      stopVideoEntityPolling();

      // Set currentPollingVideoId immediately to prevent race conditions
      currentPollingVideoId = videoId;

      console.log("[Background] 🎬 Initial video entity fetch before polling", {
        videoId,
        process: options?.process,
      });

      // Run immediately once
      const videoEntity = await updateCurrentVideoEntity(videoId, {
        process: options?.process,
      });

      // Extract overall entity state (data.state) and isLive (default to false)
      const overallEntityState = videoEntity?.data?.state;
      const isLive = videoEntity?.data?.isLive ?? false;
      const academic = videoEntity?.data?.academic;

      // If after the first call polling was stopped (terminal state or live), don't start the interval
      if (
        isLive ||
        overallEntityState === "REJECTED" ||
        overallEntityState === "COMPLETED" ||
        overallEntityState === "FAILED" ||
        !currentPollingVideoId ||
        currentPollingVideoId !== videoId // Check if videoId changed during async operation
      ) {
        console.log(
          "[Background] 🛑 Polling not started: video is live or overall entity state reached terminal state",
          {
            overallEntityState,
            isLive,
            videoId,
            currentPollingVideoId,
          },
        );
        currentPollingVideoId = null;
        return;
      }

      // When academic === false and we did not request process=true (e.g. not from icon click), do not auto-poll
      if (academic === false && options?.process !== true) {
        console.log(
          "[Background] 🛑 Polling not started: academic=false, only poll when user clicks floating icon with process=true",
          { videoId, academic },
        );
        currentPollingVideoId = null;
        return;
      }

      // Double-check that interval wasn't already created by another concurrent call
      if (videoEntityPollIntervalId !== null) {
        console.log(
          "[Background] ⚠️ Interval already exists, clearing before creating new one",
          {
            videoId,
            existingIntervalId: videoEntityPollIntervalId,
          },
        );
        clearInterval(videoEntityPollIntervalId);
        videoEntityPollIntervalId = null;
      }

      console.log("[Background] 🔁 Starting video entity polling interval", {
        videoId,
        intervalMs: VIDEO_ENTITY_POLL_INTERVAL_MS,
      });

      // Then poll on interval
      videoEntityPollIntervalId = setInterval(async () => {
        if (!currentPollingVideoId || currentPollingVideoId !== videoId) {
          console.log(
            "[Background] 🛑 Stopping polling: videoId mismatch or cleared",
            {
              currentPollingVideoId,
              expectedVideoId: videoId,
            },
          );
          stopVideoEntityPolling();
          return;
        }

        // Check token before each polling call
        const token = await getTokenFromStorage();
        if (!token) {
          console.log(
            "[Background] ⏭️ Stopping polling - token no longer available",
            {
              videoId: currentPollingVideoId,
            },
          );
          stopVideoEntityPolling();
          return;
        }
        // Check if extension is still enabled before each poll
        const enabled = await isExtensionEnabled();
        if (!enabled) {
          console.log(
            "[Background] ⏸️ Extension disabled during polling, stopping",
            { videoId: currentPollingVideoId },
          );
          stopVideoEntityPolling();
          return;
        }

        updateCurrentVideoEntity(currentPollingVideoId, {
          process: options?.process,
        }).catch(() => {
          // Error is already logged in updateCurrentVideoEntity
        });
      }, VIDEO_ENTITY_POLL_INTERVAL_MS) as unknown as number;
    } finally {
      // Clear the promise so subsequent calls can proceed
      pollingStartPromise = null;
    }
  })();

  // Wait for the start operation to complete
  await pollingStartPromise;
};

/**
 * Send user details to all content scripts
 */
const sendUserDetailsToContentScripts = async () => {
  try {
    // Using storage instead of API as /v1/users/self is deprecated
    const userDetails = await getUserDetailsFromStorage();
    console.log(
      "User details fetched from storage, sending to content scripts:",
      userDetails,
    );

    // Send to all YouTube tabs
    await messaging.sendToAllTabs(
      "*://*.youtube.com/*",
      MessageAction.USER_DETAILS_UPDATE,
      {
        userDetails,
      },
    );
  } catch (error) {
    console.log("Error fetching or sending user details:", error);
  }
};

/**
 * Fetch and start polling video entity for a YouTube tab
 * Called automatically when YouTube tab is detected (similar to user-config)
 * @param tabUrl - YouTube tab URL
 * @param options - process: true when triggered from floating icon click for academic=false PENDING
 */
const fetchAndStoreVideoEntity = async (
  tabUrl: string,
  options?: { process?: boolean },
) => {
  const videoId = getVideoIdFromUrl(tabUrl);

  if (!videoId) {
    console.log("[Background] ⚠️ No videoId found in URL:", tabUrl);
    // Stop polling when there is no valid video
    stopVideoEntityPolling();
    return;
  }

  // Check if token is available before starting polling
  const token = await getTokenFromStorage();
  if (!token) {
    console.log(
      "[Background] ⏭️ Skipping video entity fetch and polling - no token available",
      {
        videoId,
        tabUrl,
      },
    );
    // Notify content scripts so they can set options to DEFAULT for non-logged-in users
    // instead of staying stuck on LOADING
    try {
      await messaging.sendToAllTabs(
        "*://*.youtube.com/*",
        MessageAction.VIDEO_ENTITY_UPDATE,
        {
          videoId,
          videoEntity: { data: { entities: [], state: "NOT_LOGGED_IN" } },
        },
      );
    } catch (e) {
      // Ignore errors
    }
    return;
  }

  // When not requesting process=true: skip fetch/poll if we already have PENDING + academic=false
  // (only poll when user clicks floating icon with process=true)
  if (
    options?.process !== true &&
    (await isStoredPendingNonAcademic(videoId))
  ) {
    console.log(
      "[Background] ⏭️ Skipping video entity fetch - already have PENDING + academic=false for this videoId, wait for icon click with process=true",
      { videoId },
    );
    return;
  }

  await startVideoEntityPolling(videoId, options);
};

/**
 * Programmatically close the sidepanel for a specific tab.
 * Since there is no direct close() API for background scripts,
 * we disable and re-enable the side panel for the tab.
 */
const closeSidePanelForTab = async (tabId: number) => {
  try {
    const sidepanelState = await getSidepanelState();

    // Only proceed if this tab is the one that has the sidepanel open
    if (!sidepanelState.isOpen || sidepanelState.tabId !== tabId) {
      return;
    }

    console.log(`[Background] 🚪 Closing sidepanel for tab ${tabId}`);

    const sidePanelExt = chrome.sidePanel as typeof chrome.sidePanel & {
      close?: (options: { tabId: number }) => Promise<void>;
    };

    if (typeof sidePanelExt.close === "function") {
      try {
        await sidePanelExt.close({ tabId });
        console.log(`[Background] ✅ sidePanel.close() done for tab ${tabId}`);
      } catch (closeErr) {
        console.warn(
          "[Background] sidePanel.close failed, using setOptions fallback:",
          closeErr,
        );
        await chrome.sidePanel.setOptions({
          tabId: tabId,
          enabled: false,
        });
        await chrome.sidePanel.setOptions({
          tabId: tabId,
          path: "sidepanel/index.html",
          enabled: true,
        });
      }
    } else {
      // Force close by disabling (older Chrome without sidePanel.close)
      await chrome.sidePanel.setOptions({
        tabId: tabId,
        enabled: false,
      });
      await chrome.sidePanel.setOptions({
        tabId: tabId,
        path: "sidepanel/index.html",
        enabled: true,
      });
    }

    await setSidepanelState(null, false);

    // Clear the temporary SIDEPANEL_OPTION so a stale selection doesn't
    // interfere when the panel is re-opened.
    chrome.storage.local
      .remove(StorageKey.SIDEPANEL_OPTION)
      .catch((err) =>
        console.error(
          "[Background] Failed to clear SIDEPANEL_OPTION on close",
          err,
        ),
      );

    messaging
      .sendToTab(tabId, MessageAction.CLOSE_DROPDOWN, {})
      .catch((err) =>
        console.error("[Background] Failed to send CLOSE_DROPDOWN", err),
      );

    console.log(`[Background] ✅ Sidepanel closed for tab ${tabId}`);
  } catch (error) {
    console.error(
      `[Background] ❌ Error closing sidepanel for tab ${tabId}:`,
      error,
    );
  }
};

/**
 * Get video current time from content script
 */
const getVideoCurrentTimeFromContentScript = async (
  tabId: number,
): Promise<number> => {
  try {
    const response = await messaging.sendToTab<
      unknown,
      { currentTime: number }
    >(tabId, MessageAction.GET_VIDEO_CURRENT_TIME, {});
    return response?.currentTime || 0;
  } catch (error) {
    console.log(
      "[Background] ⚠️ Could not get video current time from content script:",
      error,
    );
    return 0;
  }
};

/**
 * Stop video time update interval for a tab
 */
const stopVideoTimeUpdate = (tabId: number) => {
  const interval = videoTimeUpdateIntervals.get(tabId);
  if (interval) {
    clearInterval(interval);
    videoTimeUpdateIntervals.delete(tabId);
  }

  // When we stop time updates for a tab (e.g. video/navigation change),
  // allow future videos in this tab to create a new activity if needed.
  disableCreateForTab.delete(tabId);
};

/**
 * Start periodic video time updates for a tab
 */
const startVideoTimeUpdate = (tabId: number, videoId: string) => {
  // Stop any existing interval for this tab
  stopVideoTimeUpdate(tabId);

  // Get existing info to preserve activityId
  const existingInfo = tabVideoInfo.get(tabId);
  const existingActivityId =
    existingInfo && existingInfo.videoId === videoId
      ? existingInfo.activityId
      : undefined;

  // Update immediately
  getVideoCurrentTimeFromContentScript(tabId).then((currentTime) => {
    // Preserve activityId if it exists
    const currentInfo = tabVideoInfo.get(tabId);
    const preservedActivityId =
      currentInfo && currentInfo.videoId === videoId
        ? currentInfo.activityId
        : existingActivityId;

    tabVideoInfo.set(tabId, {
      videoId,
      lastVisitedAtSecond: currentTime,
      activityId: preservedActivityId,
    });
  });

  // Set up interval to update every 5 seconds
  const interval = setInterval(async () => {
    const currentTime = await getVideoCurrentTimeFromContentScript(tabId);
    const currentInfo = tabVideoInfo.get(tabId);
    if (currentInfo && currentInfo.videoId === videoId) {
      // Check for pending activityId from watch history (in case handleVideoChange hasn't run yet)
      const pendingActivityId = pendingActivityIds.get(videoId);

      // Preserve activityId - never overwrite it if it exists
      // Priority: currentInfo.activityId > existingActivityId > pendingActivityId
      const preservedActivityId =
        currentInfo.activityId || existingActivityId || pendingActivityId;

      // If we found a pending activityId, use it and remove from map
      if (pendingActivityId && !currentInfo.activityId) {
        console.log(
          "[Background] 🔄 Found pending activityId in interval, using it",
          {
            tabId,
            videoId,
            activityId: pendingActivityId,
          },
        );
        pendingActivityIds.delete(videoId);
      }

      // Update last visited time (preserve activityId)
      // Note: We track the time but don't call PUT here - PUT is only called on tab close/navigation
      tabVideoInfo.set(tabId, {
        videoId,
        lastVisitedAtSecond: currentTime,
        activityId: preservedActivityId,
      });
    }
  }, VIDEO_TIME_UPDATE_INTERVAL_MS) as unknown as number;

  videoTimeUpdateIntervals.set(tabId, interval);
};

/**
 * Handle video change - call API for previous video and track new video
 */
const handleVideoChange = async (tabId: number, newVideoId: string) => {
  try {
    const previousVideoInfo = tabVideoInfo.get(tabId);

    // First time landing on a video in this tab (no previous tracking)
    if (!previousVideoInfo) {
      const currentTime = await getVideoCurrentTimeFromContentScript(tabId);

      // Check if activityId was already synced from URL (from watch history)
      const existingInfo = tabVideoInfo.get(tabId);
      const existingActivityId =
        existingInfo && existingInfo.videoId === newVideoId
          ? existingInfo.activityId
          : undefined;

      // Check if there's a pending activityId from watch history
      const pendingActivityId = pendingActivityIds.get(newVideoId);

      // Use pending activityId if available, otherwise use existing one
      const activityIdToUse = pendingActivityId || existingActivityId;

      console.log("[Background] 🎬 First video detected in tab", {
        tabId,
        newVideoId,
        currentTime,
        existingActivityId,
        pendingActivityId,
        activityIdToUse,
      });

      // If activityId exists (from pending or synced from URL), skip POST and just start tracking
      if (activityIdToUse) {
        console.log(
          "[Background] ✅ Using activityId from watch history, skipping POST",
          {
            tabId,
            videoId: newVideoId,
            activityId: activityIdToUse,
            source: pendingActivityId ? "pending" : "existing",
          },
        );

        // Remove from pending map since we're using it now
        if (pendingActivityId) {
          pendingActivityIds.delete(newVideoId);
        }

        // Update with current time
        tabVideoInfo.set(tabId, {
          videoId: newVideoId,
          lastVisitedAtSecond: currentTime,
          activityId: activityIdToUse,
        });

        disableCreateForTab.add(tabId);

        startVideoTimeUpdate(tabId, newVideoId);
        await startVideoEntityPolling(newVideoId);
        return;
      }

      // No existing activityId - activity created on first play (VIDEO_PLAYED)
      tabVideoInfo.set(tabId, {
        videoId: newVideoId,
        lastVisitedAtSecond: currentTime,
        activityId: undefined,
      });
      startVideoTimeUpdate(tabId, newVideoId);
      await startVideoEntityPolling(newVideoId);
      return;
    }

    // If there was a previous video, call API for it using stored lastVisitedAtSecond
    if (previousVideoInfo && previousVideoInfo.videoId !== newVideoId) {
      console.log("[Background] 🎬 Video changed detected", {
        tabId,
        previousVideoId: previousVideoInfo.videoId,
        newVideoId,
        lastVisitedAtSecond: previousVideoInfo.lastVisitedAtSecond,
      });

      // Close sidepanel when video changes on YouTube
      await closeSidePanelForTab(tabId);

      // Video changed — the persisted module belongs to the old video, clear it
      // so re-opening the sidepanel on the new video starts at home.
      chrome.storage.local
        .remove([
          StorageKey.SIDEPANEL_ACTIVE_OPTION,
          StorageKey.SIDEPANEL_ACTIVE_HASH_PATH,
          StorageKey.SIDEPANEL_VIDEO_ID,
          StorageKey.RESOURCES_SUB_VIEW_STATE,
        ])
        .catch((err) =>
          console.error(
            "[Background] Failed to clear active option on video change",
            err,
          ),
        );

      // Get the latest time from content script before the video changes
      // This ensures we have the most up-to-date time for the previous video
      let finalTime = previousVideoInfo.lastVisitedAtSecond;
      try {
        const latestTime = await getVideoCurrentTimeFromContentScript(tabId);
        // Only use the latest time if it's reasonable (not 0, which might indicate video already changed)
        if (latestTime > 0) {
          finalTime = latestTime;
          console.log(
            "[Background] ⏱️ Got latest time from content script before video change",
            {
              tabId,
              previousVideoId: previousVideoInfo.videoId,
              storedTime: previousVideoInfo.lastVisitedAtSecond,
              latestTime,
              usingTime: finalTime,
            },
          );
        }
      } catch (error) {
        console.log(
          "[Background] ⚠️ Could not get latest time from content script, using stored time",
          {
            tabId,
            error,
            storedTime: previousVideoInfo.lastVisitedAtSecond,
          },
        );
      }

      // POST for previous video on navigate (no PUT - POST only); only when allowed by CURRENT_VIDEO_ENTITY
      const token = await getTokenFromStorage();
      if (token && (await isVideoActivityAllowed(previousVideoInfo.videoId))) {
        try {
          console.log(
            "[Background] 📹 POST video activity for previous video (navigate)",
            {
              videoId: previousVideoInfo.videoId,
              lastVisitedAtSecond: finalTime,
            },
          );
          const response = await createVideoActivity({
            videoId: previousVideoInfo.videoId,
            lastVisitedAtSecond: finalTime,
          });
          console.log(
            "[Background] ✅ Video activity POST for previous video",
            {
              videoId: previousVideoInfo.videoId,
              response,
            },
          );
          await messaging.sendToTab(
            tabId,
            MessageAction.VIDEO_ACTIVITY_CREATED,
            {
              success: true,
              data: response,
              videoId: previousVideoInfo.videoId,
            },
          );
        } catch (error) {
          console.error(
            "[Background] ❌ Error POSTing video activity for previous video:",
            error,
          );
        }
      }

      // Stop time updates for previous video
      stopVideoTimeUpdate(tabId);

      // Create activity for the new video and start tracking
      const currentTime = await getVideoCurrentTimeFromContentScript(tabId);

      // Check if activityId was already synced from URL (from watch history)
      const existingInfo = tabVideoInfo.get(tabId);
      const existingActivityId =
        existingInfo && existingInfo.videoId === newVideoId
          ? existingInfo.activityId
          : undefined;

      // Check if there's a pending activityId from watch history
      const pendingActivityId = pendingActivityIds.get(newVideoId);

      // Use pending activityId if available, otherwise use existing one
      const activityIdToUse = pendingActivityId || existingActivityId;

      // If activityId exists (from pending or synced from URL), skip POST and just start tracking
      if (activityIdToUse) {
        console.log(
          "[Background] ✅ Using activityId from watch history for new video, skipping POST",
          {
            tabId,
            videoId: newVideoId,
            activityId: activityIdToUse,
            source: pendingActivityId ? "pending" : "existing",
          },
        );

        // Remove from pending map since we're using it now
        if (pendingActivityId) {
          pendingActivityIds.delete(newVideoId);
        }

        // Update with current time
        tabVideoInfo.set(tabId, {
          videoId: newVideoId,
          lastVisitedAtSecond: currentTime,
          activityId: activityIdToUse,
        });

        startVideoTimeUpdate(tabId, newVideoId);
        await startVideoEntityPolling(newVideoId);
        return;
      }

      // Activity created on first play (VIDEO_PLAYED), not here
      tabVideoInfo.set(tabId, {
        videoId: newVideoId,
        lastVisitedAtSecond: currentTime,
        activityId: undefined,
      });
      startVideoTimeUpdate(tabId, newVideoId);
      await startVideoEntityPolling(newVideoId);
    }
  } catch (error) {
    console.error("[Background] ❌ Error in handleVideoChange:", error);
  }
};

/**
 * Setup message handlers using messaging client
 */
const setupMessageHandlers = () => {
  // Global state handlers (pi_lens_global_state)
  registerGlobalStateMessageHandlers();

  // Handle getToken request
  messaging.on(MessageAction.GET_TOKEN, async () => {
    const result = await chrome.storage.local.get([StorageKey.TOKEN_CONTEXT]);
    return result[StorageKey.TOKEN_CONTEXT] as string | undefined;
  });

  // Handle Unleash feature flags request
  messaging.on(MessageAction.GET_UNLEASH_FLAGS, async () => {
    const flags = await fetchUnleashFlags();
    return flags;
  });

  // Handle getUserDetails request
  // Using storage instead of API as /v1/users/self is deprecated
  messaging.on(MessageAction.GET_USER_DETAILS, async () => {
    const userDetails = await getUserDetailsFromStorage();
    return userDetails;
  });

  // Handle get sidepanel state request
  messaging.on(MessageAction.GET_SIDEPANEL_STATE, async () => {
    const state = await getSidepanelState();
    return state;
  });

  // Handle GA event tracking
  messaging.on(MessageAction.TRACK_GA_EVENT, async (message) => {
    const { eventName, params } =
      (message.payload as {
        eventName?: string;
        params?: Record<string, any>;
      }) || {};

    if (!eventName) {
      console.error(
        "[Background] ❌ Event name is missing in GA tracking request",
      );
      return { success: false, error: "Event name is required" };
    }

    try {
      console.log("[Background] 📊 Tracking GA event:", eventName, params);
      const result = await sendGa4Event(eventName, params || {});
      return result;
    } catch (error) {
      console.error("[Background] ❌ Error tracking GA event:", error);
      return { success: false, error: String(error) };
    }
  });

  // Handle getVideoEntity request
  messaging.on(MessageAction.GET_VIDEO_ENTITY, async (message) => {
    console.log(
      "[Background] 📨 Received getVideoEntity request:",
      message.payload,
    );

    const { videoId } = (message.payload as { videoId?: string }) || {};

    if (!videoId) {
      console.error("[Background] ❌ Video ID is missing in request");
      return Promise.reject(new Error("Video ID is required"));
    }

    try {
      // Don't call video-entity API if we already have this videoId with state REJECTED in storage
      if (await isVideoEntityRejected(videoId)) {
        const stored = await chrome.storage.local.get(CURRENT_VIDEO_ENTITY_KEY);
        const videoEntity = stored?.CURRENT_VIDEO_ENTITY?.videoEntity ?? null;
        console.log(
          "[Background] ⏭️ Returning stored video entity (REJECTED) without API call",
          { videoId },
        );
        return videoEntity;
      }
      const videoEntity = await getVideoEntity(videoId);
      console.log("[Background] ✅ Video entity fetched:", videoEntity);
      return videoEntity;
    } catch (error) {
      console.error("[Background] ❌ Error fetching video entity:", error);
      throw error;
    }
  });

  messaging.on(MessageAction.REQUEST_MIC_PERMISSION, async () => {
    try {
      const sidepanelState = await getSidepanelState();
      const tabId = sidepanelState.tabId;

      if (!sidepanelState.isOpen || tabId === null) {
        console.log(
          "[Background] ⚠️ Cannot request mic permission - no active sidepanel tab",
          {
            sidepanelState,
          },
        );
        return {
          granted: false,
          errorMessage:
            "Unable to access microphone. Please make sure a YouTube tab is active for Pi Lens and try again.",
        };
      }

      try {
        const result = await messaging.sendToTab<
          unknown,
          { granted: boolean; errorMessage?: string }
        >(tabId, MessageAction.REQUEST_MIC_PERMISSION, {});

        return result;
      } catch (error) {
        console.log(
          "[Background] ❌ Error forwarding mic permission request to content script:",
          error,
        );
        return {
          granted: false,
          errorMessage:
            "Unable to access microphone on the current YouTube tab. Please reload the page and try again.",
        };
      }
    } catch (error) {
      console.log(
        "[Background] ❌ Unexpected error handling mic permission request:",
        error,
      );
      return {
        granted: false,
        errorMessage:
          "Something went wrong while requesting microphone access. Please try again.",
      };
    }
  });

  // AskAi voice start/stop – forward from sidepanel to active YouTube tab (content script)

  messaging.on(MessageAction.ASKAI_VOICE_START, async () => {
    const sidepanelState = await getSidepanelState();
    const tabId = sidepanelState.tabId;

    if (!sidepanelState.isOpen || tabId === null) {
      console.log(
        "[Background][AskAi STT] Cannot start voice input - no active sidepanel tab",
        {
          sidepanelState,
        },
      );
      throw new Error(
        "Unable to start voice input. Please make sure a YouTube tab is active for Pi Lens.",
      );
    }

    try {
      const result = await messaging.sendToTab<
        unknown,
        { started?: boolean; error?: string }
      >(tabId, MessageAction.ASKAI_VOICE_START, {});

      if (!result?.started) {
        throw new Error(
          result?.error ||
            "Unable to start voice input. Please check microphone permissions and try again.",
        );
      }

      return result;
    } catch (error) {
      console.error(
        "[Background][AskAi STT] Error starting voice input in content script",
        { error },
      );
      throw error instanceof Error ? error : new Error(String(error));
    }
  });

  messaging.on(MessageAction.ASKAI_VOICE_STOP, async () => {
    const sidepanelState = await getSidepanelState();
    const tabId = sidepanelState.tabId;

    if (tabId === null) {
      console.log(
        "[Background][AskAi STT] Cannot stop voice input - no active sidepanel tab",
        {
          sidepanelState,
        },
      );
      return { transcript: "" };
    }

    const result = await stopAskAiVoiceInTab(tabId);
    return result ?? { transcript: "" };
  });

  messaging.on(MessageAction.ASKAI_CAPTURE_SCREENSHOT, async () => {
    const sidepanelState = await getSidepanelState();
    const tabId = sidepanelState.tabId;

    if (!sidepanelState.isOpen || tabId === null) {
      console.log(
        "[Background][AskAi Screenshot] Cannot capture screenshot - no active sidepanel tab",
        {
          sidepanelState,
        },
      );
      return { captured: false };
    }

    try {
      const result = await messaging.sendToTab<
        unknown,
        { captured?: boolean; time?: number | null }
      >(tabId, MessageAction.ASKAI_CAPTURE_SCREENSHOT, {});

      return {
        captured: Boolean(result?.captured),
        time: result?.time ?? null,
      };
    } catch (error) {
      console.error(
        "[Background][AskAi Screenshot] Error capturing screenshot in content script",
        { error },
      );
      return { captured: false, time: null };
    }
  });

  messaging.on(MessageAction.PAUSE_VIDEO_FOR_ASK_AI, async () => {
    const sidepanelState = await getSidepanelState();
    const tabId = sidepanelState.tabId;

    if (!sidepanelState.isOpen || tabId === null) {
      console.log(
        "[Background][AskAi] Cannot pause video for Ask AI — no active sidepanel tab",
        { sidepanelState },
      );
      return { ok: false as const };
    }

    try {
      await messaging.sendToTab(
        tabId,
        MessageAction.PAUSE_VIDEO_FOR_ASK_AI,
        {},
      );
      return { ok: true as const };
    } catch (error) {
      console.log(
        "[Background][AskAi] Error forwarding pause-for-Ask-AI to content script",
        { error },
      );
      return { ok: false as const };
    }
  });

  // Forward AskAi voice transcript updates and errors from content script to sidepanel

  messaging.on(MessageAction.ASKAI_VOICE_TRANSCRIPT_UPDATE, async (message) => {
    const { transcript, isFinal } = (message.payload || {}) as {
      transcript?: string;
      isFinal?: boolean;
    };

    console.log(
      "[Background][AskAi STT] 📝 Forwarding transcript update to sidepanel",
      {
        transcript: transcript?.slice(0, 80),
        isFinal,
      },
    );

    try {
      await chrome.runtime.sendMessage({
        action: MessageAction.ASKAI_VOICE_TRANSCRIPT_UPDATE,
        payload: {
          transcript: transcript ?? "",
          isFinal: Boolean(isFinal),
        },
      });
    } catch (error) {
      console.error(
        "[Background][AskAi STT] Error forwarding transcript update to sidepanel",
        { error },
      );
    }

    return { success: true };
  });

  messaging.on(MessageAction.ASKAI_VOICE_ERROR, async (message) => {
    const { error: errorMessage } = (message.payload || {}) as {
      error?: string;
    };

    console.log(
      "[Background][AskAi STT] ❌ Forwarding voice error to sidepanel",
      {
        error: errorMessage,
      },
    );

    try {
      await chrome.runtime.sendMessage({
        action: MessageAction.ASKAI_VOICE_ERROR,
        payload: {
          error: errorMessage ?? "Unknown speech recognition error",
        },
      });
    } catch (error) {
      console.error(
        "[Background][AskAi STT] Error forwarding STT error to sidepanel",
        {
          error,
        },
      );
    }

    return { success: true };
  });

  // Handle request to fetch and store video entity (from floating icon when videoId mismatch detected)
  messaging.on(MessageAction.REQUEST_VIDEO_ENTITY, async (message) => {
    console.log(
      "[Background] 📨 Received requestVideoEntity request:",
      message.payload,
    );

    const {
      videoId,
      url,
      process: processFlag,
    } = (message.payload as {
      videoId?: string;
      url?: string;
      process?: boolean;
    }) || {};

    if (!videoId && !url) {
      console.error("[Background] ❌ Video ID or URL is missing in request");
      return Promise.reject(new Error("Video ID or URL is required"));
    }

    try {
      // Construct URL if only videoId provided
      const targetUrl = url || `https://www.youtube.com/watch?v=${videoId}`;

      console.log("[Background] 🔄 Triggering fetchAndStoreVideoEntity", {
        videoId,
        url: targetUrl,
        process: processFlag,
      });

      // This will fetch video entity and update CURRENT_VIDEO_ENTITY storage
      // When process=true (e.g. floating icon click for academic=false), use ?process=true and poll
      await fetchAndStoreVideoEntity(targetUrl, {
        process: processFlag === true,
      });

      console.log("[Background] ✅ Video entity fetch triggered successfully");
      return { success: true, videoId };
    } catch (error) {
      console.error(
        "[Background] ❌ Error triggering video entity fetch:",
        error,
      );
      throw error;
    }
  });

  // Handle store pending activityId from watch history (when opening YouTube from watch history)
  messaging.on(MessageAction.STORE_PENDING_ACTIVITY_ID, async (message) => {
    const { videoId, activityId } =
      (message.payload as {
        videoId?: string;
        activityId?: string;
      }) || {};

    if (!videoId || !activityId) {
      console.error(
        "[Background] ❌ Video ID or Activity ID is missing in store pending activity request",
      );
      return Promise.reject(new Error("Video ID and Activity ID are required"));
    }

    try {
      console.log(
        "[Background] 📦 Storing pending activityId from watch history",
        {
          videoId,
          activityId,
        },
      );

      // Store in Map keyed by videoId
      pendingActivityIds.set(videoId, activityId);

      console.log("[Background] ✅ Pending activityId stored", {
        videoId,
        activityId,
      });

      return { success: true, videoId, activityId };
    } catch (error) {
      console.error("[Background] ❌ Error storing pending activityId:", error);
      throw error;
    }
  });

  // Handle sync video activity from URL (when opening from watch history)
  messaging.on(
    MessageAction.SYNC_VIDEO_ACTIVITY_FROM_URL,
    async (message, sender) => {
      const tabId = sender.tab?.id;
      const { activityId, videoId } =
        (message.payload as {
          activityId?: string;
          videoId?: string;
        }) || {};

      if (!tabId) {
        console.error(
          "[Background] ❌ Tab ID is missing in sync video activity request",
        );
        return Promise.reject(new Error("Tab ID is required"));
      }

      if (!activityId || !videoId) {
        console.error(
          "[Background] ❌ Activity ID or Video ID is missing in sync request",
        );
        return Promise.reject(
          new Error("Activity ID and Video ID are required"),
        );
      }

      try {
        console.log("[Background] 🔄 Syncing video activity from URL", {
          tabId,
          activityId,
          videoId,
        });

        const currentTime = await getVideoCurrentTimeFromContentScript(tabId);

        tabVideoInfo.set(tabId, {
          videoId,
          lastVisitedAtSecond: currentTime,
          activityId,
        });

        console.log("[Background] ✅ Video activity synced from URL", {
          tabId,
          activityId,
          videoId,
          currentTime,
        });

        disableCreateForTab.add(tabId);
        startVideoTimeUpdate(tabId, videoId);
        await startVideoEntityPolling(videoId);

        return { success: true, activityId, videoId };
      } catch (error) {
        console.error(
          "[Background] ❌ Error syncing video activity from URL:",
          error,
        );
        throw error;
      }
    },
  );

  // POST video activity on first play (from content script)
  messaging.on(MessageAction.VIDEO_PLAYED, async (message, sender) => {
    const tabId = sender.tab?.id;
    const payload = message.payload as {
      videoId?: string;
      currentTime?: number;
    };
    const { videoId, currentTime = 0 } = payload || {};
    if (!tabId || !videoId) return;

    const lastVisitedAtSecond = Math.floor(Number(currentTime)) || 0;
    tabVideoInfo.set(tabId, {
      videoId,
      lastVisitedAtSecond,
      activityId: undefined,
    });

    const token = await getTokenFromStorage();
    if (!token) return;
    if (!(await isVideoActivityAllowed(videoId))) {
      console.log(
        "[Background] ⏳ Deferring video-activity on play - CURRENT_VIDEO_ENTITY state is not IN_PROCESS/COMPLETED",
        { videoId, tabId },
      );
      deferredActivityTabs.add(tabId);
      return;
    }
    // In-flight guard: skip if a video-activity call is already running for this tab
    if (activityCallInFlight.has(tabId)) {
      console.log(
        "[Background] ⏭️ Skipping video-activity on play - call already in flight",
        { videoId, tabId },
      );
      return;
    }
    activityCallInFlight.add(tabId);
    try {
      const response = await createVideoActivity({
        videoId,
        lastVisitedAtSecond,
      });
      const activityId = response?.data?._id;
      tabVideoInfo.set(tabId, {
        videoId,
        lastVisitedAtSecond,
        activityId,
      });
      await messaging.sendToTab(tabId, MessageAction.VIDEO_ACTIVITY_CREATED, {
        success: true,
        data: response,
        videoId,
      });
    } catch (error) {
      console.error(
        "[Background] ❌ Error POSTing video activity on play:",
        error,
      );
    } finally {
      activityCallInFlight.delete(tabId);
    }
  });

  // POST video activity on seek (from content script)
  messaging.on(MessageAction.VIDEO_SEEKED, async (message, sender) => {
    const tabId = sender.tab?.id;
    const payload = message.payload as {
      videoId?: string;
      currentTime?: number;
    };
    const { videoId, currentTime = 0 } = payload || {};
    if (!tabId || !videoId) return;

    const lastVisitedAtSecond = Math.floor(Number(currentTime)) || 0;
    const currentInfo = tabVideoInfo.get(tabId);
    tabVideoInfo.set(tabId, {
      videoId,
      lastVisitedAtSecond,
      activityId:
        currentInfo?.videoId === videoId ? currentInfo.activityId : undefined,
    });

    const token = await getTokenFromStorage();
    if (!token) return;
    if (!(await isVideoActivityAllowed(videoId))) {
      console.log(
        "[Background] ⏳ Deferring video-activity on seek - CURRENT_VIDEO_ENTITY state is not IN_PROCESS/COMPLETED",
        { videoId, tabId },
      );
      // Keep tab deferred; tabVideoInfo already has the latest seek time
      deferredActivityTabs.add(tabId);
      return;
    }
    // In-flight guard: skip if a video-activity call is already running for this tab
    if (activityCallInFlight.has(tabId)) {
      console.log(
        "[Background] ⏭️ Skipping video-activity on seek - call already in flight",
        { videoId, tabId },
      );
      return;
    }
    activityCallInFlight.add(tabId);
    try {
      const response = await createVideoActivity({
        videoId,
        lastVisitedAtSecond,
      });
      const activityId = response?.data?._id;
      tabVideoInfo.set(tabId, {
        videoId,
        lastVisitedAtSecond,
        activityId,
      });
      await messaging.sendToTab(tabId, MessageAction.VIDEO_ACTIVITY_CREATED, {
        success: true,
        data: response,
        videoId,
      });
    } catch (error) {
      console.error(
        "[Background] ❌ Error POSTing video activity on seek:",
        error,
      );
    } finally {
      activityCallInFlight.delete(tabId);
    }
  });

  // POST video activity on video navigate/destroy (from content script)
  messaging.on(MessageAction.VIDEO_ACTIVITY_LEAVE, async (message, sender) => {
    const tabId = sender.tab?.id;
    const payload = message.payload as {
      videoId?: string;
      currentTime?: number;
    };
    const { videoId, currentTime = 0 } = payload || {};
    if (!tabId || !videoId) return;

    const lastVisitedAtSecond = Math.floor(Number(currentTime)) || 0;
    tabVideoInfo.set(tabId, {
      videoId,
      lastVisitedAtSecond,
      activityId: tabVideoInfo.get(tabId)?.activityId,
    });

    // User is leaving — no point keeping a deferred activity for this tab
    deferredActivityTabs.delete(tabId);

    const token = await getTokenFromStorage();
    if (!token) return;
    if (!(await isVideoActivityAllowed(videoId))) {
      console.log(
        "[Background] ⏭️ Skipping video-activity on leave - CURRENT_VIDEO_ENTITY state is not IN_PROCESS/COMPLETED",
        { videoId },
      );
      return;
    }
    // In-flight guard: skip if a video-activity call is already running for this tab
    if (activityCallInFlight.has(tabId)) {
      console.log(
        "[Background] ⏭️ Skipping video-activity on leave - call already in flight",
        { videoId, tabId },
      );
      return;
    }
    activityCallInFlight.add(tabId);
    try {
      await createVideoActivity({
        videoId,
        lastVisitedAtSecond,
      });
      console.log("[Background] ✅ Video activity POST on leave", { videoId });
    } catch (error) {
      console.error(
        "[Background] ❌ Error POSTing video activity on leave:",
        error,
      );
    } finally {
      activityCallInFlight.delete(tabId);
    }
  });

  // Handle openSidePanel request
  messaging.on(MessageAction.OPEN_SIDE_PANEL, async (_message, sender) => {
    const tabId = sender.tab?.id;
    const payload = _message.payload as {
      optionId?: string;
      videoId?: string;
      toggle?: boolean;
    };
    const optionId = payload?.optionId;
    const videoId = payload?.videoId;
    const toggle = payload?.toggle === true;

    console.log("openSidePanel request received", {
      tabId,
      sender,
      optionId,
      videoId,
      toggle,
    });

    if (tabId === undefined) {
      console.log("Missing tabId");
      return Promise.reject(new Error("Missing tabId"));
    }

    if (toggle) {
      // Use peek only — never await storage before open(). A single await breaks the
      // user-gesture chain from the content-script click, and chrome.sidePanel.open()
      // then fails when the panel was closed (floating icon "open" path).
      const snap = peekSidepanelState();
      if (snap.isOpen && snap.tabId === tabId) {
        console.log(
          "[Background] Toggle: sidepanel already open for this tab, closing",
          { tabId },
        );
        await closeSidePanelForTab(tabId);
        return { closed: true };
      }
    }

    // Enable sidepanel in parallel (don't await - this preserves user gesture context)
    // The sidepanel should already be pre-enabled for YouTube tabs, but ensure it's enabled
    chrome.sidePanel
      .setOptions({
        tabId: tabId,
        path: "sidepanel/index.html",
        enabled: true,
      })
      .then(() => {
        console.log("[Background] ✅ Sidepanel enabled for tab:", tabId);
      })
      .catch((error) => {
        console.log("[Background] ⚠️ Error enabling sidepanel:", error);
      });

    // Mark open optimistically so a second click can toggle before open() resolves.
    void setSidepanelState(tabId, true);

    // Resolve the module to restore BEFORE opening, so SIDEPANEL_OPTION is
    // already in storage when the sidepanel page mounts. This avoids the race
    // where readOption() in the sidepanel runs before the background's async
    // .then() writes the value.
    // We use fire-and-forget (no await) to preserve the user-gesture chain
    // required by sidePanel.open().
    if (optionId) {
      chrome.storage.local
        .set({ [StorageKey.SIDEPANEL_OPTION]: optionId })
        .then(() =>
          chrome.storage.local.remove([
            StorageKey.SIDEPANEL_ACTIVE_HASH_PATH,
            StorageKey.SIDEPANEL_VIDEO_ID,
            StorageKey.RESOURCES_SUB_VIEW_STATE,
          ]),
        )
        .catch((error) => {
          console.log("Error storing sidepanel data:", error);
        });
    } else {
      // Generic toggle (floating icon click) → restore last active module.
      // Read storage synchronously (non-awaited) so the result is likely
      // available before the sidepanel's readOption runs.
      const tabVideoId = getVideoIdFromUrl(sender.tab?.url || "");
      chrome.storage.local
        .get([
          StorageKey.SIDEPANEL_ACTIVE_OPTION,
          StorageKey.SIDEPANEL_VIDEO_ID,
        ])
        .then((result) => {
          const lastActive = result[StorageKey.SIDEPANEL_ACTIVE_OPTION];
          if (!lastActive) {
            return chrome.storage.local.remove(StorageKey.SIDEPANEL_OPTION);
          }

          // All modules are video-specific. If the video changed since the
          // module was last active, don't restore — open at home hub instead.
          // When savedVideoId is missing (never persisted) we still restore,
          // because the video-change handler already clears ACTIVE_OPTION when
          // a real video switch happens.
          const savedVideoId = result[StorageKey.SIDEPANEL_VIDEO_ID] as
            | string
            | undefined;
          if (tabVideoId && savedVideoId && savedVideoId !== tabVideoId) {
            return chrome.storage.local.remove([
              StorageKey.SIDEPANEL_OPTION,
              StorageKey.SIDEPANEL_ACTIVE_OPTION,
              StorageKey.SIDEPANEL_ACTIVE_HASH_PATH,
              StorageKey.SIDEPANEL_VIDEO_ID,
              StorageKey.RESOURCES_SUB_VIEW_STATE,
            ]);
          }

          return chrome.storage.local.set({
            [StorageKey.SIDEPANEL_OPTION]: lastActive,
          });
        })
        .catch((error) => {
          console.log("[Background] Error restoring sidepanel option:", error);
        });
    }

    // Open ASAP — do not await storage before this; that breaks the user-gesture chain.
    const openPromise = chrome.sidePanel.open({ tabId: tabId });

    return openPromise
      .then(async () => {
        console.log("[Background] ✅ Sidepanel opened for tab:", tabId);

        // Fetch and send video resources for both polls and resources options
        if (
          (optionId === SidepanelOptionId.POLLS ||
            optionId === SidepanelOptionId.RESOURCES) &&
          videoId
        ) {
          // Check if token is available before making API call
          const token = await getTokenFromStorage();
          if (!token) {
            console.log(
              "[Background] ⏭️ Skipping video resources fetch - no token available",
              {
                tabId,
                videoId,
                optionId,
              },
            );
          }

          if (token) {
            try {
              const resourcesResponse = await getVideoResources(videoId);
              chrome.runtime
                .sendMessage({
                  action: MessageAction.VIDEO_RESOURCES,
                  payload: {
                    videoId,
                    resources: resourcesResponse,
                  },
                })
                .catch((error) => {
                  console.warn(
                    "[Background] Failed to send video resources to sidepanel:",
                    error,
                  );
                });
            } catch (error) {
              console.error(
                "[Background] Failed to fetch video resources:",
                error,
              );
            }
          }
        }

        // State was set optimistically before open(); refresh after success.
        return setSidepanelState(tabId, true).then(() => {
          console.log("[Background] ✅ Sidepanel state saved for tab:", tabId);
          return { opened: true };
        });
      })
      .catch((error) => {
        void setSidepanelState(null, false);
        console.log("[Background] ⚠️ Error opening side panel:", error);
        // If opening fails because sidepanel isn't enabled, enable it for next time
        if (error.message?.includes("No active side panel")) {
          chrome.sidePanel
            .setOptions({
              tabId: tabId,
              path: "sidepanel/index.html",
              enabled: true,
            })
            .then(() => {
              console.log(
                "[Background] ✅ Sidepanel enabled for future use, user may need to click again",
              );
            })
            .catch((enableError) => {
              console.log(
                "[Background] ⚠️ Error enabling sidepanel after open failure:",
                enableError,
              );
            });
        }
        throw error;
      });
  });

  // Handle closeSidePanel request
  messaging.on(MessageAction.CLOSE_SIDE_PANEL, async (_message, sender) => {
    const fromTabId = sender.tab?.id;
    if (fromTabId !== undefined) {
      await closeSidePanelForTab(fromTabId);
      return { closed: true };
    }
    const state = await getSidepanelState();
    if (state.tabId !== null) {
      await stopAskAiVoiceInTab(state.tabId);
    }
    if (state.isOpen && state.tabId !== null) {
      await closeSidePanelForTab(state.tabId);
      return { closed: true };
    }
    await setSidepanelState(null, false);
    console.log("Sidepanel state cleared (no tab to close)");
    return { closed: true };
  });

  // Handle connectSocket request
  messaging.on(MessageAction.CONNECT_SOCKET, async (message) => {
    const payload = message.payload as any;

    console.log("[Background] 📨 Received connectSocket request:", payload);

    // Check if socket is already connected
    // IMPORTANT: We verify actual connection state, not just flags
    const alreadyConnected = isSocketConnected();

    if (alreadyConnected) {
      console.log(
        "[Background] 🔌 Socket appears connected, verifying connection...",
      );

      // Even if socket appears connected, we should still reconnect on page reload
      // to ensure the connection is fresh and working properly
      // The socket library's connect() method will handle disconnecting existing socket
      const shouldForceReconnect = payload?.forceReconnect === true;

      if (shouldForceReconnect) {
        console.log(
          "[Background] 🔄 Force reconnect requested, will reconnect even if socket appears connected",
        );
      } else {
        console.log(
          "[Background] ✅ Socket connection verified, will reuse connection but still run active-poll detection",
        );
      }
    } else {
      console.log(
        "[Background] 🔌 Socket not connected or connection state uncertain, will connect",
      );
    }

    // Build full params by calling video-entity API (when userId not provided)
    // scheduleId and batchId will come from video-entity API response
    if (!payload?.userId) {
      // Check if token is available before making API call
      const token = await getTokenFromStorage();
      if (!token) {
        console.log(
          "[Background] ⏭️ Skipping socket connection - no token available",
        );
        return {
          connected: false,
          error: "Token not available. Please login to connect socket.",
        };
      }

      try {
        console.log(
          "[Background] 🔧 Building params from scheduleId, fetching video-entity...",
        );

        // Get user details from storage
        const userId = await getUserIdFromStorage();
        if (!userId) {
          return {
            connected: false,
            error: "User ID not found in user details",
          };
        }

        // Get videoId from active YouTube tab or from stored SIDEPANEL_VIDEO_ID
        let videoId: string | null = null;
        try {
          const tabs = await chrome.tabs.query({
            active: true,
            currentWindow: true,
          });
          console.log("[Background] 🔍 Found tabs:", tabs.length, {
            tabUrls: tabs.map((t) => t.url),
          });

          if (tabs.length > 0 && tabs[0].url) {
            videoId = getVideoIdFromUrl(tabs?.[0]?.url);
          } else {
            console.warn("[Background] ⚠️ No active tab or tab URL found");
          }
        } catch (tabsError) {
          console.error(
            "[Background] ❌ Error getting videoId from tabs:",
            tabsError,
          );
        }

        // Fallback: use SIDEPANEL_VIDEO_ID stored when sidepanel was opened

        let scheduleId: string | undefined;
        let batchId: string | undefined;

        // Call video-entity API (or use cached) to get scheduleId and batchId
        if (!videoId) {
          console.error(
            "[Background] ❌ VideoId not found, cannot call video-entity API",
          );
          return {
            connected: false,
            error: "VideoId not found",
          };
        }

        try {
          let videoEntityResponse;

          // First, try to reuse CURRENT_VIDEO_ENTITY from chrome.storage.local
          try {
            const stored = await chrome.storage.local.get(
              "CURRENT_VIDEO_ENTITY",
            );
            const storedEntity = stored?.CURRENT_VIDEO_ENTITY;
            // Use cached entity if videoId matches
            if (
              storedEntity?.videoId === videoId &&
              storedEntity?.videoEntity
            ) {
              videoEntityResponse = storedEntity.videoEntity;
            }
          } catch (storageError) {
            console.warn(
              "[Background] ⚠️ Failed to read CURRENT_VIDEO_ENTITY from storage, will call API",
              storageError,
            );
          }

          // If not in cache or videoId mismatch, call API
          if (!videoEntityResponse) {
            try {
              videoEntityResponse = await getVideoEntity(videoId);
              // Note: CURRENT_VIDEO_ENTITY is updated by updateCurrentVideoEntity, no need to cache here
            } catch (error: any) {
              console.error(
                "[Background] ❌ Error fetching video entity for scheduleId:",
                error,
              );
              // If token not available, skip this API call
              if (error?.message?.includes("Token not available")) {
                console.log(
                  "[Background] ⏭️ Skipping video-entity API call - token not available",
                );
                return { connected: false, error };
              }
              throw error;
            }
          }

          if (
            videoEntityResponse?.success &&
            videoEntityResponse?.data?.entities
          ) {
            // Find SCHEDULE entity
            const scheduleEntity = videoEntityResponse.data.entities.find(
              (entity: any) => entity.type === "SCHEDULE",
            );

            console.log("[Background] 🧩 Video-entity SCHEDULE lookup:", {
              hasEntities: !!videoEntityResponse.data.entities?.length,
              entitiesCount: videoEntityResponse.data.entities?.length || 0,
              rawScheduleEntity: scheduleEntity,
            });

            if (scheduleEntity && scheduleEntity.type_id) {
              scheduleId = scheduleEntity.type_id;
              batchId = scheduleEntity.meta?.batchId;

              console.log("[Background] 🧩 Extracted scheduleId & batchId:", {
                scheduleId,
                batchId,
              });

              // Immediately call getActivePoll API after getting scheduleId
              if (scheduleId) {
                try {
                  console.log(
                    "[Background] 📊 About to call getActivePoll from CONNECT_SOCKET handler",
                    {
                      scheduleId,
                    },
                  );

                  const activePoll = await getActivePoll(scheduleId);

                  if (activePoll && (activePoll.pollId || activePoll._id)) {
                    console.log(
                      "[Background] ✅ Active poll found (not expired), sending to sidepanel:",
                      {
                        pollId: activePoll.pollId || activePoll._id,
                        pollStartTime: activePoll.pollStartTime,
                        expiryDuration: activePoll.expiryDuration,
                        serverTime: activePoll.serverTime,
                        hasPollOptions: !!activePoll.pollOptions,
                      },
                    );

                    // Format as poll start event and send to sidepanel + content scripts
                    const pollEventData = {
                      operation: "start",
                      pollId: activePoll.pollId || activePoll._id,
                      data: activePoll,
                      room: `poll_${scheduleId}_room`,
                    };

                    // Broadcast to sidepanel + content scripts (floating icon overlay)
                    sendToSidepanelAndContent(EmitContext.POLL, pollEventData);
                    console.log(
                      "[Background] ✅ Active poll event sent to sidepanel & content scripts",
                      {
                        pollId: pollEventData.pollId,
                        room: pollEventData.room,
                      },
                    );
                  } else {
                    console.log(
                      "[Background] ℹ️ No active poll found (or expired) for scheduleId:",
                      scheduleId,
                    );
                  }
                } catch (activePollError) {
                  console.error(
                    "[Background] ❌ Error calling getActivePoll API:",
                    activePollError,
                  );
                  // Don't fail socket connection if getActivePoll fails
                }
              }
            } else {
              console.warn(
                "[Background] ⚠️ No SCHEDULE entity found in video-entity response",
                {
                  entities: videoEntityResponse.data.entities,
                },
              );
              return {
                connected: false,
                error: "No SCHEDULE entity found in video-entity response",
              };
            }
          } else {
            console.error(
              "[Background] ❌ Invalid video-entity response when trying to derive scheduleId",
              {
                videoEntityResponse,
              },
            );
            return {
              connected: false,
              error: "Invalid video-entity response",
            };
          }
        } catch (apiError) {
          return {
            connected: false,
            error:
              apiError instanceof Error
                ? apiError.message
                : "Failed to fetch video-entity",
          };
        }

        if (!scheduleId) {
          return {
            connected: false,
            error: "ScheduleId not found",
          };
        }

        if (!batchId) {
          return {
            connected: false,
            error: "BatchId not found",
          };
        }

        // TypeScript type narrowing - both are guaranteed to be strings here
        const params: SocketConnectParams = {
          scheduleId: scheduleId,
          userId: userId,
          batchId: batchId,
        };

        // Call connectSocket if not already connected OR if force reconnect is requested
        // The connect() method will handle disconnecting existing socket if needed
        const shouldConnect =
          !alreadyConnected || payload?.forceReconnect === true;

        if (shouldConnect) {
          await connectSocket(params);
          return { connected: true };
        }

        // Socket was already connected and verified; we only needed active‑poll detection.
        return { connected: true, alreadyConnected: true };
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        return {
          connected: false,
          error: errorMessage,
        };
      }
    } else if (payload && payload.scheduleId && payload.userId) {
      // Full params provided, use as is
      try {
        // Call connectSocket if not already connected OR if force reconnect is requested
        const shouldConnect =
          !alreadyConnected || payload?.forceReconnect === true;

        if (shouldConnect) {
          await connectSocket(payload);
          return { connected: true };
        }

        // If already connected and verified, don't reconnect; just report status.
        return { connected: true, alreadyConnected: true };
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        return {
          connected: false,
          error: errorMessage,
        };
      }
    } else {
      // No scheduleId provided
      return {
        connected: false,
        error: "No scheduleId provided",
      };
    }
  });

  // Handle disconnectSocket request
  messaging.on(MessageAction.DISCONNECT_SOCKET, () => {
    disconnectSocket();
    return { disconnected: true };
  });

  // Handle checkSocketStatus request - check if socket is already connected
  messaging.on(MessageAction.CHECK_SOCKET_STATUS, async () => {
    const connected = isSocketConnected();
    return { isConnected: connected };
  });

  // Handle toggleExtension request (for content scripts)
  messaging.on(MessageAction.TOGGLE_EXTENSION, async (message) => {
    const { enabled } = message.payload as { enabled: boolean };
    await chrome.storage.local.set({ [StorageKey.EXTENSION_ENABLED]: enabled });

    // Update action badge (disabled for now)
    if (enabled) {
      // chrome.action.setBadgeText({ text: "ON" });
      // chrome.action.setBadgeBackgroundColor({ color: "#4CAF50" });
    } else {
      // chrome.action.setBadgeText({ text: "OFF" });
      // chrome.action.setBadgeBackgroundColor({ color: "#F44336" });
    }

    // Stop polling, disconnect socket, and stop all video time updates when disabling
    if (!enabled) {
      console.log(
        "[Background] ⏸️ Extension disabled, stopping polling, disconnecting socket, and stopping video time updates",
      );
      stopVideoEntityPolling();
      disconnectSocket();

      // Stop all video time update intervals
      for (const [tabId] of videoTimeUpdateIntervals) {
        stopVideoTimeUpdate(tabId);
      }
    }

    // Send message to all YouTube tabs
    await messaging.sendToAllTabs(
      "*://*.youtube.com/*",
      MessageAction.TOGGLE_EXTENSION,
      {
        enabled,
      },
    );

    return { toggled: true };
  });

  // Handle socketEvent request from content scripts (e.g., when notification is clicked)
  messaging.on(MessageAction.SOCKET_EVENT, async (message) => {
    const { eventType, data } = (message.payload as {
      eventType?: string;
      data?: any;
    }) || { eventType: undefined, data: undefined };

    if (eventType && data) {
      // Forward to sidepanel
      sendToSidepanel(eventType, data);
      return { forwarded: true };
    } else {
      return { forwarded: false, error: "Invalid payload" };
    }
  });

  // Handle deep link pending request from auth-sync content script
  messaging.on("deepLinkPending", async (message) => {
    const { videoId, redirectionType } =
      (message.payload as {
        videoId?: string;
        redirectionType?: string;
      }) || {};

    if (!videoId) {
      console.log("[Background] ⚠️ Deep link missing videoId, ignoring");
      return { success: false, error: "Missing videoId" };
    }

    console.log("[Background] 🔗 Storing pending deep link", {
      videoId,
      redirectionType,
    });

    await chrome.storage.local.set({
      PENDING_DEEP_LINK: {
        videoId,
        redirectionType: redirectionType || undefined,
        timestamp: Date.now(),
      },
    });

    return { success: true };
  });

  // Handle logout request - clear all auth data from extension storage
  messaging.on("logout", async () => {
    try {
      // Set a flag to prevent findTabAndStoreToken from running immediately after logout
      await chrome.storage.local.set({ IS_LOGGING_OUT: true });

      // Preserve only non-auth preference keys (plus IS_LOGGING_OUT temporarily)
      const KEYS_TO_PRESERVE = [
        "floatingIconPosition",
        "EXTENSION_ENABLED",
        "IS_LOGGING_OUT",
      ];

      // Get all keys and remove everything except preserved ones
      const allItems = await chrome.storage.local.get(null);
      const allKeys = Object.keys(allItems);
      const keysToRemove = allKeys.filter(
        (key) => !KEYS_TO_PRESERVE.includes(key),
      );

      if (keysToRemove.length > 0) {
        await chrome.storage.local.remove(keysToRemove);
      }

      // Disconnect socket if connected
      try {
        disconnectSocket();
      } catch (error) {
        console.log("[Background] Error disconnecting socket:", error);
      }

      // Notify all content scripts about logout
      await messaging.sendToAllTabs("*://*/*", "logout", {
        cleared: true,
      });

      // Clear the logout flag after a delay to allow page reload
      setTimeout(async () => {
        await chrome.storage.local.remove("IS_LOGGING_OUT");
      }, 5000);

      return { success: true, cleared: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  });
};

/**
 * Setup message listener
 */
export const setupMessageListener = () => {
  setupMessageHandlers();
  messaging.setupListener();
};

/**
 * Setup tab update listener
 */
export const setupTabUpdateListener = () => {
  chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo, tab) => {
    // Handle URL change to close sidepanel (excluding internal hash changes)
    if (changeInfo.url) {
      const prevUrl = tabUrlTracker.get(_tabId);
      const newUrl = changeInfo.url;

      if (prevUrl) {
        const prevBase = prevUrl.split("#")[0];
        const newBase = newUrl.split("#")[0];

        if (prevBase !== newBase) {
          console.log(
            "[Background] 🔗 URL change detected, closing sidepanel",
            {
              tabId: _tabId,
              prevUrl,
              newUrl,
            },
          );
          await closeSidePanelForTab(_tabId);
        }
      }
      tabUrlTracker.set(_tabId, newUrl);
    } else if (tab.url && !tabUrlTracker.has(_tabId)) {
      // Initialize tracker if not already present
      tabUrlTracker.set(_tabId, tab.url);
    }

    // Check for loading state first
    if (changeInfo.status === "loading" && tab.url?.includes(DOMAIN)) {
      console.log("Tab loading staging.physicswallah.live...");
    }

    // Check for complete state (page fully loaded)
    if (changeInfo.status === "complete" && tab.url?.includes(DOMAIN)) {
      console.log(
        "Tab updated to staging.physicswallah.live, sending user details...",
      );
      // Send user details to content scripts
      // Auth sync is handled by content/auth-sync.ts via localStorage
      sendUserDetailsToContentScripts();
    }

    // When a tracked YouTube video tab navigates away from a video (to non-YouTube or shorts),
    // send a final PUT update for the last video activity.
    // Try to get the latest time when status is "loading" (before the old page unloads)
    if (changeInfo.status === "loading" && changeInfo.url) {
      const hasTrackedVideo = tabVideoInfo.has(_tabId);
      const prevUrl = tabUrlTracker.get(_tabId);
      const wasYouTubeVideo =
        prevUrl &&
        prevUrl.includes("youtube.com") &&
        !prevUrl.includes("/shorts/");
      const isNavigatingAway =
        !tab.url?.includes("youtube.com") || tab.url?.includes("/shorts/");

      if (hasTrackedVideo && wasYouTubeVideo && isNavigatingAway) {
        // Get latest time while the old YouTube page is still loading (before it unloads)
        const previousVideoInfo = tabVideoInfo.get(_tabId);
        if (previousVideoInfo) {
          try {
            const latestTime =
              await getVideoCurrentTimeFromContentScript(_tabId);
            if (latestTime > 0) {
              // Update with latest time before navigation completes
              tabVideoInfo.set(_tabId, {
                ...previousVideoInfo,
                lastVisitedAtSecond: latestTime,
              });
              console.log(
                "[Background] ⏱️ Updated time before navigation away",
                {
                  tabId: _tabId,
                  videoId: previousVideoInfo.videoId,
                  storedTime: previousVideoInfo.lastVisitedAtSecond,
                  latestTime,
                },
              );
            }
          } catch (error) {
            console.log(
              "[Background] ⚠️ Could not get latest time before navigation, will use stored time",
              {
                tabId: _tabId,
                error,
              },
            );
          }
        }
      }
    }

    if (changeInfo.status === "complete") {
      const hasTrackedVideo = tabVideoInfo.has(_tabId);
      const isYouTubeVideo =
        !!tab.url &&
        tab.url.includes("youtube.com") &&
        !tab.url.includes("/shorts/");

      if (hasTrackedVideo && !isYouTubeVideo) {
        const previousVideoInfo = tabVideoInfo.get(_tabId);

        if (previousVideoInfo) {
          console.log(
            "[Background] 🚪 Leaving YouTube video, sending final video activity update",
            {
              tabId: _tabId,
              videoId: previousVideoInfo.videoId,
              activityId: previousVideoInfo.activityId,
              lastVisitedAtSecond: previousVideoInfo.lastVisitedAtSecond,
              newUrl: tab.url,
            },
          );

          // POST for previous video on navigate away (no PUT); only when allowed by CURRENT_VIDEO_ENTITY
          const token = await getTokenFromStorage();
          if (
            token &&
            (await isVideoActivityAllowed(previousVideoInfo.videoId))
          ) {
            try {
              await createVideoActivity({
                videoId: previousVideoInfo.videoId,
                lastVisitedAtSecond: previousVideoInfo.lastVisitedAtSecond,
              });
              console.log(
                "[Background] ✅ Video activity POST on navigation away",
                { videoId: previousVideoInfo.videoId },
              );
            } catch (error) {
              console.error(
                "[Background] ❌ Error POSTing video activity on navigation:",
                error,
              );
            }
          }
        }

        stopVideoTimeUpdate(_tabId);
        tabVideoInfo.delete(_tabId);
      }
    }

    // Pre-enable sidepanel for YouTube tabs to allow programmatic opening
    if (
      changeInfo.status === "complete" &&
      tab.url?.includes("youtube.com") &&
      !tab.url?.includes("/shorts/")
    ) {
      chrome.sidePanel
        .setOptions({
          tabId: _tabId,
          path: "sidepanel/index.html",
          enabled: true,
        })
        .catch((error) => {
          console.log("Error pre-enabling sidepanel:", error);
        });

      // Send user details when YouTube tab is loaded
      sendUserDetailsToContentScripts();

      // Fetch video entity when YouTube tab is loaded (similar to user-config)
      if (tab.url) {
        fetchAndStoreVideoEntity(tab.url);

        // Detect video change and handle it
        const currentVideoId = getVideoIdFromUrl(tab.url);
        if (currentVideoId && _tabId) {
          handleVideoChange(_tabId, currentVideoId);
        }

        // NOTE: Deep link consumption is handled exclusively by the
        // content script (content/index.ts) to avoid a race condition
        // where the background clears PENDING_DEEP_LINK before the
        // content script can read it. The content script shows a
        // clickable notification that provides the user-gesture context
        // required by chrome.sidePanel.open() in MV3.
      }
    }
  });
};

/**
 * Setup tab activation listener
 */
export const setupTabActivationListener = () => {
  chrome.tabs.onActivated.addListener(async (activeInfo) => {
    try {
      const tab = await chrome.tabs.get(activeInfo.tabId);

      // Track videoId processed in this activation event to prevent duplicate API calls
      let processedVideoId: string | null = null;

      // Call video-entity API when active video tab is changed to update CURRENT_VIDEO_ENTITY
      if (
        tab.url?.includes("youtube.com") &&
        !tab.url?.includes("/shorts/") &&
        tab.url
      ) {
        // On tab switch to a YouTube watch tab, ask content script to hide any active notification
        try {
          await messaging.sendToTab(
            activeInfo.tabId,
            MessageAction.HIDE_NOTIFICATION,
            {},
          );
        } catch (error) {
          console.log(
            "[Background] ⚠️ Failed to send HIDE_NOTIFICATION on tab activation",
            {
              tabId: activeInfo.tabId,
              error,
            },
          );
        }

        const currentVideoId = getVideoIdFromUrl(tab.url);
        if (currentVideoId) {
          // If polling is ongoing for a different video, stop it to prevent overwriting CURRENT_VIDEO_ENTITY
          if (
            currentPollingVideoId &&
            currentPollingVideoId !== currentVideoId
          ) {
            console.log(
              "[Background] 🛑 Active tab video differs from polling video, stopping polling",
              {
                activeTabVideoId: currentVideoId,
                pollingVideoId: currentPollingVideoId,
              },
            );
            stopVideoEntityPolling();
          }

          console.log(
            "[Background] 🎬 Active video tab changed, updating video entity and starting polling if needed",
            {
              tabId: activeInfo.tabId,
              videoId: currentVideoId,
            },
          );
          // Call fetchAndStoreVideoEntity which will:
          // 1. Call updateCurrentVideoEntity to fetch and update CURRENT_VIDEO_ENTITY immediately
          // 2. Start polling if the state is not terminal (IN_PROCESS, PENDING, etc.)
          fetchAndStoreVideoEntity(tab.url).catch((error) => {
            console.log(
              "[Background] ⚠️ Failed to fetch and store video entity on tab activation",
              {
                videoId: currentVideoId,
                error,
              },
            );
          });
          // Mark this videoId as processed to prevent duplicate calls
          processedVideoId = currentVideoId;
        }
      }

      // Handle sidepanel state based on tab switch
      const sidepanelState = await getSidepanelState();

      if (sidepanelState.isOpen && sidepanelState.tabId !== null) {
        if (sidepanelState.tabId === activeInfo.tabId) {
          // Switching back to the tab where sidepanel was opened

          // Pre-enable sidepanel for this YouTube tab
          if (
            tab.url?.includes("youtube.com") &&
            !tab.url?.includes("/shorts/")
          ) {
            try {
              // Ensure sidepanel is enabled before trying to open it
              await chrome.sidePanel.setOptions({
                tabId: activeInfo.tabId,
                path: "sidepanel/index.html",
                enabled: true,
              });
              console.log(
                "[Background] ✅ Sidepanel enabled for tab:",
                activeInfo.tabId,
              );

              // Fetch video entity when switching to YouTube tab (only if not already processed)
              if (tab.url) {
                const currentVideoId = getVideoIdFromUrl(tab.url);
                // Only call if we haven't already processed this videoId in this activation event
                if (currentVideoId && currentVideoId !== processedVideoId) {
                  fetchAndStoreVideoEntity(tab.url);
                  processedVideoId = currentVideoId;
                } else if (currentVideoId === processedVideoId) {
                  console.log(
                    "[Background] ⏭️ Skipping duplicate video-entity call for same videoId in tab activation",
                    {
                      videoId: currentVideoId,
                    },
                  );
                }

                // Detect video change and handle it
                if (currentVideoId && activeInfo.tabId) {
                  handleVideoChange(activeInfo.tabId, currentVideoId);
                }
              }

              // Reopen the sidepanel after ensuring it's enabled
              await chrome.sidePanel.open({ tabId: activeInfo.tabId });
              console.log(
                "[Background] ✅ Sidepanel opened for tab:",
                activeInfo.tabId,
              );
            } catch (error) {
              console.log(
                "[Background] ⚠️ Error enabling/opening sidepanel:",
                error,
              );
            }
          }
        } else {
          // Switching to a different tab - disable sidepanel for this tab
          try {
            await chrome.sidePanel.setOptions({
              tabId: activeInfo.tabId,
              enabled: false,
            });
            console.log("Sidepanel disabled for tab:", activeInfo.tabId);
          } catch (error) {
            console.log("Error disabling sidepanel:", error);
          }
        }
      } else {
        // No sidepanel is supposed to be open
        if (
          tab.url?.includes("youtube.com") &&
          !tab.url?.includes("/shorts/")
        ) {
          // Pre-enable for potential future use, but don't open
          await chrome.sidePanel
            .setOptions({
              tabId: activeInfo.tabId,
              path: "sidepanel/index.html",
              enabled: true,
            })
            .catch((error) => {
              console.log("Error pre-enabling sidepanel:", error);
            });

          // Fetch video entity when activating YouTube tab (only if not already processed)
          if (tab.url) {
            const currentVideoId = getVideoIdFromUrl(tab.url);
            // Only call if we haven't already processed this videoId in this activation event
            if (currentVideoId && currentVideoId !== processedVideoId) {
              fetchAndStoreVideoEntity(tab.url);
              processedVideoId = currentVideoId;
            } else if (currentVideoId === processedVideoId) {
              console.log(
                "[Background] ⏭️ Skipping duplicate video-entity call for same videoId in tab activation",
                {
                  videoId: currentVideoId,
                },
              );
            }

            // Detect video change and handle it
            if (currentVideoId && activeInfo.tabId) {
              handleVideoChange(activeInfo.tabId, currentVideoId);
            }
          }
        } else {
          // Disable for non-YouTube tabs
          await chrome.sidePanel
            .setOptions({
              tabId: activeInfo.tabId,
              enabled: false,
            })
            .catch((error) => {
              console.log("Error disabling sidepanel:", error);
            });
        }
      }

      // Auth sync is handled by content/auth-sync.ts via localStorage
      // No need to check for cookies
    } catch (error) {
      // Tab might not be accessible (e.g., chrome:// pages)
      console.log("Could not access tab:", error);
    }
  });
};

/**
 * Setup tab replacement listener
 */
export const setupTabReplacementListener = () => {
  chrome.tabs.onReplaced.addListener(async (addedTabId, _removedTabId) => {
    try {
      const tab = await chrome.tabs.get(addedTabId);
      if (tab.url?.includes(DOMAIN)) {
        console.log("Tab replaced with staging.physicswallah.live");
        // Auth sync is handled by content/auth-sync.ts via localStorage
      }
    } catch (error) {
      console.log("Could not access replaced tab:", error);
    }
  });
};

/**
 * Re-inject content scripts into existing YouTube tabs after extension reload/update
 * This fixes the issue where content scripts become orphaned after extension reload
 */
// const reinjectContentScripts = async (): Promise<void> => {
//   try {
//     const tabs = await chrome.tabs.query({ url: "*://*.youtube.com/*" });
//     console.log(
//       "[Background] Re-injecting content scripts into",
//       tabs.length,
//       "YouTube tabs"
//     );

//     // Get extension enabled state once
//     const result = await chrome.storage.local.get(StorageKey.EXTENSION_ENABLED);
//     const isEnabled = result[StorageKey.EXTENSION_ENABLED] !== false;

//     for (const tab of tabs) {
//       if (!tab.id || !tab.url || tab.url.includes("/shorts/")) {
//         continue;
//       }

//       try {
//         // Re-inject content scripts in the correct order
//         // First inject lottie library, then the main content script
//         await chrome.scripting.executeScript({
//           target: { tabId: tab.id },
//           files: ["lottie_light.min.js", "content/index.js"],
//         });

//         console.log(
//           "[Background] ✅ Content scripts re-injected into tab:",
//           tab.id
//         );

//         // Wait a bit for content script to fully initialize before syncing state
//         await new Promise((resolve) => setTimeout(resolve, 300));

//         // Sync extension enabled state to the newly injected content script
//         try {
//           await messaging.sendToTab(tab.id, MessageAction.TOGGLE_EXTENSION, {
//             enabled: isEnabled,
//           });

//           console.log(
//             "[Background] ✅ Extension state synced to tab:",
//             tab.id,
//             "enabled:",
//             isEnabled
//           );
//         } catch (syncError) {
//           // Content script might not be ready yet, but that's okay
//           // It will read the state from storage when it initializes
//           console.log(
//             "[Background] ⚠️ Could not sync state to tab (will read from storage):",
//             tab.id,
//             syncError
//           );
//         }
//       } catch (error) {
//         console.log(
//           "[Background] ⚠️ Error re-injecting content scripts into tab:",
//           tab.id,
//           error
//         );
//       }
//     }
//   } catch (error) {
//     console.log(
//       "[Background] ❌ Error querying tabs for content script re-injection:",
//       error
//     );
//   }
// };

/**
 * Reload all tabs that match PUBLIC_HOST_URL (web app pages) so they can detect extension install/state
 */
const reloadPublicHostTabs = () => {
  const hostUrl = process.env.PUBLIC_HOST_URL;
  if (!hostUrl) return;
  const urlPattern = `${hostUrl}/*`;
  chrome.tabs.query({ url: urlPattern }, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.id) {
        chrome.tabs.reload(tab.id).catch(() => {});
      }
    });
  });
};

/**
 * Setup extension installation listener
 */
export const setupInstallationListener = () => {
  chrome.runtime.onInstalled.addListener(async (details) => {
    console.log("Extension installed/updated:", details.reason);

    // Auto-open the web app on first install so users know what to do next
    if (details.reason === "install") {
      const hostUrl = process.env.PUBLIC_HOST_URL;
      if (hostUrl) {
        chrome.tabs.create({ url: hostUrl }).catch((error) => {
          console.log("Error opening welcome page on install:", error);
        });
      }
    }

    // Reload web app pages (PUBLIC_HOST_URL) so they can detect extension install/update
    reloadPublicHostTabs();

    // Disable sidepanel globally by default (will be enabled per-tab for YouTube)
    try {
      await chrome.sidePanel.setOptions({
        enabled: false,
      });
      console.log("Sidepanel disabled globally by default");
    } catch (error) {
      console.log("Error disabling sidepanel globally:", error);
    }

    // Auth sync is handled by content/auth-sync.ts via localStorage
    // No need to check for cookies

    // Re-inject content scripts on update/reload to fix orphaned content scripts
    if (details.reason === "update") {
      console.log(
        "[Background] Extension updated/reloaded - re-injecting content scripts",
      );
      // await clearAuthData();
      // await reinjectContentScripts();
    }

    // Enable sidepanel for existing YouTube tabs
    try {
      const tabs = await chrome.tabs.query({ url: "*://*.youtube.com/*" });
      for (const tab of tabs) {
        if (tab.id && tab.url && !tab.url.includes("/shorts/")) {
          await chrome.sidePanel
            .setOptions({
              tabId: tab.id,
              path: "sidepanel/index.html",
              enabled: true,
            })
            .catch((error) => {
              console.log("Error enabling sidepanel for existing tab:", error);
            });
          console.log("Sidepanel enabled for existing YouTube tab:", tab.id);
        }
      }
    } catch (error) {
      console.log("Error querying existing tabs:", error);
    }
  });
};

/**
 * Setup sidepanel close listener to keep SIDEPANEL_STATE in sync
 * Uses chrome.sidePanel.onClosed (Chrome 142+). Falls back gracefully if unavailable.
 */
/**
 * Get current scheduleId from CURRENT_VIDEO_ENTITY
 */
const getCurrentScheduleId = async (): Promise<string | null> => {
  try {
    const stored = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
    const storedEntity = stored?.CURRENT_VIDEO_ENTITY;
    if (storedEntity?.videoEntity?.data?.entities) {
      const scheduleEntity = storedEntity.videoEntity.data.entities.find(
        (entity: any) => entity.type === "SCHEDULE",
      );
      if (scheduleEntity?.type_id) {
        return scheduleEntity.type_id;
      }
    }
  } catch (error) {
    console.warn("[Background] Failed to get current scheduleId:", error);
  }
  return null;
};

/**
 * Check if there's an active poll that hasn't been submitted
 * Returns the poll state if found, null otherwise
 */
const checkForActiveUnsubmittedPoll = async (): Promise<any | null> => {
  try {
    // Get current scheduleId to filter polls by current video/class
    const currentScheduleId = await getCurrentScheduleId();

    // Get all poll states from chrome storage
    const allItems = await chrome.storage.local.get(null);
    const pollStates = Object.keys(allItems)
      .filter((key) => key.startsWith("POLL_STATE_"))
      .map((key) => allItems[key] as any)
      .filter((state) => {
        // Filter out stale states (older than 5 minutes)
        const isStale = Date.now() - (state.timestamp || 0) > 300000;
        if (isStale) return false;

        // If we have a current scheduleId, only show polls for the current video/class
        if (currentScheduleId && state.scheduleId) {
          if (state.scheduleId !== currentScheduleId) {
            return false;
          }
        }

        // Check if poll state exists and has required fields
        // State is only saved when poll is still active (isPollStillActive || isAwaitingResult)
        const hasPollData =
          state.pollId &&
          state.pollOptions &&
          Array.isArray(state.pollOptions) &&
          state.pollOptions.length > 0;

        // Check if user hasn't submitted
        const isNotSubmitted = state.isSubmitted === false;

        // Poll is considered active if:
        // 1. It's awaiting result (poll ended but result not shown yet) AND not submitted
        // 2. OR it was still active when sidepanel closed (has poll data but not submitted)
        // DO NOT consider active if:
        // - User has submitted AND result screens are showing (poll is complete)
        const isPollComplete =
          state.isSubmitted === true &&
          (state.showCorrectAnswer ||
            state.showWrongAnswer ||
            state.showLeaderboard);

        const isActive =
          (state.isAwaitingResult === true && !isPollComplete) ||
          (hasPollData &&
            !state.showCorrectAnswer &&
            !state.showWrongAnswer &&
            !state.showLeaderboard &&
            !isPollComplete);

        return hasPollData && isNotSubmitted && isActive && !isPollComplete;
      })
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)); // Sort by most recent

    if (pollStates.length > 0) {
      console.log("[Background] 📊 Found active unsubmitted poll:", {
        pollId: pollStates[0].pollId,
        scheduleId: pollStates[0].scheduleId,
        currentScheduleId,
        timestamp: pollStates[0].timestamp,
        isSubmitted: pollStates[0].isSubmitted,
        isAwaitingResult: pollStates[0].isAwaitingResult,
      });
      return pollStates[0];
    }

    return null;
  } catch (error) {
    console.error(
      "[Background] ❌ Error checking for active unsubmitted poll:",
      error,
    );
    return null;
  }
};

export const setupSidepanelCloseListener = () => {
  try {
    const sidePanelAny = chrome.sidePanel as any;

    if (!sidePanelAny || !sidePanelAny.onClosed) {
      console.log(
        "[Background] sidePanel.onClosed not available in this Chrome version",
      );
      return;
    }

    sidePanelAny.onClosed.addListener(async (info: any) => {
      console.log("[Background] 🪟 Sidepanel closed:", {
        path: info?.path,
        tabId: info?.tabId,
        windowId: info?.windowId,
      });

      try {
        let tabId: number | null =
          typeof info?.tabId === "number" ? info.tabId : null;

        // Fallback: if the Chrome event didn't include a tabId, read from
        // stored sidepanel state so voice is still stopped.
        if (tabId === null) {
          const state = await getSidepanelState();
          tabId = state.tabId;
        }

        if (tabId !== null) {
          // Stop voice before clearing state so content script can still be targeted.
          await stopAskAiVoiceInTab(tabId);
        }

        // When sidepanel is closed, clear stored state so content scripts don't
        // think a panel is still open.
        await setSidepanelState(null, false);
        console.log(
          "[Background] SIDEPANEL_STATE reset after sidePanel.onClosed",
        );
      } catch (error) {
        console.log(
          "[Background] Error stopping voice or resetting SIDEPANEL_STATE after onClosed:",
          error,
        );
      }

      // Send message to close dropdown in the tab
      if (info?.tabId) {
        messaging
          .sendToTab(info.tabId, MessageAction.CLOSE_DROPDOWN, {})
          .catch((err) =>
            console.error("[Background] Failed to send CLOSE_DROPDOWN", err),
          );
      }

      // Check if there's an active poll that hasn't been submitted
      const activePoll = await checkForActiveUnsubmittedPoll();
      if (activePoll && info?.tabId) {
        console.log(
          "[Background] 🔔 Active unsubmitted poll detected, showing resume notification",
          {
            pollId: activePoll.pollId,
            tabId: info.tabId,
          },
        );

        // Send message to content script to show resume poll notification
        try {
          await messaging.sendToTab(
            info.tabId,
            MessageAction.SHOW_RESUME_POLL_NOTIFICATION,
            {
              pollId: activePoll.pollId,
            },
          );
          console.log(
            "[Background] ✅ Resume poll notification message sent to content script",
          );
        } catch (error) {
          console.error(
            "[Background] ❌ Error sending resume poll notification:",
            error,
          );
        }
      }
    });
  } catch (error) {
    console.log(
      "[Background] Error setting up sidePanel.onClosed listener:",
      error,
    );
  }
};

/**
 * Setup action click listener for enable/disable toggle
 */
export const setupActionClickListener = () => {
  chrome.action.onClicked.addListener(async (_tab) => {
    // Get current enabled state
    const result = await chrome.storage.local.get(StorageKey.EXTENSION_ENABLED);
    const isEnabled = result[StorageKey.EXTENSION_ENABLED] !== false; // Default to enabled

    // Toggle the state
    const newState = !isEnabled;
    await chrome.storage.local.set({
      [StorageKey.EXTENSION_ENABLED]: newState,
    });

    // Update action badge to show state
    if (newState) {
      chrome.action.setBadgeText({ text: "ON" });
      chrome.action.setBadgeBackgroundColor({ color: "#4CAF50" });
    } else {
      chrome.action.setBadgeText({ text: "OFF" });
      chrome.action.setBadgeBackgroundColor({ color: "#F44336" });
    }

    console.log("Extension toggled:", newState ? "ENABLED" : "DISABLED");

    // Send message to all YouTube tabs using messaging client
    await messaging.sendToAllTabs(
      "*://*.youtube.com/*",
      MessageAction.TOGGLE_EXTENSION,
      {
        enabled: newState,
      },
    );
  });
};

/**
 * Setup tab removal listener to clean up sidepanel state
 */
export const setupTabRemovalListener = () => {
  chrome.tabs.onRemoved.addListener(async (tabId) => {
    try {
      const previousVideoInfo = tabVideoInfo.get(tabId);

      if (previousVideoInfo) {
        console.log(
          "[Background] 🚪 Tab closed with active video, sending final video activity update",
          {
            tabId,
            videoId: previousVideoInfo.videoId,
            activityId: previousVideoInfo.activityId,
            lastVisitedAtSecond: previousVideoInfo.lastVisitedAtSecond,
          },
        );

        // POST for previous video on tab close (no PUT); only when allowed by CURRENT_VIDEO_ENTITY
        const token = await getTokenFromStorage();
        if (
          token &&
          (await isVideoActivityAllowed(previousVideoInfo.videoId))
        ) {
          try {
            await createVideoActivity({
              videoId: previousVideoInfo.videoId,
              lastVisitedAtSecond: previousVideoInfo.lastVisitedAtSecond,
            });
            console.log("[Background] ✅ Video activity POST on tab close", {
              videoId: previousVideoInfo.videoId,
            });
          } catch (error) {
            console.error(
              "[Background] ❌ Error POSTing video activity on tab close:",
              error,
            );
          }
        }
      }

      const sidepanelState = await getSidepanelState();

      // If the removed tab had the sidepanel open, clear the state
      if (sidepanelState.tabId === tabId) {
        console.log("Tab with sidepanel was closed, clearing state");
        await setSidepanelState(null, false);
      }

      // Clean up video tracking for removed tab
      tabVideoInfo.delete(tabId);
      tabUrlTracker.delete(tabId);
      stopVideoTimeUpdate(tabId);
    } catch (error) {
      console.log("Error handling tab removal:", error);
    }
  });
};

/**
 * Setup storage change listener to detect login/logout events
 * When TOKEN_CONTEXT is added (login), fetch video entity for active YouTube tab
 */
const setupStorageChangeListener = () => {
  chrome.storage.local.onChanged.addListener(
    (changes: { [key: string]: chrome.storage.StorageChange }) => {
      // Check if TOKEN_CONTEXT changed (login/logout)
      if (changes.TOKEN_CONTEXT) {
        const oldValue = changes.TOKEN_CONTEXT.oldValue;
        const newValue = changes.TOKEN_CONTEXT.newValue;

        console.log("[Background] 🔑 TOKEN_CONTEXT changed", {
          hadToken: !!oldValue,
          hasToken: !!newValue,
        });

        // Check if newValue has a token property
        let tokenValue: string | undefined;
        if (newValue) {
          if (
            typeof newValue === "object" &&
            newValue !== null &&
            "token" in newValue
          ) {
            tokenValue = newValue.token;
          } else if (typeof newValue === "string") {
            try {
              const parsed = JSON.parse(newValue);
              tokenValue = parsed?.token;
            } catch {
              // If parsing fails, treat the string itself as the token
              tokenValue = newValue;
            }
          }
        }

        // If token was added (login), fetch video entity for active YouTube tab and reload PUBLIC_HOST_URL tabs
        if (!oldValue && newValue && tokenValue) {
          console.log(
            "[Background] ✅ Login detected, fetching video entity for active YouTube tab",
          );

          reloadPublicHostTabs();

          // Get active tab and trigger video entity fetch if it's a YouTube video
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const activeTab = tabs[0];
            if (
              activeTab?.url?.includes("youtube.com/watch") &&
              !activeTab.url.includes("/shorts/")
            ) {
              console.log(
                "[Background] 🎬 Active tab is YouTube video, triggering video entity fetch",
                {
                  tabId: activeTab.id,
                  url: activeTab.url,
                },
              );
              fetchAndStoreVideoEntity(activeTab.url).catch((error) => {
                console.log(
                  "[Background] ⚠️ Failed to fetch video entity after login",
                  {
                    error,
                    url: activeTab.url,
                  },
                );
              });
            } else {
              console.log(
                "[Background] ⏭️ Active tab is not a YouTube video, skipping video entity fetch",
                {
                  url: activeTab?.url,
                },
              );
            }
          });
        }

        // If token was removed (logout), stop polling and clear state
        if (oldValue && !newValue) {
          console.log(
            "[Background] 🚪 Logout detected, stopping video entity polling",
          );
          stopVideoEntityPolling();
        }
      }
    },
  );
};

/**
 * Setup all listeners
 */
export const setupAllListeners = () => {
  setupMessageListener();
  setupTabUpdateListener();
  setupTabActivationListener();
  setupTabReplacementListener();
  setupTabRemovalListener(); // Setup tab removal listener for cleanup
  setupInstallationListener();
  setupSocketEventListeners();
  setupTabRemovalListener();
  setupSidepanelCloseListener();
  setupStorageChangeListener(); // Listen for TOKEN_CONTEXT changes (login/logout)
};
