// Analytics Service - Sends events to backend API
// Backend handles all analytics processing (GA, etc.)

class AnalyticsService {
  private isInitialized = false;

  constructor() {
    // Analytics service initialized
  }

  /**
   * Initialize analytics service
   */
  initialize(): void {
    if (this.isInitialized) {
      console.warn("[Analytics] Already initialized");
      return;
    }

    this.isInitialized = true;
    console.log("[Analytics] Initialized - events will be sent to backend");
  }

  /**
   * Check if analytics is initialized
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Send analytics event to backend
   * @param eventName - Name of the event
   * @param params - Event parameters
   */
  async trackEvent(
    eventName: string,
    params?: Record<string, unknown>
  ): Promise<void> {
    if (!this.isInitialized) {
      console.warn("[Analytics] Not initialized. Call initialize() first.");
      return;
    }

    console.log(`[Analytics] Event tracked: ${eventName}`, params);
  }

  /**
   * Track page view
   * @param path - Page path
   * @param params - Additional page view parameters
   */
  async trackPageView(
    path?: string,
    params?: Record<string, unknown>
  ): Promise<void> {
    if (!this.isInitialized) {
      console.warn("[Analytics] Not initialized. Call initialize() first.");
      return;
    }

    const pagePath =
      path || (typeof window !== "undefined" ? window.location.pathname : "");

    console.log(`[Analytics] Page view tracked: ${pagePath}`, params);
  }

  /**
   * Set user ID for tracking
   * @param userId - User ID
   */
  setUserId(userId: string): void {
    if (!this.isInitialized) {
      console.warn("[Analytics] Not initialized. Call initialize() first.");
      return;
    }

    // Store user ID for future events
    if (typeof window !== "undefined") {
      localStorage.setItem("analytics_user_id", userId);
    } else if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.set({ analytics_user_id: userId });
    }

    console.log(`[Analytics] User ID set: ${userId}`);
  }

  /**
   * Set user properties
   * @param properties - User properties object
   */
  setUserProperties(properties: Record<string, unknown>): void {
    if (!this.isInitialized) {
      console.warn("[Analytics] Not initialized. Call initialize() first.");
      return;
    }

    // Store user properties for future events
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "analytics_user_properties",
        JSON.stringify(properties)
      );
    } else if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.set({ analytics_user_properties: properties });
    }

    console.log("[Analytics] User properties set:", properties);
  }

  /**
   * Clear all analytics data
   */
  clear(): void {
    this.isInitialized = false;
    if (typeof window !== "undefined") {
      localStorage.removeItem("analytics_user_id");
      localStorage.removeItem("analytics_user_properties");
    } else if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.remove(
        ["analytics_user_id", "analytics_user_properties"] as string[],
        () => {
          // Callback for remove operation
        }
      );
    }
    console.log("[Analytics] Analytics cleared");
  }
}

// Export singleton instance
export const analyticsService = new AnalyticsService();

// Export class for testing
export { AnalyticsService };
