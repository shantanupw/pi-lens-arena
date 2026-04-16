/**
 * Web page ↔ extension content script bridge over window.postMessage.
 * All payloads must include `source` to avoid spoofing and accidental loops.
 */

export const PI_LENS_MESSAGE_SOURCE = {
  WEB: "pi_lens_web",
  EXTENSION: "pi_lens_extension",
} as const;

export type PiLensMessageSource =
  (typeof PI_LENS_MESSAGE_SOURCE)[keyof typeof PI_LENS_MESSAGE_SOURCE];

/** Outbound from the Pi Lens web app toward the injected content script */
export const PI_LENS_WEB_TO_EXTENSION_TYPES = {
  EXTENSION_PING: "PI_LENS_EXTENSION_PING",
  LOGOUT_REQUEST: "PI_LENS_LOGOUT_REQUEST",
  SYNC_REQUEST: "PI_LENS_SYNC_REQUEST",
  VIDEO_ACTIVITY_FROM_HISTORY: "PI_LENS_VIDEO_ACTIVITY_FROM_HISTORY",
  DEEP_LINK: "PI_LENS_DEEP_LINK",
} as const;

/** Injected script → same-origin page */
export const PI_LENS_EXTENSION_TO_WEB_TYPES = {
  EXTENSION_PING_RESPONSE: "PI_LENS_EXTENSION_PING_RESPONSE",
  AUTH_SYNC: "PI_LENS_AUTH_SYNC",
  LOGOUT_COMPLETE: "PI_LENS_LOGOUT_COMPLETE",
  AUTH_SYNC_COMPLETE: "PI_LENS_AUTH_SYNC_COMPLETE",
} as const;

const webToExtensionTypeSet = new Set<string>(
  Object.values(PI_LENS_WEB_TO_EXTENSION_TYPES),
);

const extensionToWebTypeSet = new Set<string>(
  Object.values(PI_LENS_EXTENSION_TO_WEB_TYPES),
);

export function parseAllowedOriginsFromEnv(raw: string | undefined): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

export function isPiLensAllowedOrigin(
  origin: string,
  allowlist: string[],
): boolean {
  return allowlist.includes(origin);
}

/**
 * Same top-level window only (not child iframes posting into the page).
 */
export function isSameWindowMessage(event: MessageEvent): boolean {
  return event.source === window;
}

export function isValidWebToExtensionMessage(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (d.source !== PI_LENS_MESSAGE_SOURCE.WEB) return false;
  if (typeof d.type !== "string") return false;
  return webToExtensionTypeSet.has(d.type);
}

export function isValidExtensionToWebMessage(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (d.source !== PI_LENS_MESSAGE_SOURCE.EXTENSION) return false;
  if (typeof d.type !== "string") return false;
  return extensionToWebTypeSet.has(d.type);
}

export function postWebToExtensionBridge(
  message: {
    type: (typeof PI_LENS_WEB_TO_EXTENSION_TYPES)[keyof typeof PI_LENS_WEB_TO_EXTENSION_TYPES];
    payload?: unknown;
  },
  targetOrigin: string,
): void {
  window.postMessage(
    {
      source: PI_LENS_MESSAGE_SOURCE.WEB,
      type: message.type,
      ...(message.payload !== undefined ? { payload: message.payload } : {}),
    },
    targetOrigin,
  );
}

export function postExtensionToWebBridge(
  message: {
    type: (typeof PI_LENS_EXTENSION_TO_WEB_TYPES)[keyof typeof PI_LENS_EXTENSION_TO_WEB_TYPES];
    payload?: unknown;
  },
  targetOrigin: string,
): void {
  window.postMessage(
    {
      source: PI_LENS_MESSAGE_SOURCE.EXTENSION,
      type: message.type,
      ...(message.payload !== undefined ? { payload: message.payload } : {}),
    },
    targetOrigin,
  );
}

/**
 * After the website saves auth to localStorage, the content script must copy it
 * into chrome.storage. Same-tab writes do not fire `window.storage` events, so
 * auth-sync would otherwise only pick this up on the periodic check (~2s).
 * No-op in extension UI contexts where chrome.storage is used directly.
 */
export function notifyExtensionToSyncAuthFromWebPage(): void {
  if (typeof window === "undefined") return;
  if (typeof chrome !== "undefined" && chrome.storage?.local) return;
  postWebToExtensionBridge(
    { type: PI_LENS_WEB_TO_EXTENSION_TYPES.SYNC_REQUEST },
    window.location.origin,
  );
}
