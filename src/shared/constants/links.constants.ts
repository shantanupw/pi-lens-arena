import { SidepanelOptionId } from "@/shared/lib/constants";

/**
 * Chrome Web Store URL for the Pi Lens extension
 */
export const CHROME_WEB_STORE_URL =
  "https://chromewebstore.google.com/detail/plomhepammojlpjfipjoekjfdbadccgh?utm_source=item-share-cb";

/**
 * Mapping from deep link redirection_type query param to SidepanelOptionId.
 * Used by the /redirect page and background listener to open the correct sidepanel tab.
 */
export const REDIRECTION_TYPE_TO_SIDEPANEL_OPTION: Record<
  string,
  SidepanelOptionId
> = {
  resources: SidepanelOptionId.RESOURCES,
  pyq: SidepanelOptionId.PYQS,
  quiz: SidepanelOptionId.QUIZ,
};

/**
 * Deep-link related constants
 */
export const DEEP_LINK_CONSTANTS = {
  /** localStorage key for storing pending deep link URL (pre-install safety net) */
  PENDING_DEEP_LINK_URL_KEY: "PENDING_DEEP_LINK_URL",
  /** chrome.storage.local key for pending deep link consumed by background */
  PENDING_DEEP_LINK_STORAGE_KEY: "PENDING_DEEP_LINK",
  /** Max age (ms) before a pending deep link is considered stale and discarded */
  MAX_AGE_MS: 24 * 60 * 60 * 1000, // 24 hours
  /** Message type posted from redirect page to content script */
  WEB_MESSAGE_TYPE: "PI_LENS_DEEP_LINK",
  /** Action sent from auth-sync content script to background */
  BACKGROUND_ACTION: "deepLinkPending",
} as const;
