/**
 * Header builder for API requests
 * Handles token injection and common headers
 */

import { getAccessToken } from "@/shared/utils/storage.utils";
import { getOrCreateRandomId } from "@/shared/utils/storage.utils";

export interface HeaderBuilderOptions {
  customHeaders?: Record<string, string>;
  isPublic?: boolean;
}

/**
 * Build headers for API request with token and common headers
 */
export const buildHeaders = async (
  options: HeaderBuilderOptions = {},
): Promise<Record<string, string>> => {
  const { customHeaders = {}, isPublic = false } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "client-type": "PI_LENS_WEB",
    "client-version": process.env.PUBLIC_APP_VERSION as string,
    ...customHeaders,
  };

  // Add random ID
  const randomId = await getOrCreateRandomId();
  headers.randomid = randomId;

  // Add auth token for private endpoints
  if (!isPublic) {
    const token = await getAccessToken();
    if (token) {
      // getAccessToken() already returns the token string from TOKEN_CONTEXT
      // Use it directly as Bearer token
      headers.Authorization = `Bearer ${token}`;
    }
  }

  return headers;
};
