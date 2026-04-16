// Token management logic for background service worker
import { getTokenFromStorage, getUserDetailsFromStorage } from "./storage";

/**
 * Check if token exists and get user details from storage
 * Using storage instead of API as /v1/users/self is deprecated
 */
export const checkTokenAndFetchUserDetails = async () => {
  const existingToken = await getTokenFromStorage();

  if (existingToken) {
    console.log(
      "checkTokenAndFetchUserDetails: Token already exists in storage, getting user from storage..."
    );
    try {
      // Using storage instead of API as /v1/users/self is deprecated
      const userDetails = await getUserDetailsFromStorage();
      console.log(
        "checkTokenAndFetchUserDetails: userDetails from storage",
        userDetails
      );

      if (!userDetails) {
        console.log("[TokenManager] ⚠️ No user details found in storage");
        return false;
      }

      // Validate that we have user details with id field (not user config)
      if (userDetails && typeof userDetails === "object") {
        const hasId = !!(userDetails as any).id;
        const isConfig = !!(userDetails as any).is_enabled !== undefined;

        if (isConfig && !hasId) {
          console.error(
            "[TokenManager] ❌ Received user-config instead of user details, skipping storage"
          );
          return false;
        }
      }

      // User details already in storage, no need to set again
      // Just return true to indicate user details are available
      return true;
    } catch (error) {
      console.error(
        "checkTokenAndFetchUserDetails: Error getting user details from storage:",
        error
      );
      return false;
    }
  }

  return false;
};

/**
 * Initialize token management - checks existing token in storage
 * Auth synchronization from page to extension is handled by content/auth-sync.ts
 */
export const initializeTokenManagement = async () => {
  console.log("initializeTokenManagement: Starting...");

  const hasToken = await checkTokenAndFetchUserDetails();

  if (hasToken) {
    console.log("initializeTokenManagement: Token and user details found in storage");
  } else {
    console.log("initializeTokenManagement: No token found in storage. Auth sync will be handled by content/auth-sync.ts");
  }
};
