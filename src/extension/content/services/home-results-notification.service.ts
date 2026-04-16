/**
 * Service for managing home/results page notification
 * Shows "Watch study videos to use Pi Lens" notification once per session
 */

import {
  showNotification,
  NotificationCategory,
} from "@/extension/content/features/floating-icon/floating-icon";
import { isHomePage, isResultsPage } from "@/extension/content/lib/utils";

// Track if home/results notification has been shown in this session
let hasShownNotification = false;

/**
 * Show notification on home or results page (only once per session)
 * @returns Promise that resolves when notification is shown or skipped
 */
export const showHomeResultsNotificationIfNeeded = async (): Promise<void> => {
  const isHome = isHomePage();
  const isResults = isResultsPage();

  // Only show on home or results page, and only once per session
  if ((isHome || isResults) && !hasShownNotification) {
    hasShownNotification = true;

    // Small delay to ensure DOM is ready
    setTimeout(() => {
      showNotification(
        "Watch study videos to use Pi Lens",
        1000 * 5,
        undefined,
        "global",
        NotificationCategory.HOME_OR_RESULTS
      ).catch((error) => {
        console.error("[HomeResultsNotification] Error showing notification", {
          error,
        });
      });
    }, 500);
  }
};

/**
 * Reset the notification flag (useful for testing or manual reset)
 */
export const resetNotificationFlag = (): void => {
  hasShownNotification = false;
};
