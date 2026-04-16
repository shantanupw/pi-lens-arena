// GA Tracking Service
// Handles Google Analytics 4 Measurement Protocol tracking

import {
  GA_MEASUREMENT_ID,
  GA_COLLECT_ENDPOINT,
  GA_CID_STORAGE_KEY,
} from "./constants";
import { GAEventParams, GATrackEventResponse } from "./types";

/**
 * Get or create a persistent client ID for GA tracking
 */
export const getOrCreateClientId = (): string => {
  try {
    const existing =
      localStorage.getItem(GA_CID_STORAGE_KEY) ||
      sessionStorage.getItem(GA_CID_STORAGE_KEY);
    if (existing) return existing;

    const cid = `${Math.floor(Math.random() * 1e10)}.${Date.now()}`;
    try {
      localStorage.setItem(GA_CID_STORAGE_KEY, cid);
    } catch {
      sessionStorage.setItem(GA_CID_STORAGE_KEY, cid);
    }
    return cid;
  } catch {
    return `${Math.floor(Math.random() * 1e10)}.${Date.now()}`;
  }
};

/**
 * Build GA4 Measurement Protocol URL with params
 */
export const buildGa4CollectUrl = (
  eventName: string,
  params: GAEventParams,
): string => {
  const urlParams = new URLSearchParams({
    v: "2",
    tid: GA_MEASUREMENT_ID,
    cid: params.cid || getOrCreateClientId(),
    en: eventName,
    dl: params.dl || "",
    dt: params.dt || "",
    _s: "1",
    _p: String(Math.floor(Math.random() * 1e9)),
  });

  // Add custom event parameters with ep. prefix
  Object.entries(params).forEach(([key, value]) => {
    if (!["cid", "dl", "dt"].includes(key) && value) {
      urlParams.append(`ep.${key}`, value);
    }
  });

  return `${GA_COLLECT_ENDPOINT}?${urlParams.toString()}`;
};

/**
 * Send GA4 event via fetch (for use in background script)
 * Background script is not subject to page CSP restrictions
 */
export const sendGa4Event = async (
  eventName: string,
  params: GAEventParams,
): Promise<GATrackEventResponse> => {
  try {
    const collectUrl = buildGa4CollectUrl(eventName, params);
    console.log("[GA Tracking] Sending event:", { eventName, collectUrl });

    const response = await fetch(collectUrl, {
      method: "POST",
      keepalive: true,
    });

    console.log("[GA Tracking] Response status:", response.status);
    return { success: true, status: response.status };
  } catch (error) {
    console.error("[GA Tracking] Error:", error);
    return { success: false, error: String(error) };
  }
};
