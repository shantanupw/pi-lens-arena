/**
 * Unified API Client
 * Handles all HTTP requests with token management, retry logic, and error handling
 */

import { API_BASE_URL } from "@/shared/constants/api.constants";
import { retryWithBackoff, is409Error } from "@/shared/lib/utils/retry.lib";
import { buildHeaders } from "./header-builder";
import {
  startTokenRefresh,
  isTokenRefreshing,
  getRefreshPromise,
} from "./token-manager";
import { requestQueue } from "./request-queue";
import { clearAuthData } from "@/shared/utils/storage.utils";
import { ApiRequestOptions, ApiError, QueuedRequest } from "./types";

/**
 * Custom error class for API errors
 */
export class ApiClientError extends Error implements ApiError {
  status?: number;
  statusText?: string;
  responseText?: string;

  constructor(
    status: number,
    statusText: string,
    responseText: string,
    message?: string,
  ) {
    super(message || `API Error: ${status} ${statusText}`);
    this.name = "ApiClientError";
    this.status = status;
    this.statusText = statusText;
    this.responseText = responseText;
  }
}

/**
 * Construct full URL from path and base URL
 */
const constructFullUrl = (path: string, baseUrl?: string): string => {
  if (path.startsWith("http")) {
    return path;
  }

  const base = baseUrl || API_BASE_URL;
  const cleanBase = base?.endsWith("/") ? base?.slice(0, -1) : base;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  return `${cleanBase}${cleanPath}`;
};

/**
 * Process queued requests after successful token refresh
 */
const processQueuedRequests = async (): Promise<void> => {
  const queue = requestQueue.dequeueAll();
  for (const queuedRequest of queue) {
    try {
      // Parse body if it exists
      let body: unknown = undefined;
      if (queuedRequest.options.body) {
        try {
          body = JSON.parse(queuedRequest.options.body as string);
        } catch {
          body = queuedRequest.options.body;
        }
      }

      // Determine method from options
      const method = (queuedRequest.options.method || "GET") as
        | "GET"
        | "POST"
        | "PUT"
        | "PATCH"
        | "DELETE";

      // Recreate the request with new token (skip auth retry to avoid loop)
      const result = await makeRequest(queuedRequest.endpoint, method, {
        body,
        isPublic: queuedRequest.isPublic,
        skipAuthRetry: true,
      });
      queuedRequest.resolve(result);
    } catch (error) {
      queuedRequest.reject(error);
    }
  }
};

/**
 * Handle 401 Unauthorized - token refresh logic
 */
const handle401Error = async <T>(
  path: string,
  method: string,
  options: ApiRequestOptions & { body?: unknown },
  isPublic: boolean,
): Promise<T> => {
  // If already refreshing, queue this request
  if (isTokenRefreshing()) {
    const refreshPromise = getRefreshPromise();
    if (refreshPromise) {
      return new Promise((resolve, reject) => {
        requestQueue.enqueue({
          resolve,
          reject,
          endpoint: path,
          options: {
            method,
            headers: {},
            body: options.body ? JSON.stringify(options.body) : undefined,
          },
          isPublic,
        });
      });
    }
  }

  // Start token refresh
  try {
    const refreshSucceeded = await startTokenRefresh();

    if (refreshSucceeded) {
      // Process queued requests
      await processQueuedRequests();

      // Retry the original request with new token
      return makeRequest<T>(path, method as any, {
        ...options,
        skipAuthRetry: true,
      });
    } else {
      // Refresh failed, logout user
      console.log("🚪 Token refresh failed, logging out user...");
      await clearAuthData();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:session-expired"));
      }
      requestQueue.clear(new Error("Session expired. Please login again."));
      throw new Error("Session expired. Please login again.");
    }
  } catch (error: any) {
    // Refresh failed, logout user
    await clearAuthData();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("auth:session-expired"));
    }
    requestQueue.clear(error);
    throw new Error("Session expired. Please login again.");
  }
};

/**
 * Make API request with error handling
 */
const makeRequest = async <T = unknown>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  options: ApiRequestOptions & { body?: unknown } = {},
): Promise<T> => {
  const {
    body,
    customHeaders = {},
    errorMessage,
    baseUrl,
    isPublic = false,
    skipAuthRetry = false,
  } = options;

  const headers = await buildHeaders({ customHeaders, isPublic });
  const fullUrl = constructFullUrl(path, baseUrl);

  const fetchOptions: RequestInit = {
    method,
    headers,
  };

  if (body && method !== "GET") {
    fetchOptions.body = JSON.stringify(body);
  } else if (method === "DELETE" && !body) {
    delete (headers as any)["Content-Type"];
  }

  const response = await fetch(fullUrl, fetchOptions);

  // Parse response body
  const responseText = await response.text();
  let responseData: any;
  try {
    responseData = responseText ? JSON.parse(responseText) : {};
  } catch {
    responseData = {};
  }

  if (!response.ok) {
    // Handle 401 Unauthorized for private endpoints
    if (
      response.status === 401 &&
      !isPublic &&
      !skipAuthRetry &&
      !path.includes("/refresh-token")
    ) {
      return handle401Error(path, method, options, isPublic);
    }

    const error = new ApiClientError(
      response.status,
      response.statusText,
      responseText,
      errorMessage ||
        responseData?.error?.message ||
        responseData?.message ||
        `API Error: ${response.status} ${response.statusText}`,
    );

    throw error;
  }

  return responseData as T;
};

/**
 * Unified API Client Class
 */
class ApiClient {
  /**
   * GET request with 409 retry logic
   */
  get<T = unknown>(path: string, options?: ApiRequestOptions): Promise<T> {
    return retryWithBackoff(() => makeRequest<T>(path, "GET", options), {
      maxRetries: 3,
      initialDelay: 1000,
      maxDelay: 5000,
      shouldRetry: (error) => is409Error(error),
      onRetry: (attempt, error) => {
        console.log("[ApiClient] 🔄 Retrying API request after 409 error", {
          attempt,
          path,
          status: (error as ApiError)?.status || "unknown",
        });
      },
    });
  }

  /**
   * POST request
   */
  post<T = unknown>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return makeRequest<T>(path, "POST", { ...options, body });
  }

  /**
   * PUT request
   */
  put<T = unknown>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return makeRequest<T>(path, "PUT", { ...options, body });
  }

  /**
   * PATCH request
   */
  patch<T = unknown>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return makeRequest<T>(path, "PATCH", { ...options, body });
  }

  /**
   * DELETE request
   */
  delete<T = unknown>(path: string, options?: ApiRequestOptions): Promise<T> {
    return makeRequest<T>(path, "DELETE", options);
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
