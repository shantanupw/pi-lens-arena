/**
 * Re-export getTokenFromStorage from shared utils
 * This function handles both chrome.storage and localStorage
 */
import { getTokenFromStorage as getTokenFromStorageShared } from "@/shared/utils/storage.utils";

export const getTokenFromStorage = (): Promise<string | null> => {
  return getTokenFromStorageShared(true) as Promise<string | null>;
};

/**
 * Set TOKEN_CONTEXT in chrome.storage.local
 */
export const setTokenInStorage = (token: string): Promise<void> => {
  return new Promise((resolve) => {
    // Ensure we always store a JSON object (with at least `token`)
    let valueToStore = token;
    try {
      const parsed = JSON.parse(token);
      // If already JSON object, keep as-is
      valueToStore = JSON.stringify(parsed);
    } catch {
      // Not JSON, wrap into an object
      valueToStore = JSON.stringify({ token });
    }

    chrome.storage.local.set({ TOKEN_CONTEXT: valueToStore }, () => resolve());
  });
};

/**
 * Get user details from chrome.storage.local
 * Single source of truth for how we read & normalize the stored user object.
 */
export const getUserDetailsFromStorage = (): Promise<any | null> => {
  return new Promise((resolve) => {
    // Storage key is "user" (as shown in chrome.storage.local)
    chrome.storage.local.get("user", (result) => {
      const userData = result.user;

      if (!userData) {
        console.log("[Storage] ❌ No user found in storage");
        resolve(null);
        return;
      }

      let userDetails: any;

      // Parse if it's a string, otherwise use as-is
      if (typeof userData === "string") {
        try {
          userDetails = JSON.parse(userData);
        } catch (e) {
          console.error("[Storage] ❌ Failed to parse user data:", e);
          resolve(null);
          return;
        }
      } else {
        userDetails = userData;
      }

      // If API response structure is stored, extract the actual user object
      // API response: { success: true, statusCode: 200, data: {...}, from: "..." }
      // User object should be: { id: "...", status: "Active", ... }
      if (userDetails?.success && userDetails?.data) {
        // It's an API response wrapper, extract the data
        console.log(
          "[Storage] ⚠️ Found API response structure, extracting data field"
        );
        userDetails = userDetails.data;
      }

      // Ensure we have the actual user object with id/_id field
      if (
        userDetails &&
        typeof userDetails === "object" &&
        (userDetails.id || userDetails._id)
      ) {
        const normalized = {
          ...userDetails,
          id: userDetails.id || userDetails._id,
        };
        console.log("[Storage] ✅ Using user from storage:", {
          id: normalized.id,
          username: normalized.username,
        });
        resolve(normalized);
      } else {
        console.error("[Storage] ❌ Invalid user data structure:", userDetails);
        resolve(null);
      }
    });
  });
};

/**
 * Convenience helper: get just the userId from storage.
 * This ensures everyone derives userId in a consistent way.
 */
export const getUserIdFromStorage = async (): Promise<string | null> => {
  const userDetails = await getUserDetailsFromStorage();
  if (!userDetails) {
    return null;
  }

  const userId = (userDetails as any)?.id || (userDetails as any)?._id || null;

  if (!userId) {
    console.error(
      "[Storage] ❌ User ID not found in user details:",
      userDetails
    );
    return null;
  }

  return userId;
};

/**
 * Set user details in chrome.storage.local
 */
export const setUserDetailsInStorage = (
  userDetails: unknown
): Promise<void> => {
  return new Promise((resolve) => {
    // Store as "user" key (matching the actual storage structure)
    // Store as JSON string if it's an object
    let valueToStore = userDetails;
    if (typeof userDetails === "object" && userDetails !== null) {
      valueToStore = JSON.stringify(userDetails);
    }

    chrome.storage.local.set({ user: valueToStore }, () => {
      console.log("[Storage] ✅ User details stored in storage");
      resolve();
    });
  });
};

export type SidepanelStateSnapshot = {
  tabId: number | null;
  isOpen: boolean;
};

/**
 * In-memory mirror of SIDEPANEL_STATE so the background can choose open vs toggle-close
 * without awaiting storage before chrome.sidePanel.open() (user-gesture chain).
 */
let sidepanelStateMemory: SidepanelStateSnapshot = {
  tabId: null,
  isOpen: false,
};

export const peekSidepanelState = (): SidepanelStateSnapshot => ({
  ...sidepanelStateMemory,
});

/**
 * Get sidepanel state (which tab has sidepanel open)
 */
export const getSidepanelState = (): Promise<SidepanelStateSnapshot> => {
  return new Promise((resolve) => {
    chrome.storage.local.get("SIDEPANEL_STATE", (result) => {
      const state =
        result.SIDEPANEL_STATE || ({ tabId: null, isOpen: false } as const);
      sidepanelStateMemory = { ...state };
      resolve(state);
    });
  });
};

/**
 * Set sidepanel state (track which tab has sidepanel open)
 */
export const setSidepanelState = (
  tabId: number | null,
  isOpen: boolean
): Promise<void> => {
  sidepanelStateMemory = { tabId, isOpen };
  return new Promise((resolve) => {
    chrome.storage.local.set({ SIDEPANEL_STATE: { tabId, isOpen } }, () => {
      resolve();
    });
  });
};
