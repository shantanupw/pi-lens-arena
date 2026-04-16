/**
 * Service for managing floating icon state and lifecycle
 */

import { getExtensionEnabled } from "@/extension/content/lib/storage";
import { waitForPageReady, isWatchPage } from "@/extension/content/lib/utils";
import {
  injectFloatingIcon,
  removeFloatingIcon,
} from "@/extension/content/features/floating-icon/floating-icon";

export const checkAndInject = (): void => {
  // Only inject on watch pages
  if (!isWatchPage()) {
    console.log("Floating icon check skipped - not on watch page");
    removeFloatingIcon();
    return;
  }

  getExtensionEnabled().then((isEnabled) => {
    if (isEnabled) {
      if (!document.getElementById("pi-lens-floating-icon")) {
        injectFloatingIcon();
      }
    } else {
      removeFloatingIcon();
    }
  });
};

export const initializeFloatingIcon = (): void => {
  waitForPageReady(() => {
    checkAndInject();
  });
};

export const handleToggleMessage = (enabled: boolean): void => {
  if (enabled) {
    // Only inject on watch pages
    if (!isWatchPage()) {
      console.log("Floating icon toggle skipped - not on watch page");
      removeFloatingIcon();
      return;
    }
    // Inject floating icon if not already present
    if (!document.getElementById("pi-lens-floating-icon")) {
      waitForPageReady(() => {
        injectFloatingIcon();
      });
    }
    console.log("Extension enabled - floating icon injected");
  } else {
    // Remove floating icon
    removeFloatingIcon();
    console.log("Extension disabled - floating icon removed");
  }
};
