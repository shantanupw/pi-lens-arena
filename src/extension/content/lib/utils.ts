/**
 * Utility functions for content scripts
 */

export const isYouTube = (): boolean => {
  return window.location.hostname.includes("youtube.com");
};

export const isPageReady = (): boolean => {
  return document.readyState !== "loading";
};

export const waitForPageReady = (callback: () => void): void => {
  if (isPageReady()) {
    callback();
  } else {
    document.addEventListener("DOMContentLoaded", callback, { once: true });
  }
};

export const waitForBody = (
  callback: (body: HTMLBodyElement) => void
): void => {
  if (document.body) {
    callback(document.body);
  } else {
    const observer = new MutationObserver((mutations, obs) => {
      if (document.body) {
        callback(document.body);
        obs.disconnect();
      }
    });
    observer.observe(document.documentElement, { childList: true });
  }
};

/**
 * Page type detection utilities for YouTube
 */
export const isWatchPage = (): boolean => {
  return (
    (window.location.pathname.startsWith("/watch") &&
      !window.location.pathname.startsWith("/shorts/")) ||
    window.location.pathname.startsWith("/live")
  );
};

export const isHomePage = (): boolean => {
  return window.location.pathname === "/";
};

export const isResultsPage = (): boolean => {
  return window.location.pathname === "/results";
};

export const isHomeOrResultsPage = (): boolean => {
  return isHomePage() || isResultsPage();
};

/**
 * Retry an async function with specified delays between attempts
 * @param fn - The async function to retry
 * @param delays - Array of delays in milliseconds between retries (e.g., [200, 400] = 3 total attempts)
 * @returns Promise that resolves with the function result or rejects after all retries fail
 */
export const retryWithDelays = async <T>(
  fn: () => Promise<T>,
  delays: number[]
): Promise<T> => {
  let lastError: Error | unknown;

  // First attempt (no delay)
  try {
    return await fn();
  } catch (error) {
    lastError = error;
    console.log("[Retry] Initial attempt failed, retrying...", { error });
  }

  // Retry attempts with delays
  for (let i = 0; i < delays.length; i++) {
    const delay = delays[i];
    await new Promise((resolve) => setTimeout(resolve, delay));

    try {
      console.log(`[Retry] Attempt ${i + 2} after ${delay}ms delay`);
      return await fn();
    } catch (error) {
      lastError = error;
      console.log(`[Retry] Attempt ${i + 2} failed`, { error, delay });
    }
  }

  // All attempts failed
  console.error(
    `[Retry] All ${delays.length + 1} attempts failed. Last error:`,
    lastError
  );
  throw lastError;
};

export const capitalizeFirstLetter = (str: string | undefined) => {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
};
