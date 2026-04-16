/**
 * Token manager for handling token refresh and storage
 */

import {
  getAccessToken,
  getRefreshToken,
  setTokenContext,
  getOrCreateRandomId,
} from "@/shared/utils/storage.utils";
import { notifyExtensionToSyncAuthFromWebPage } from "@/shared/messaging/web-extension-protocol";
import {
  API_BASE_URL,
  API_URLS,
  AUTH_CONFIG,
} from "@/shared/constants/api.constants";
import { requestQueue } from "./request-queue";

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

/**
 * Reset refresh state
 */
export const resetRefreshState = (): void => {
  isRefreshing = false;
  refreshPromise = null;
  requestQueue.setProcessing(false);
};

/**
 * Check if token is currently being refreshed
 */
export const isTokenRefreshing = (): boolean => {
  return isRefreshing;
};

/**
 * Get current refresh promise
 */
export const getRefreshPromise = (): Promise<boolean> | null => {
  return refreshPromise;
};

/**
 * Perform token refresh
 */
export const performTokenRefresh = async (): Promise<boolean> => {
  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      console.error("No refresh token available");
      return false;
    }

    const data = {
      client_id: AUTH_CONFIG.clientId,
      client_secret: AUTH_CONFIG.clientSecret,
      refresh_token: refreshToken,
    };

    console.log("🔄 Attempting token refresh...");

    const url = `${API_BASE_URL}${API_URLS.refreshToken}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "client-type": "PI_LENS_WEB",
      },
      body: JSON.stringify(data),
    });

    const responseData = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("❌ Token refresh failed:", responseData);
      return false;
    }

    if (responseData.data) {
      const randomId = await getOrCreateRandomId();
      await setTokenContext({
        token: responseData.data.access_token,
        refresh_token: responseData.data.refresh_token,
        expires_in: responseData.data.expires_in,
        randomId: randomId,
      });
      notifyExtensionToSyncAuthFromWebPage();
      console.log("✅ Token refresh successful");
      return true;
    }

    return false;
  } catch (error) {
    console.error("❌ Token refresh error:", error);
    return false;
  }
};

/**
 * Start token refresh process
 */
export const startTokenRefresh = (): Promise<boolean> => {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  requestQueue.setProcessing(true);
  refreshPromise = performTokenRefresh();

  refreshPromise.finally(() => {
    resetRefreshState();
  });

  return refreshPromise;
};
