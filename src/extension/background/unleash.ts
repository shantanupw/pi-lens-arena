import {
  buildUnleashFlagConfig,
  isUnleashConfigured,
} from "@/shared/services/unleash/unleash.config";
import { getTokenFromStorage, getUserIdFromStorage } from "./storage";

export interface UnleashToggle {
  name: string;
  enabled: boolean;
  variant?: {
    name: string;
    enabled: boolean;
    payload?: { type: string; value: string };
  };
  [key: string]: unknown;
}

/**
 * Fetch Unleash feature flags from the proxy in the background service worker.
 * Returns the raw toggles array from the Unleash proxy response.
 */
export async function fetchUnleashFlags(): Promise<UnleashToggle[]> {
  if (!isUnleashConfigured()) {
    console.log("[Background] Unleash not configured, skipping fetch");
    return [];
  }

  const config = buildUnleashFlagConfig();
  const token = await getTokenFromStorage();
  const userId = (await getUserIdFromStorage()) ?? "";
  const clientType = process.env.PUBLIC_CLIENT_TYPE ?? "";

  // Build context query params for the proxy (stickiness / targeting)
  const params = new URLSearchParams();
  if (userId) params.set("userId", userId);
  if (config.environment) params.set("environment", config.environment);
  if (config.appName) params.set("appName", config.appName);
  if (clientType) params.set("properties[clientType]", clientType);

  const url = `${config.url}?${params.toString()}`;

  console.log("[Background] Fetching Unleash flags from:", url);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: config.clientKey,
  };

  if (token) {
    headers["X-Bearer-Token"] = `Bearer ${token}`;
  }

  const response = await fetch(url, { headers });

  if (!response.ok) {
    const text = await response.text();
    console.error(
      "[Background] Unleash proxy error:",
      response.status,
      text,
    );
    throw new Error(`Unleash proxy returned ${response.status}`);
  }

  const data = await response.json();
  console.log("[Background] Unleash flags response:", JSON.stringify(data));
  return (data.toggles ?? []) as UnleashToggle[];
}
