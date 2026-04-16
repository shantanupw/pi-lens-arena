// React Hook for Google Analytics tracking
// Core hooks only - use usePiLensAnalytics for Pi Lens specific events

import { useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import { analyticsService, GAEventParams } from "../services/analytics";

/**
 * Hook to track page views automatically on route changes
 */
export const usePageTracking = (): void => {
  const location = useLocation();
  const previousPath = useRef<string>("");

  useEffect(() => {
    const currentPath = location.pathname + location.search;

    // Avoid duplicate tracking
    if (previousPath.current !== currentPath) {
      analyticsService.trackPageView(currentPath, {
        page_title: document.title,
        page_location: window.location.href,
      });
      previousPath.current = currentPath;
    }
  }, [location]);
};

/**
 * Hook to track custom events
 * For Pi Lens specific events, use usePiLensAnalytics instead
 */
export const useAnalytics = () => {
  const trackEvent = useCallback(
    (eventName: string, params?: GAEventParams) => {
      analyticsService.trackEvent(eventName, params);
    },
    []
  );

  const trackPageView = useCallback((path?: string) => {
    analyticsService.trackPageView(path);
  }, []);

  const setUserId = useCallback((userId: string) => {
    analyticsService.setUserId(userId);
  }, []);

  return {
    trackEvent,
    trackPageView,
    setUserId,
  };
};
