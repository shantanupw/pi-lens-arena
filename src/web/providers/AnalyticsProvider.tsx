// Analytics Provider - Initializes Google Analytics for the web app

import { ReactNode, useEffect } from "react";
import { initializeAnalytics } from "@/shared/services/analytics";
import { usePageTracking } from "@/shared/hooks/useAnalytics";

interface AnalyticsProviderProps {
  children: ReactNode;
}

export const AnalyticsProvider = ({ children }: AnalyticsProviderProps) => {
  // Initialize Google Analytics on mount
  useEffect(() => {
    // Initialize GA with environment-based measurement ID
    initializeAnalytics();

    console.log("[Analytics] Google Analytics initialized for web app");
  }, []);

  // Track page views on route changes
  usePageTracking();

  return <>{children}</>;
};
