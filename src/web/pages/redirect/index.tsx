import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useExtensionDetection } from "@/shared/hooks/useExtensionDetection";
import {
  CHROME_WEB_STORE_URL,
  DEEP_LINK_CONSTANTS,
} from "@/shared/constants/links.constants";
import {
  PI_LENS_WEB_TO_EXTENSION_TYPES,
  postWebToExtensionBridge,
} from "@/shared/messaging/web-extension-protocol";
import piLensLogo from "@icons/Logo.svg";

/**
 * DeepLinkRedirect page — entry point for AppsFlyer / OneLink campaign URLs.
 *
 * Expected URL format:
 *   baseUrl/redirect?video_id=<id>&redirection_type=<resources|pyq|quiz>&utm_source=<xyz>
 *
 * Flow:
 *   1. If video_id is missing → fallback to /landing
 *   2. While checking extension → show branded loading screen
 *   3. Extension installed →
 *        a. postMessage to content script (auth-sync) which relays to background
 *        b. redirect to YouTube video
 *   4. Extension NOT installed →
 *        a. persist current redirect URL in localStorage (safety net for post-install)
 *        b. redirect to Chrome Web Store
 */
const DeepLinkRedirect = () => {
  const [searchParams] = useSearchParams();
  const videoId = searchParams.get("video_id");
  const redirectionType = searchParams.get("redirection_type"); // optional
  const { isExtensionInstalled, isChecking } = useExtensionDetection();
  const [hasRedirected, setHasRedirected] = useState(false);

  useEffect(() => {
    // Wait until extension check completes and we have a videoId
    if (isChecking || !videoId || hasRedirected) return;

    setHasRedirected(true);

    if (isExtensionInstalled) {
      // Notify the content script (auth-sync.ts) so it can relay to the background
      postWebToExtensionBridge(
        {
          type: PI_LENS_WEB_TO_EXTENSION_TYPES.DEEP_LINK,
          payload: {
            videoId,
            redirectionType: redirectionType || undefined,
          },
        },
        window.location.origin,
      );

      // Delay to allow the content script to relay the message to the
      // background and write PENDING_DEEP_LINK to storage before we navigate
      setTimeout(() => {
        window.location.href = `https://www.youtube.com/watch?v=${videoId}`;
      }, 500);
    } else {
      // Store the full redirect URL so post-install we can resume the flow
      try {
        localStorage.setItem(
          DEEP_LINK_CONSTANTS.PENDING_DEEP_LINK_URL_KEY,
          JSON.stringify({
            url: `${window.location.pathname}${window.location.search}`,
            timestamp: Date.now(),
          }),
        );
      } catch {
        // localStorage might be unavailable — ignore
      }

      // Redirect to Chrome Web Store
      window.location.href = CHROME_WEB_STORE_URL;
    }
  }, [isChecking, isExtensionInstalled, videoId, redirectionType, hasRedirected]);

  // No video_id → fallback to landing
  if (!videoId) {
    return <Navigate to="/landing" replace />;
  }

  // Loading / redirecting state
  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-4">
        <img
          src={piLensLogo}
          alt="Pi Lens"
          className="h-20 w-20 animate-pulse"
        />
        <p className="text-base text-white/70">Redirecting…</p>
      </div>
    </div>
  );
};

export default DeepLinkRedirect;
