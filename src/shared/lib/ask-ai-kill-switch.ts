import { StorageKey } from "@/shared/lib/constants";

/**
 * In-memory cache for the Ask AI feature toggle (content-script context only).
 * Starts as `false` until Firebase Remote Config resolves via {@link setAskAiFeatureEnabled}.
 */
let askAiFeatureEnabledCache = false;

/** Resolves once {@link setAskAiFeatureEnabled} has been called at least once. */
let resolveToggleReady: (() => void) | null = null;
const askAiToggleReadyPromise = new Promise<void>((resolve) => {
  resolveToggleReady = resolve;
});

/** Sync getter for use within the content-script JS context. */
export const isAskAiFeatureEnabled = (): boolean => askAiFeatureEnabledCache;

/**
 * Returns a promise that resolves once the Ask AI feature toggle has been
 * determined from Firebase Remote Config (i.e. after the first call to
 * {@link setAskAiFeatureEnabled}).
 */
export const waitForAskAiFeatureToggle = (): Promise<void> =>
  askAiToggleReadyPromise;

/**
 * Updates the in-memory cache and persists the value to chrome.storage.local
 * so other contexts (sidepanel) can read it.
 */
export const setAskAiFeatureEnabled = async (
  enabled: boolean,
): Promise<void> => {
  askAiFeatureEnabledCache = enabled;
  resolveToggleReady?.();
  resolveToggleReady = null;
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({
      [StorageKey.ASK_AI_FEATURE_ENABLED]: enabled,
    });
  }
};

/**
 * Reads the persisted toggle from chrome.storage.local (for sidepanel / other contexts).
 * Returns `true` (enabled) when the key is missing or unreadable.
 */
export const getAskAiFeatureEnabledFromStorage =
  async (): Promise<boolean> => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return true;
    }
    const result = await chrome.storage.local.get(
      StorageKey.ASK_AI_FEATURE_ENABLED,
    );
    const value = result[StorageKey.ASK_AI_FEATURE_ENABLED];
    // Treat missing key as enabled (default)
    return value !== false;
  };
