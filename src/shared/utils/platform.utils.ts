/**
 * Platform Detection Utilities
 * Detects whether code is running in web or Chrome extension context
 */

/**
 * Check if running in Chrome extension context
 * @returns true if in extension, false if in regular web page
 */
export const isExtensionContext = (): boolean => {
  return typeof chrome !== "undefined" && !!chrome?.storage;
};

/**
 * Check if running as a popup in extension
 */
export const isExtensionPopup = (): boolean => {
  return isExtensionContext() && window.location.pathname.includes("/popup");
};

/**
 * Check if running in sidepanel
 */
export const isExtensionSidePanel = (): boolean => {
  return (
    isExtensionContext() && window.location.pathname.includes("/sidepanel")
  );
};

/**
 * Get platform type
 */
export const getPlatformType = (): "extension" | "web" => {
  return isExtensionContext() ? "extension" : "web";
};

/**
 * Get URL for an extension asset. Safe in both extension and web context.
 * In extension: uses chrome.runtime.getURL.
 * In web: returns path from origin root (e.g. /lottie_light.min.js).
 * @param path - Path relative to extension root (e.g. "lottie_light.min.js", "assets/circle-1.json")
 */
export const getExtensionUrl = (path: string): string => {
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  if (
    typeof chrome !== "undefined" &&
    chrome?.runtime &&
    typeof chrome.runtime.getURL === "function"
  ) {
    return chrome.runtime.getURL(normalizedPath);
  }
  return `/${normalizedPath}`;
};

/**
 * Get navigation behavior based on platform
 */
export const getNavigationHandler = () => {
  const platform = getPlatformType();

  return {
    navigate: (path: string) => {
      console.log("🧭 getNavigationHandler.navigate called with path:", path);
      console.log("🌐 Platform type:", platform);

      // NEW: handle sidepanel via hash routing instead of loading a new file
      if (isExtensionSidePanel()) {
        const normalizedPath = path.startsWith("/") ? path : `/${path}`;
        const newHash = `#${normalizedPath}`;
        console.log("📚 Sidepanel mode - navigating via hash to:", newHash);
        window.location.hash = newHash;
        return;
      }

      if (platform === "extension") {
        // In extension (popup / full page), use location for full page navigation
        const fullPath = getExtensionUrl(path);
        console.log("📦 Extension mode - navigating to:", fullPath);
        window.location.href = fullPath;
      } else {
        // In web, use regular navigation
        console.log("🌐 Web mode - navigating to:", path);
        window.location.href = path;
      }
    },
    reload: () => {
      console.log("🔄 Reloading page...");
      window.location.reload();
    },
  };
};
