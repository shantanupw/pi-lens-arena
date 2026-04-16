/**
 * Utility functions for checking internet connectivity
 * Can be used in non-React contexts (background scripts, content scripts, etc.)
 */

/**
 * Check if internet connection is available
 * Uses navigator.onLine API
 * 
 * @returns {boolean} true if online, false otherwise
 */
export const isInternetAvailable = (): boolean => {
  if (typeof navigator !== "undefined") {
    return navigator.onLine;
  }
  // If navigator is not available (e.g., in service worker), assume online
  return true;
};

/**
 * Setup internet connection listeners
 * Useful for background scripts or content scripts
 * 
 * @param onOnline - Callback when connection is restored
 * @param onOffline - Callback when connection is lost
 * @returns Cleanup function to remove listeners
 */
export const setupInternetConnectionListeners = (
  onOnline?: () => void,
  onOffline?: () => void
): (() => void) => {
  if (typeof window === "undefined") {
    // Service worker or other non-window context
    return () => {};
  }

  const handleOnline = () => {
    console.log("[Internet] ✅ Connection restored");
    onOnline?.();
  };

  const handleOffline = () => {
    console.log("[Internet] ❌ Connection lost");
    onOffline?.();
  };

  window.addEventListener("online", handleOnline);
  window.addEventListener("offline", handleOffline);

  // Return cleanup function
  return () => {
    window.removeEventListener("online", handleOnline);
    window.removeEventListener("offline", handleOffline);
  };
};

/**
 * Wait for internet connection to be available
 * Returns a promise that resolves when connection is restored
 * 
 * @param timeout - Maximum time to wait in milliseconds (default: 30000)
 * @returns Promise that resolves when online, or rejects on timeout
 */
export const waitForInternetConnection = (
  timeout: number = 30000
): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (isInternetAvailable()) {
      resolve();
      return;
    }

    const timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error("Timeout waiting for internet connection"));
    }, timeout);

    const cleanup = setupInternetConnectionListeners(
      () => {
        clearTimeout(timeoutId);
        cleanup();
        resolve();
      },
      undefined
    );
  });
};

