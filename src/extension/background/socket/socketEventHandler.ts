/**
 * Socket event handler for background script
 * Listens to socket events from PubSub and forwards them to sidepanel
 * Also updates poll state in storage for closed sidepanel scenario
 */
import { EmitContext } from "@/shared/lib/constants/socketEnum";
import { MessageAction } from "@/shared/lib/constants";
import { pubSub } from "@/shared/lib/pubsub";

// Helper to update poll state in storage (when sidepanel is closed)
const updatePollStateInStorage = async (pollId: string, updates: any) => {
  if (!pollId) return;

  const storageKey = `POLL_STATE_${pollId}`;

  // Get existing state
  const result = await chrome.storage.local.get(storageKey);
  const existingState = result[storageKey];

  if (existingState) {
    // Update existing state with new data
    // Use local timestamp for state updates (this is just for tracking when state was last updated)
    const updatedState = {
      ...existingState,
      ...updates,
      timestamp: Date.now(), // Local timestamp for state tracking
    };

    await chrome.storage.local.set({ [storageKey]: updatedState });
    console.log(`[Background] 💾 Updated poll state in storage for ${pollId}`);
  }
};

/**
 * Store latest poll start event for sidepanel to fetch when it opens
 */
const storeLatestPollStart = async (data: any) => {
  try {
    if (data?.operation === "start" && data?.data) {
      // Use server timestamp if available (in seconds), convert to milliseconds
      // Otherwise use local timestamp
      const serverTimestamp =
        data?.timestamp ||
        data?.data?.timestamp ||
        data?.data?.pollStartTime ||
        data?.serverTime;
      const timestamp = serverTimestamp
        ? typeof serverTimestamp === "number" && serverTimestamp < 10000000000
          ? serverTimestamp * 1000 // Convert seconds to milliseconds
          : serverTimestamp
        : Date.now();

      const pollData = {
        operation: "start",
        pollId: data.pollId || data?.data?.pollId || data?.data?._id,
        data: data.data,
        room: data.room,
        timestamp: timestamp,
        serverTimestamp: serverTimestamp || null, // Store server timestamp separately for reference
      };

      await chrome.storage.local.set({ LATEST_POLL_START: pollData });
      console.log(
        `[Background] 💾 Stored latest poll start event for poll: ${pollData.pollId}`,
        {
          timestamp,
          serverTimestamp: serverTimestamp || "not provided",
          usingServerTime: !!serverTimestamp,
        }
      );
    }
  } catch (error) {
    console.error("[Background] ❌ Error storing latest poll start:", error);
  }
};

/**
 * Store latest poll stop_expiry event for sidepanel to fetch when it opens
 */
const storeLatestPollStopExpiry = async (data: any) => {
  try {
    if (data?.operation === "stop_expiry" && data?.pollId) {
      // Use server timestamp if available (in seconds), convert to milliseconds
      // Otherwise use local timestamp
      const serverTimestamp =
        data?.timestamp || data?.data?.timestamp || data?.serverTime;
      const timestamp = serverTimestamp
        ? typeof serverTimestamp === "number" && serverTimestamp < 10000000000
          ? serverTimestamp * 1000 // Convert seconds to milliseconds
          : serverTimestamp
        : Date.now();

      const pollData = {
        operation: "stop_expiry",
        pollId: data.pollId,
        data: data.data,
        room: data.room,
        timestamp: timestamp,
        serverTimestamp: serverTimestamp || null, // Store server timestamp separately for reference
      };

      await chrome.storage.local.set({ LATEST_POLL_STOP_EXPIRY: pollData });
      console.log(
        `[Background] 💾 Stored latest poll stop_expiry event for poll: ${pollData.pollId}`,
        {
          timestamp,
          serverTimestamp: serverTimestamp || "not provided",
          usingServerTime: !!serverTimestamp,
        }
      );
    }
  } catch (error) {
    console.error(
      "[Background] ❌ Error storing latest poll stop_expiry:",
      error
    );
  }
};

/**
 * Send socket event to sidepanel via chrome.runtime.sendMessage
 * If sidepanel is closed, store poll start events for later retrieval
 */
export const sendToSidepanel = (eventType: string, data: any) => {
  try {
    console.log("[Background] 📤 Sending socket event to sidepanel:", {
      eventType,
      data,
    });

    // Send message to sidepanel (if open)
    chrome.runtime
      .sendMessage({
        action: MessageAction.SOCKET_EVENT,
        payload: {
          eventType,
          data,
        },
      })
      .then(() => {
        console.log("[Background] ✅ Message sent to sidepanel:", eventType);
      })
      .catch((error) => {
        // Sidepanel might not be open - store poll events for later
        console.log("[Background] ⚠️ Sidepanel not open or error:", error);

        // If it's a poll start event, store it for when sidepanel opens
        if (eventType === EmitContext.POLL && data?.operation === "start") {
          console.log(
            "[Background] 💾 Sidepanel closed, storing poll start event for later..."
          );
          storeLatestPollStart(data);
        }

        // If it's a poll stop_expiry event, store it for when sidepanel opens
        if (
          eventType === EmitContext.POLL &&
          data?.operation === "stop_expiry"
        ) {
          console.log(
            "[Background] 💾 Sidepanel closed, storing poll stop_expiry event for later..."
          );
          storeLatestPollStopExpiry(data);
        }
      });
  } catch (error) {
    console.error("[Background] ❌ Error sending to sidepanel:", error);

    // Also store poll events if send fails
    if (eventType === EmitContext.POLL && data?.operation === "start") {
      storeLatestPollStart(data);
    }
    if (eventType === EmitContext.POLL && data?.operation === "stop_expiry") {
      storeLatestPollStopExpiry(data);
    }
  }
};

/**
 * Send socket event to all content scripts (for floating icon)
 */
const sendToContentScripts = (eventType: string, data: any) => {
  try {
    console.log("[Background] 📤 Sending socket event to content scripts:", {
      eventType,
      data,
    });

    // Send to all YouTube tabs where the floating icon content script runs
    chrome.tabs
      .query({ url: "*://*.youtube.com/*" })
      .then((tabs) => {
        tabs.forEach((tab) => {
          if (tab.id) {
            chrome.tabs
              .sendMessage(tab.id, {
                action: MessageAction.SOCKET_EVENT,
                payload: {
                  eventType,
                  data,
                },
              })
              .then(() => {
                console.log(
                  `[Background] ✅ Sent ${eventType} to tab ${tab.id}`
                );
              })
              .catch((error) => {
                // Content script might not be loaded, which is okay
                console.log(
                  `[Background] ⚠️ Could not send to tab ${tab.id}:`,
                  error
                );
              });
          }
        });
      })
      .catch((error) => {
        console.error("[Background] ❌ Error querying tabs:", error);
      });
  } catch (error) {
    console.error("[Background] ❌ Error sending to content scripts:", error);
  }
};

/**
 * Helper to broadcast event to BOTH sidepanel and content scripts
 * Useful for synthetic events like active-poll → "start" when user joins late
 */
export const sendToSidepanelAndContent = (
  eventType: string,
  data: any
): void => {
  sendToSidepanel(eventType, data);
  sendToContentScripts(eventType, data);
};

/**
 * Setup socket event listeners using PubSub
 * Forwards ALL socket events to sidepanel
 * Also updates storage for closed sidepanel scenarios
 */
export const setupSocketEventListeners = () => {
  console.log("[Background] 🎧 Setting up socket event listeners...");

  // Get all EmitContext values
  const allEvents = Object.values(EmitContext);

  // Subscribe to ALL socket events and forward to sidepanel
  allEvents.forEach((eventType) => {
    pubSub.subscribe(eventType, (data: any) => {
      console.log(`[Background] 📡 ${eventType} event from PubSub:`, data);

      // Forward to sidepanel with original event type (single send, no duplicates)
      sendToSidepanel(eventType, data);

      // Special handling for specific events
      if (eventType === EmitContext.POLL) {
        // Also send to content scripts for floating icon
        sendToContentScripts(eventType, data);

        // Store poll start events (even if sidepanel is open, for reconnection scenarios)
        if (data?.operation === "start") {
          storeLatestPollStart(data);
        }

        // Store poll stop_expiry events (even if sidepanel is open, for reconnection scenarios)
        if (data?.operation === "stop_expiry") {
          storeLatestPollStopExpiry(data);
        }

        // Update storage for closed sidepanel scenario
        handlePollEventInBackground(data);
      }
    });
  });

  console.log("[Background] ✅ Socket event listeners setup complete");
  console.log(`[Background] 📊 Subscribed to ${allEvents.length} event types`);
};

/**
 * Handle poll events in background to update storage
 * This ensures state is updated even when sidepanel is closed
 */
const handlePollEventInBackground = async (data: any) => {
  try {
    // Handle poll stop/expiry - update to awaiting result
    if (data?.operation === "stop_expiry" && data?.pollId) {
      console.log(
        `[Background] 📊 Poll ${data.pollId} stopped, updating to awaiting result`
      );
      await updatePollStateInStorage(data.pollId, {
        isAwaitingResult: true,
      });
    }

    // Handle poll result - update to show result screen
    if (data?.operation === "result" && data?.data?.result) {
      const pollId = data.pollId || data?.data?.result?.pollId;
      if (pollId) {
        console.log(
          `[Background] 📊 Poll ${pollId} result received, updating storage`
        );

        // Clear latest poll start since poll has ended
        await chrome.storage.local.remove("LATEST_POLL_START");

        // We need to determine if user answered correctly
        // CRITICAL: Store both result AND leaderboard data so sidepanel can extract user's answer from socket
        await updatePollStateInStorage(pollId, {
          isAwaitingResult: false,
          // Result data will be processed by sidepanel when it opens
          // We're just marking that result is available
          hasResultAvailable: true,
          resultData: {
            ...data.data.result,
            // Include leaderboard in resultData so sidepanel can extract user's submitted answer
            leaderboard: data.data.leaderboard || [],
          },
        });
      }
    }
  } catch (error) {
    console.error(
      "[Background] ❌ Error handling poll event in background:",
      error
    );
  }
};
