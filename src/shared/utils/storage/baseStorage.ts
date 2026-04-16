/**
 * Base storage operations
 * Handles both localStorage and chrome.storage for browser extension
 */

const isExtensionContext = typeof chrome !== "undefined" && chrome.storage;

/**
 * Generate UUID for random ID
 */
export const generateUUID = (): string => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Get item from storage
 */
export const getStorageItem = async <T = any>(
  key: string
): Promise<T | null> => {
  try {
    if (isExtensionContext) {
      const result = await chrome.storage.local.get(key);
      return result[key] ? JSON.parse(result[key]) : null;
    } else {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    }
  } catch (error) {
    console.error(`Error getting storage item ${key}:`, error);
    return null;
  }
};

/**
 * Set item in storage
 */
export const setStorageItem = async <T = any>(
  key: string,
  value: T
): Promise<void> => {
  try {
    const serialized = JSON.stringify(value);
    if (isExtensionContext) {
      await chrome.storage.local.set({ [key]: serialized });
    } else {
      localStorage.setItem(key, serialized);
    }
  } catch (error) {
    console.error(`Error setting storage item ${key}:`, error);
  }
};

/**
 * Remove item from storage
 */
export const removeStorageItem = async (key: string): Promise<void> => {
  try {
    if (isExtensionContext) {
      await chrome.storage.local.remove(key);
    } else {
      localStorage.removeItem(key);
    }
  } catch (error) {
    console.error(`Error removing storage item ${key}:`, error);
  }
};

/**
 * Clear all storage items
 */
export const clearStorage = async (): Promise<void> => {
  try {
    if (isExtensionContext) {
      await chrome.storage.local.clear();
    } else {
      localStorage.clear();
    }
  } catch (error) {
    console.error("Error clearing storage:", error);
  }
};

