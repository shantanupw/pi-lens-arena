/**
 * Simple socket trigger - just sends message to background
 * Background handles all socket logic
 * Also listens for disconnect/reconnect events
 */

import { messaging } from "@/shared/lib/messaging";
import { EmitContext } from "@/shared/lib/constants/socketEnum";
import { MessageAction } from "@/shared/lib/constants";

let listenersSetup = false; // Track if listeners are already setup

/**
 * Trigger socket connection via background
 * Background handles all socket logic - it will extract videoId and call video-entity API
 */
export const detectAndConnectSocket = async (
  forceReconnect: boolean = false
): Promise<boolean> => {
  console.log("[Socket] 🚀 Triggering socket connection...", {
    forceReconnect,
  });

  try {
    const response = (await messaging.sendToBackground(
      MessageAction.CONNECT_SOCKET,
      {
        // No scheduleId needed - background will get it from video-entity API
        forceReconnect, // Force reconnection on page reload or when explicitly requested
      }
    )) as {
      connected?: boolean;
      error?: string;
    };

    if (response?.connected) {
      console.log("[Socket] ✅ Connection triggered successfully!");

      // Setup disconnect/reconnect listeners (idempotent - only sets up once)
      setupSocketEventListeners();

      return true;
    } else {
      console.error("[Socket] ❌ Connection failed:", response?.error);
      return false;
    }
  } catch (error) {
    console.error("[Socket] ❌ Connection error:", error);
    return false;
  }
};

/**
 * Setup listeners for socket disconnect and reconnect events
 * These events are forwarded from background script via messaging
 * Idempotent - only sets up once even if called multiple times
 */
const setupSocketEventListeners = () => {
  // Only setup once
  if (listenersSetup) {
    console.log("[SocketDetector] ⏭️ Listeners already setup, skipping...");
    return;
  }

  console.log(
    "[SocketDetector] 🎧 Setting up disconnect/reconnect listeners..."
  );

  // Listen for socket events from background
  messaging.on(MessageAction.SOCKET_EVENT, async (message) => {
    const { eventType, data } = (message.payload as {
      eventType: string;
      data: any;
    }) || { eventType: "", data: null };

    // Handle disconnect event
    if (eventType === EmitContext.DISCONNECT) {
      console.log("[SocketDetector] ❌ DISCONNECT event received:", data);
      handleDisconnect();
    }

    // Handle reconnect event
    if (eventType === EmitContext.RECONNECT) {
      console.log("[SocketDetector] 🔄 RECONNECT event received:", data);
      handleReconnect();
    }

    // Handle connected event (initial connection)
    if (eventType === EmitContext.CONNECTED) {
      console.log("[SocketDetector] ✅ CONNECTED event received:", data);
      handleConnected(data);
    }
  });

  listenersSetup = true;
  console.log("[SocketDetector] ✅ Socket event listeners setup complete");
};

/**
 * Handle socket disconnect
 */
const handleDisconnect = () => {
  console.log("[SocketDetector] 📴 Socket disconnected - connection lost");
  // You can add custom logic here, like:
  // - Show notification to user
  // - Update UI state
  // - Retry connection after delay
};

/**
 * Handle socket reconnect
 */
const handleReconnect = () => {
  console.log("[SocketDetector] 🌐 Socket reconnected - connection restored");
  // You can add custom logic here, like:
  // - Show notification that connection is restored
  // - Refresh any stale data
  // - Update UI state
};

/**
 * Handle initial socket connection
 */
const handleConnected = (data: any) => {
  console.log("[SocketDetector] ✅ Socket connected successfully", data);
  // You can add custom logic here for initial connection
};

// Setup listeners when module loads (so we don't miss events)
setupSocketEventListeners();

// Keep for backward compatibility (not used anymore)
export const setUserDetails = (_userDetails: any) => {
  // User details handled in background now
};
