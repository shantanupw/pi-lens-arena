import { UnleashSDK } from "@pw-tech/unleash/react";

import { getUnleashSdkEnv } from "./unleash.config";

/**
 * Refreshes global @pw-tech/unleash SDK context (Bearer token for experiment/analytics calls).
 * Safe to call when the token rotates — `initialise` overwrites `sdkContext`.
 */
export function initializeUnleashSDK(bearerToken: string): void {
  if (typeof window === "undefined" || !bearerToken) {
    return;
  }

  const publicEnv = process.env.PUBLIC_ENV ?? "development";

  UnleashSDK.initialise({
    env: getUnleashSdkEnv(),
    enableLogs: publicEnv !== "prod" && publicEnv !== "production",
    api: {
      headers: {
        Authorization: `Bearer ${bearerToken}`,
      },
      enableAnalytics: publicEnv === "development",
    },
    appVersion: process.env.PUBLIC_APP_VERSION ?? "0.0.0",
  });
}
