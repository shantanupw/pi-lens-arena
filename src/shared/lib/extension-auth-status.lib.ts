import { StorageKey } from "@/shared/lib/constants";

/**
 * True when extension chrome.storage.local has both token context and user details.
 * Matches floating-icon / overlay login checks (content script).
 */
export const isExtensionStorageLoggedIn = async (): Promise<boolean> => {
  const result = await chrome.storage.local.get([
    StorageKey.TOKEN_CONTEXT,
    StorageKey.USER_DETAILS,
  ]);
  const hasTokenContext = !!result[StorageKey.TOKEN_CONTEXT];
  const hasUserDetails = !!result[StorageKey.USER_DETAILS];
  return hasTokenContext && hasUserDetails;
};
