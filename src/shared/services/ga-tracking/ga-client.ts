import { messaging } from "@/shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants/sidepanelEnums";
import { getUser } from "@/shared/utils/storage/userStorage";
import { getDeviceId } from "@/shared/utils/storage/idStorage";
import { GAEventName } from "./constants";
import { sendGa4Event } from "./ga-tracking.service";

/**
 * Track GA event from client side (content script or web page)
 * Automatically handles:
 * - Environment detection (Extension vs Web)
 * - User ID / Pseudo ID injection
 * - Device ID injection
 */
export const trackGaEvent = async (
  eventName: GAEventName | string,
  payload: Record<string, any> = {},
): Promise<void> => {
  try {
    // 1. Get User and Device Details
    const user = await getUser();
    const deviceId = await getDeviceId();

    // 2. Construct Common Payload
    // Service Worker has no window/document - use fallbacks to avoid ReferenceError
    const dl =
      typeof window !== "undefined" ? window.location?.href ?? "" : "";
    const dt =
      typeof document !== "undefined" ? document.title ?? "" : "";

    const commonParams: Record<string, any> = {
      // Standard GA4 Protocol Params
      cid: await getDeviceId(), // Use deviceId as CID for consistency across extension/web
      dl,
      dt,

      // App version
      appVersion: process.env.PUBLIC_APP_VERSION,

      // User params
      // If user is logged in, use user._id as user_id
      ...(user?._id ? { user_id: user._id } : { pseudoId: deviceId }),
    };

    // 3. Merge with provided payload
    const finalParams = {
      ...commonParams,
      ...payload,
    };

    console.log(`[GA Client] Tracking event: ${eventName}`, finalParams);

    // 4. Send to GA (Environment Detection)
    const isExtension =
      typeof chrome !== "undefined" &&
      typeof chrome.runtime !== "undefined" &&
      !!chrome.runtime.id;

    const isBackground =
      typeof window === "undefined" &&
      typeof self !== "undefined";

    if (isExtension && isBackground) {
      // Already in background (e.g. socket-analytics) - call directly
      // Avoids "No response from background script" when messaging to self
      await sendGa4Event(eventName, finalParams);
    } else if (isExtension) {
      // Content script or sidepanel - send to background
      await messaging.sendToBackground(MessageAction.TRACK_GA_EVENT, {
        eventName,
        params: finalParams,
      });
    } else {
      // Web Context: Call service directly (uses fetch)
      await sendGa4Event(eventName, finalParams);
    }
  } catch (error) {
    console.error("[GA Client] Error tracking event:", error);
  }
};
