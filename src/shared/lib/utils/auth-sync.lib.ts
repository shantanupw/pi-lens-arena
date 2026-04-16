/**
 * Auth sync utility
 * Provides functions to wait for auth-sync completion before making API calls
 */

import {
  isSameWindowMessage,
  isValidExtensionToWebMessage,
  PI_LENS_EXTENSION_TO_WEB_TYPES,
  PI_LENS_MESSAGE_SOURCE,
} from "@/shared/messaging/web-extension-protocol";

const AUTH_SYNC_TIMEOUT = 3000; // 3 seconds timeout
const AUTH_SYNC_EVENT = PI_LENS_EXTENSION_TO_WEB_TYPES.AUTH_SYNC_COMPLETE;

/**
 * Wait for auth sync to complete
 * Listens for PI_LENS_AUTH_SYNC_COMPLETE event from auth-sync.ts
 * @param timeout - Maximum time to wait in milliseconds (default: 3000ms)
 * @returns Promise that resolves when sync completes or times out
 */
export const waitForAuthSync = (
  timeout: number = AUTH_SYNC_TIMEOUT
): Promise<boolean> => {
  return new Promise((resolve) => {
    // Check if we're in a browser environment
    if (typeof window === "undefined") {
      console.log(
        "[waitForAuthSync] Not in browser environment, resolving immediately"
      );
      resolve(false);
      return;
    }

    // Check if localStorage already has tokens (sync might have completed already)
    const hasToken = localStorage.getItem("TOKEN_CONTEXT");
    const hasUser = localStorage.getItem("user");

    // If tokens exist, sync might have already completed
    // But we still wait a bit to ensure sync is done
    if (hasToken && hasUser) {
      console.log(
        "[waitForAuthSync] Tokens already exist, waiting for sync confirmation"
      );
    }

    let resolved = false;
    const timeoutId = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        console.log(
          "[waitForAuthSync] ⏱️ Timeout waiting for auth sync, proceeding anyway"
        );
        window.removeEventListener("message", messageHandler);
        resolve(false);
      }
    }, timeout);

    const messageHandler = (event: MessageEvent) => {
      if (!isSameWindowMessage(event)) return;
      if (event.origin !== window.location.origin) return;

      if (
        event.data?.type === AUTH_SYNC_EVENT &&
        event.data?.source === PI_LENS_MESSAGE_SOURCE.EXTENSION &&
        isValidExtensionToWebMessage(event.data)
      ) {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeoutId);
          window.removeEventListener("message", messageHandler);
          const synced = event.data.payload?.synced ?? false;
          console.log("[waitForAuthSync] ✅ Auth sync complete", { synced });
          resolve(synced);
        }
      }
    };

    window.addEventListener("message", messageHandler);

    // If sync already completed before we started listening, check after a short delay
    setTimeout(() => {
      if (!resolved) {
        const tokenAfterDelay = localStorage.getItem("TOKEN_CONTEXT");
        const userAfterDelay = localStorage.getItem("user");
        if (tokenAfterDelay && userAfterDelay) {
          // Tokens exist, assume sync completed
          if (!resolved) {
            resolved = true;
            clearTimeout(timeoutId);
            window.removeEventListener("message", messageHandler);
            console.log(
              "[waitForAuthSync] ✅ Tokens found, assuming sync complete"
            );
            resolve(true);
          }
        }
      }
    }, 200);
  });
};
