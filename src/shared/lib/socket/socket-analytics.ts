import { trackGaEvent } from "../../services/ga-tracking/ga-client";
import { GAEventName } from "../../services/ga-tracking/constants";
import type { PiLensSocketEventParams } from "../../services/ga-tracking/types";

/**
 * Socket Event Types for GA Tracking
 */
export enum SocketEventType {
  CONNECTING = "socket_connecting",
  CONNECTED = "socket_connected",
  DISCONNECTED = "socket_disconnected",
  RECONNECTING = "socket_reconnecting",
  CLOSED = "socket_closed",
  FAILED = "socket_failed",
}

const FAILURE_REASON_MAX_LENGTH = 200;

function truncateFailureReason(value: string): string {
  return value.length > FAILURE_REASON_MAX_LENGTH
    ? value.slice(0, FAILURE_REASON_MAX_LENGTH)
    : value;
}

function safeStringifyError(value: unknown): string | undefined {
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

function sanitizeSocketUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    const safeValue = String(rawUrl ?? "").trim();
    if (!safeValue) {
      return "";
    }

    return safeValue.split(/[?#]/)[0];
  }
}

function extractFailureReason(error: unknown): string | undefined {
  if (!error) {
    return undefined;
  }

  if (error instanceof Error) {
    const message = error.message?.trim();
    if (message) {
      return truncateFailureReason(message);
    }

    const name = error.name?.trim();
    if (name) {
      return truncateFailureReason(name);
    }
  }

  if (typeof error === "string") {
    return truncateFailureReason(error);
  }

  let stringified: string | undefined;
  try {
    stringified = String(error);
  } catch {
    stringified = undefined;
  }

  if (stringified && stringified !== "[object Object]") {
    return truncateFailureReason(stringified);
  }

  const jsonValue = safeStringifyError(error);
  return jsonValue ? truncateFailureReason(jsonValue) : undefined;
}

/**
 * Get user ID from chrome storage
 */
async function getUserIdFromStorage(): Promise<string | null> {
  try {
    if (typeof chrome === "undefined" || !chrome?.storage?.local) {
      console.warn("[Socket Analytics] Chrome storage not available");
      return null;
    }

    // Background stores user under "user" key (lowercase)
    const result = await chrome.storage.local.get(["user", "USER"]);
    const userDetails = result.user || result.USER;

    if (!userDetails) {
      return null;
    }

    const userId = userDetails?.id || userDetails?._id || null;
    return userId;
  } catch (error) {
    console.error("[Socket Analytics] Failed to get user ID:", error);
    return null;
  }
}

/**
 * Track socket event to Google Analytics
 *
 * @param event - Socket event type (connecting, connected, disconnected, etc.)
 * @param url - Socket server URL
 * @param error - Optional error object or message for failure tracking
 * @param userIdOverride - Optional user ID from connection context (avoids storage lookup)
 */
export async function trackSocketEvent(
  event: SocketEventType,
  url: string,
  error?: unknown,
  userIdOverride?: string | null,
): Promise<void> {
  try {
    const userid =
      userIdOverride ?? (await getUserIdFromStorage());

    if (!userid) {
      console.warn(
        "[Socket Analytics] Cannot track event - user ID not available",
      );
      return;
    }

    const params: PiLensSocketEventParams = {
      event,
      url: sanitizeSocketUrl(url),
      userid,
    };

    // Add failure reason if error exists
    if (error) {
      const failureReason = extractFailureReason(error);
      if (failureReason) {
        params.failureReason = failureReason;
      }
    }

    await trackGaEvent(GAEventName.PI_LENS_SOCKET_EVENT, params);
  } catch (trackError) {
    // Silently fail - don't let tracking errors disrupt socket functionality
    console.error(
      "[Socket Analytics] Failed to track socket event:",
      trackError,
    );
  }
}
