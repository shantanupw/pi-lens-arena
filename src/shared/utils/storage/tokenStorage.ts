/**
 * Token storage operations
 * Handles token context management for authentication
 */

import { TokenContext, StorageKeysTypes } from "@/shared/types/auth.types";
import { setStorageItem } from "./baseStorage";

/**
 * Safely parse TOKEN_CONTEXT from string or object
 * Ensures we extract the actual token value, not the string "token"
 */
const safeParseTokenContext = (
  value: string | object | undefined | null,
): TokenContext | null => {
  if (!value) return null;

  // If already an object, use it directly
  // Note: typeof null === "object" in JavaScript, so we need to check for null
  if (typeof value === "object" && value !== null && "token" in value) {
    const context = value as TokenContext;
    // Validate that token is not just the string "token"
    if (
      context.token &&
      context.token !== "token" &&
      typeof context.token === "string"
    ) {
      return context;
    }
    return null;
  }

  // If string, try to parse
  if (typeof value === "string") {
    // If it's just the string "token", ignore it
    if (value === "token" || value.trim() === "token") {
      return null;
    }

    try {
      const parsed = JSON.parse(value) as TokenContext;
      if (parsed && typeof parsed === "object" && "token" in parsed) {
        // Validate that token is not just the string "token"
        if (
          parsed.token &&
          parsed.token !== "token" &&
          typeof parsed.token === "string"
        ) {
          return parsed;
        }
      }
    } catch {
      // Not valid JSON, ignore
    }
  }

  return null;
};

/**
 * Set token context in storage (single source of truth: TOKEN_CONTEXT)
 * Validates that token is not the literal string "token"
 */
export const setTokenContext = async (context: TokenContext): Promise<void> => {
  // Validate that token is not the literal string "token"
  if (
    !context.token ||
    context.token === "token" ||
    typeof context.token !== "string" ||
    context.token.length === 0
  ) {
    console.error(
      "setTokenContext: Invalid token provided. Token cannot be empty or the literal string 'token'",
    );
    return;
  }

  try {
    const serialized = JSON.stringify(context);
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      await chrome.storage.local.set({ TOKEN_CONTEXT: serialized });
    } else {
      localStorage.setItem("TOKEN_CONTEXT", serialized);
    }
  } catch (error) {
    console.error("Error setting TOKEN_CONTEXT:", error);
  }

  // Maintain backward-compatible individual keys
  await setStorageItem(StorageKeysTypes.TOKEN, context.token);
  await setStorageItem(StorageKeysTypes.REFRESH_TOKEN, context.refresh_token);
  if (context.randomId) {
    await setStorageItem(StorageKeysTypes.RANDOM_ID, context.randomId);
  }
};

/**
 * Unified function to get token from storage
 * Handles both chrome.storage.local and localStorage
 * Works in all contexts: background, content, sidepanel
 *
 * @param returnTokenOnly - If true, returns only the token string. If false, returns full TokenContext
 * @returns TokenContext | string | null based on returnTokenOnly parameter
 */
export const getTokenFromStorage = async (
  returnTokenOnly: boolean = false,
): Promise<TokenContext | string | null> => {
  return new Promise((resolve) => {
    // Try chrome.storage.local first (for extension context)
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get("TOKEN_CONTEXT", (result) => {
        const raw = result.TOKEN_CONTEXT;
        const parsed = safeParseTokenContext(raw);

        if (returnTokenOnly) {
          const token = parsed?.token;
          // Ensure we don't return the literal string "token"
          if (
            token &&
            token !== "token" &&
            typeof token === "string" &&
            token.length > 0
          ) {
            resolve(token);
          } else {
            resolve(null);
          }
        } else {
          resolve(parsed);
        }
      });
    } else {
      // Fallback to localStorage (for new window context)
      try {
        const token = localStorage.getItem("TOKEN_CONTEXT");
        const parsed = safeParseTokenContext(token);

        if (returnTokenOnly) {
          const extractedToken = parsed?.token;
          // Ensure we don't return the literal string "token"
          if (
            extractedToken &&
            extractedToken !== "token" &&
            typeof extractedToken === "string" &&
            extractedToken.length > 0
          ) {
            resolve(extractedToken);
          } else {
            resolve(null);
          }
        } else {
          resolve(parsed);
        }
      } catch {
        resolve(null);
      }
    }
  });
};

/**
 * Get TOKEN_CONTEXT from chrome.storage.local or localStorage
 * Checks both extension storage and localStorage
 * @deprecated Use getTokenFromStorage() instead
 */
export const getTokenContextFromStorage =
  async (): Promise<TokenContext | null> => {
    const result = await getTokenFromStorage(false);
    return result as TokenContext | null;
  };

/**
 * Get access token
 * ONLY uses TOKEN_CONTEXT - no legacy fallbacks
 * Validates that token is not the literal string "token"
 */
export const getAccessToken = async (): Promise<string | null> => {
  const context = await getTokenContextFromStorage();
  const token = context?.token;

  // Ensure we don't return the literal string "token"
  if (
    token &&
    token !== "token" &&
    typeof token === "string" &&
    token.length > 0
  ) {
    return token;
  }

  return null;
};

/**
 * Get refresh token
 * ONLY uses TOKEN_CONTEXT - no legacy fallbacks
 * Validates that refresh_token is not the literal string "refresh_token"
 */
export const getRefreshToken = async (): Promise<string | null> => {
  const context = await getTokenContextFromStorage();
  const refreshToken = context?.refresh_token;

  // Ensure we don't return the literal string "refresh_token"
  if (
    refreshToken &&
    refreshToken !== "refresh_token" &&
    typeof refreshToken === "string" &&
    refreshToken.length > 0
  ) {
    return refreshToken;
  }

  return null;
};
