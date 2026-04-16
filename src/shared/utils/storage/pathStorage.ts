/**
 * Path storage operations
 * Handles intended path management for redirect after login/onboarding
 */

const isExtensionContext = typeof chrome !== "undefined" && chrome.storage;

/**
 * Set intended path in storage (for redirect after login/onboarding)
 * Stores the path user intended to visit before authentication
 */
export const setIntendedPath = async (path: string): Promise<void> => {
  try {
    if (isExtensionContext) {
      await chrome.storage.local.set({ INTENDED_PATH: path });
    } else {
      localStorage.setItem("INTENDED_PATH", path);
    }
  } catch (error) {
    console.error("Error setting intended path:", error);
  }
};

/**
 * Get intended path from storage
 * Returns the path user intended to visit before authentication
 */
export const getIntendedPath = async (): Promise<string | null> => {
  return new Promise((resolve) => {
    // Try chrome.storage.local first (for extension context)
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get("INTENDED_PATH", (result) => {
        if (result.INTENDED_PATH) {
          resolve(result.INTENDED_PATH);
        } else {
          // Fallback to localStorage (for new window context)
          try {
            const path = localStorage.getItem("INTENDED_PATH");
            resolve(path || null);
          } catch {
            resolve(null);
          }
        }
      });
    } else {
      // Fallback to localStorage (for new window context)
      try {
        const path = localStorage.getItem("INTENDED_PATH");
        resolve(path || null);
      } catch {
        resolve(null);
      }
    }
  });
};

/**
 * Clear intended path from storage
 * Should be called after successful redirect to intended path
 */
export const clearIntendedPath = async (): Promise<void> => {
  try {
    if (isExtensionContext) {
      await chrome.storage.local.remove("INTENDED_PATH");
    } else {
      localStorage.removeItem("INTENDED_PATH");
    }
  } catch (error) {
    console.error("Error clearing intended path:", error);
  }
};

