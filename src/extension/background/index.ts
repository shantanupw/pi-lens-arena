// Background service worker - runs in the extension's background context
console.log("Hello World from Background Script!");

import { setupAllListeners } from "./listeners";
import { getSidepanelState } from "./storage";
import { initializeTokenManagement } from "./token-manager";
import { initializeAnalytics } from "@/shared/services/analytics";
import { initializeGlobalState } from "./global-state";

/**
 * Initialize service worker - check for existing tabs when service worker starts
 */
async function initializeServiceWorker() {
  console.log("Service worker initialized, checking for existing tabs...");

  // Hydrate sidepanel state memory (used for floating-icon toggle without awaiting storage)
  await getSidepanelState();

  // Initialize Google Analytics for background script
  initializeAnalytics();

  // Initialize global state (pi_lens_global_state) and Firebase
  await initializeGlobalState();

  // Initialize extension enabled state and badge
  const result = await chrome.storage.local.get("EXTENSION_ENABLED");
  const isEnabled = result.EXTENSION_ENABLED !== false; // Default to enabled

  if (isEnabled) {
    // chrome.action.setBadgeText({ text: "ON" });
    // chrome.action.setBadgeBackgroundColor({ color: "#4CAF50" });
  } else {
    // chrome.action.setBadgeText({ text: "OFF" });
    // chrome.action.setBadgeBackgroundColor({ color: "#F44336" });
  }

  // Initialize sidepanel state - disable globally, enable per-tab for YouTube
  try {
    // Disable sidepanel globally by default
    await chrome.sidePanel.setOptions({
      enabled: false,
    });
    console.log("Sidepanel disabled globally by default");

    // Enable sidepanel for existing YouTube tabs
    // Video entity will be fetched automatically after user details are ready
    const youtubeTabs = await chrome.tabs.query({
      url: "*://*.youtube.com/*",
    });
    for (const tab of youtubeTabs) {
      if (tab.id && tab.url && !tab.url.includes("/shorts/")) {
        await chrome.sidePanel
          .setOptions({
            tabId: tab.id,
            path: "sidepanel/index.html",
            enabled: true,
          })
          .catch((error) => {
            console.log("Error enabling sidepanel for existing tab:", error);
          });
        console.log("Sidepanel enabled for existing YouTube tab:", tab.id);
      }
    }
  } catch (error) {
    console.log("Error initializing sidepanel:", error);
  }

  const tabs = await chrome.tabs.query({
    url: "*://staging.physicswallah.live/*",
  });
  if (tabs.length > 0) {
    console.log(
      "Found existing tabs with staging.physicswallah.live, initializing token management..."
    );
    await initializeTokenManagement();
  }
}

// Setup all event listeners
setupAllListeners();

// Run initialization immediately when service worker starts
initializeServiceWorker();

console.log(
  "[Test] 💡 To test socket connection, run: testSocketConnection() in console"
);
