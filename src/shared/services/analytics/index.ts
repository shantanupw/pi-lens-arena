// Google Analytics Service - Main Export

export { analyticsService, AnalyticsService } from "./analytics.service";
export * from "./types";
export * from "./constants";

// Pi Lens Specific Events
export * from "./pi-lens-events";
export * from "./pi-lens-tracking";

// Core initialization and tracking functions
import { analyticsService } from "./analytics.service";
import { GAEventParams } from "./types";

/**
 * Initialize Google Analytics
 * Should be called once at app startup
 */
export const initializeAnalytics = (measurementId?: string): void => {
  analyticsService.initialize(measurementId);
};

/**
 * Track a custom event (for any custom events not in Pi Lens events)
 */
export const trackEvent = (
  eventName: string,
  params?: GAEventParams
): void => {
  analyticsService.trackEvent(eventName, params);
};

/**
 * Track page view
 */
export const trackPageView = (path?: string): void => {
  analyticsService.trackPageView(path);
};

/**
 * Set user ID
 */
export const setUserId = (userId: string): void => {
  analyticsService.setUserId(userId);
};
