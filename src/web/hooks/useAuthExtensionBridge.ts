import { useEffect } from "react";
import {
  isSameWindowMessage,
  isValidExtensionToWebMessage,
  PI_LENS_EXTENSION_TO_WEB_TYPES,
  PI_LENS_MESSAGE_SOURCE,
} from "@/shared/messaging/web-extension-protocol";
import { useAuthStore } from "@/web/stores/authStore";

/**
 * Single window.postMessage listener for extension → web auth-related events.
 * Mount once under the web app router (see App.tsx).
 */
export function useAuthExtensionBridge(): void {
  const hydrateFromStorage = useAuthStore((s) => s.hydrateFromStorage);
  const clearSession = useAuthStore((s) => s.clearSession);

  useEffect(() => {
    void hydrateFromStorage();

    const onMessage = (event: MessageEvent) => {
      if (!isSameWindowMessage(event)) return;
      if (event.origin !== window.location.origin) return;

      const data = event.data;
      if (data?.source !== PI_LENS_MESSAGE_SOURCE.EXTENSION) return;
      if (!isValidExtensionToWebMessage(data)) return;

      if (data.type === PI_LENS_EXTENSION_TO_WEB_TYPES.AUTH_SYNC) {
        window.setTimeout(() => {
          void hydrateFromStorage();
        }, 100);
        return;
      }

      if (data.type === PI_LENS_EXTENSION_TO_WEB_TYPES.LOGOUT_COMPLETE) {
        clearSession();
        void hydrateFromStorage();
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [hydrateFromStorage, clearSession]);
}
