/**
 * Storage utility functions for content scripts
 */

export interface FloatingIconPosition {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export const getExtensionEnabled = (): Promise<boolean> => {
  return new Promise((resolve) => {
    chrome.storage.local.get("EXTENSION_ENABLED", (result) => {
      const isEnabled = result.EXTENSION_ENABLED !== false;
      resolve(isEnabled);
    });
  });
};

export const getFloatingIconPosition =
  (): Promise<FloatingIconPosition | null> => {
    return new Promise((resolve) => {
      chrome.storage.local.get(["floatingIconPosition"], (result) => {
        resolve(result.floatingIconPosition || null);
      });
    });
  };

export const saveFloatingIconPosition = (
  position: FloatingIconPosition
): Promise<void> => {
  return new Promise((resolve) => {
    chrome.storage.local.set({ floatingIconPosition: position }, () => {
      resolve();
    });
  });
};
