/**
 * User storage operations
 * Handles user data management
 */

import {
  User,
  StorageKeysTypes,
  OnboardingStatus,
} from "@/shared/types/auth.types";
import { getStorageItem, setStorageItem } from "./baseStorage";

/**
 * Get user from storage
 */
export const getUser = async (): Promise<User | null> => {
  return await getStorageItem<User>(StorageKeysTypes.USER);
};

/**
 * User id from a stored user object (`chrome.storage.local` key `user`).
 * Prefer `_id`, fall back to `id` for API payloads that only set `id`.
 */
export const getUserIdStringFromStoredUser = (user: User | null): string => {
  if (!user) return "";
  const raw = user._id ?? (user as { id?: string }).id;
  return raw != null && raw !== "" ? String(raw) : "";
};

/**
 * Resolves user id from extension `chrome.storage.local` (or web localStorage fallback)
 * for contexts that need a stable string (e.g. Unleash `userId` context).
 */
export const getStoredUserIdString = async (): Promise<string> => {
  const user = await getUser();
  return getUserIdStringFromStoredUser(user);
};

/**
 * Set user in storage
 */
export const setUser = async (user: User | null): Promise<void> => {
  await setStorageItem(StorageKeysTypes.USER, user);
};

/**
 * Check if user is logged in
 */
export const isLoggedIn = async (): Promise<boolean> => {
  const { getAccessToken } = await import("./tokenStorage");
  const token = await getAccessToken();
  return !!token;
};

/**
 * Get cached onboarding status from storage
 */
export const getOnboardingStatus =
  async (): Promise<OnboardingStatus | null> => {
    return await getStorageItem<OnboardingStatus>(
      StorageKeysTypes.ONBOARDING_STATUS,
    );
  };

/**
 * Set onboarding status in storage
 */
export const setOnboardingStatus = async (
  status: OnboardingStatus | null,
): Promise<void> => {
  await setStorageItem(StorageKeysTypes.ONBOARDING_STATUS, status);
};

/**
 * Clear authentication data from both chrome.storage and localStorage
 * This ensures complete logout regardless of context
 * Preserves only non-auth preference keys like:
 * - floatingIconPosition
 * - EXTENSION_ENABLED
 */
export const clearAuthData = async (): Promise<void> => {
  const KEYS_TO_PRESERVE = ["floatingIconPosition", "EXTENSION_ENABLED"];

  console.log(
    "clearAuthData: Starting to clear auth data (preserving:",
    KEYS_TO_PRESERVE,
    ")",
  );

  // Clear from localStorage first (always, regardless of context)
  try {
    const localStorageKeysToRemove = Object.keys(localStorage).filter(
      (key) => !KEYS_TO_PRESERVE.includes(key),
    );

    localStorageKeysToRemove.forEach((key) => {
      localStorage.removeItem(key);
    });
    console.log("clearAuthData: Cleared auth data from localStorage", {
      keysRemoved: localStorageKeysToRemove,
      keysPreserved: KEYS_TO_PRESERVE,
    });
  } catch (error) {
    console.error("clearAuthData: Error clearing localStorage:", error);
  }

  // Clear from chrome.storage.local (if in extension context)
  // Use Promise-based approach to ensure it actually executes
  const clearChromeStorage = async (): Promise<void> => {
    return new Promise<void>((resolve, reject) => {
      if (typeof chrome === "undefined" || !chrome.storage?.local) {
        console.log(
          "clearAuthData: chrome.storage.local not available, skipping direct clear",
        );
        resolve();
        return;
      }

      // Get all keys first, then remove all except preserved ones
      chrome.storage.local.get(null, (result) => {
        const allKeys = Object.keys(result);
        const keysToRemove = allKeys.filter(
          (key) => !KEYS_TO_PRESERVE.includes(key),
        );

        if (keysToRemove.length === 0) {
          console.log(
            "clearAuthData: No keys to remove from chrome.storage.local",
          );
          resolve();
          return;
        }

        chrome.storage.local.remove(keysToRemove, () => {
          if (chrome.runtime.lastError) {
            console.error(
              "clearAuthData: Error removing keys from chrome.storage.local:",
              chrome.runtime.lastError,
            );
          } else {
            console.log(
              "clearAuthData: Removed keys from chrome.storage.local",
              {
                keysRemoved: keysToRemove,
                keysPreserved: KEYS_TO_PRESERVE,
              },
            );
          }

          // Verify by checking what's left
          chrome.storage.local.get(null, (verifyResult) => {
            const remainingKeys = Object.keys(verifyResult);
            const unexpectedKeys = remainingKeys.filter(
              (key) => !KEYS_TO_PRESERVE.includes(key),
            );

            if (unexpectedKeys.length === 0) {
              resolve();
              return;
            }

            console.warn(
              "clearAuthData: Some keys still present after clearing:",
              unexpectedKeys,
            );

            // Try removing individually as fallback, and wait for all removals
            const removalPromises = unexpectedKeys.map(
              (key) =>
                new Promise<void>((resolveRemoval, rejectRemoval) => {
                  chrome.storage.local.remove(key, () => {
                    if (chrome.runtime.lastError) {
                      console.error(
                        `clearAuthData: Error removing key ${key}:`,
                        chrome.runtime.lastError,
                      );
                      rejectRemoval(
                        new Error(
                          `clearAuthData: Failed to remove key ${key}: ${chrome.runtime.lastError.message}`,
                        ),
                      );
                    } else {
                      resolveRemoval();
                    }
                  });
                }),
            );

            Promise.all(removalPromises)
              .then(() => {
                resolve();
              })
              .catch((error) => {
                console.error(
                  "clearAuthData: Error during fallback key removals:",
                  error,
                );
                reject(error);
              });
          });
        });
      });
    });
  };

  // Clear chrome.storage.local directly if available
  await clearChromeStorage();

  // CRITICAL: Notify extension to clear chrome.storage.local
  // When called from web page context, we need to use window.postMessage to notify content script
  // The content script has access to chrome.storage.local and will clear it
  const notifyExtension = async (): Promise<void> => {
    // Method 1: Send window.postMessage to content script (works from web pages)
    // This is the primary method when called from web page contexts
    if (typeof window !== "undefined") {
      try {
        const { postWebToExtensionBridge, PI_LENS_WEB_TO_EXTENSION_TYPES } =
          await import("@/shared/messaging/web-extension-protocol");
        postWebToExtensionBridge(
          { type: PI_LENS_WEB_TO_EXTENSION_TYPES.LOGOUT_REQUEST },
          window.location.origin,
        );
        console.log(
          "clearAuthData: ✅ Sent PI_LENS_LOGOUT_REQUEST to content script via postMessage",
        );
      } catch (error) {
        console.error("clearAuthData: ❌ Error sending postMessage:", error);
      }
    }

    // Method 2: Try to notify background script directly (works from extension contexts)
    if (typeof chrome !== "undefined" && chrome.runtime) {
      try {
        // Try using the messaging client first
        try {
          const { messaging } = await import("@/shared/lib/messaging");
          const response = await messaging.sendToBackground("logout");
          console.log(
            "clearAuthData: ✅ Notified background script via messaging client",
            { response },
          );
          return;
        } catch (messagingError) {
          console.log(
            "clearAuthData: Messaging client failed, trying direct sendMessage:",
            messagingError,
          );
        }

        // Fallback to direct sendMessage
        await new Promise<void>((resolve) => {
          chrome.runtime.sendMessage({ action: "logout" }, (response) => {
            if (chrome.runtime.lastError) {
              console.log(
                "clearAuthData: Could not notify background script (this is OK):",
                chrome.runtime.lastError.message,
              );
            } else {
              console.log(
                "clearAuthData: ✅ Notified background script via sendMessage",
                { response },
              );
            }
            resolve();
          });
        });
      } catch (error) {
        console.log(
          "clearAuthData: Could not notify background script:",
          error,
        );
      }
    } else {
      console.log(
        "clearAuthData: chrome.runtime not available - using postMessage only",
      );
    }
  };

  // Always try to notify extension (this is critical for web page contexts)
  await notifyExtension();

  console.log("clearAuthData: Finished clearing auth data");
};
