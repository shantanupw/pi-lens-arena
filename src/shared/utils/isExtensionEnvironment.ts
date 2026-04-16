/**
 * Returns true when running inside a Chrome extension context
 * (background, content script, sidepanel, popup).
 */
export const isExtensionEnvironment = (): boolean =>
  typeof chrome !== "undefined" && !!chrome.runtime?.id;
