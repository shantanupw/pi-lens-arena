import { useEffect, useState } from "react";
import styles from "./Popup.module.css";
import { MessageAction, StorageKey } from "@/shared/lib/constants";
import piLensLogo from "@icons/Logo.svg";

const Popup = () => {
  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Get current enabled state
    chrome.storage.local.get(StorageKey.EXTENSION_ENABLED, (result) => {
      const enabled = result[StorageKey.EXTENSION_ENABLED] !== false; // Default to enabled
      setIsEnabled(enabled);
      setIsLoading(false);
    });
  }, []);

  const handleToggle = async () => {
    const newState = !isEnabled;
    setIsEnabled(newState);
    await chrome.storage.local.set({
      [StorageKey.EXTENSION_ENABLED]: newState,
    });

    // Update action badge to show state (disabled for now)
    if (newState) {
      // chrome.action.setBadgeText({ text: "ON" });
      // chrome.action.setBadgeBackgroundColor({ color: "#4CAF50" });
    } else {
      // chrome.action.setBadgeText({ text: "OFF" });
      // chrome.action.setBadgeBackgroundColor({ color: "#F44336" });
    }

    console.log("Extension toggled:", newState ? "ENABLED" : "DISABLED");

    try {
      const tabs = await chrome.tabs.query({
        url: "*://*.youtube.com/*",
      });

      if (newState) {
        // When enabling, reload all YouTube tabs to ensure content scripts are injected
        for (const youtubeTab of tabs) {
          if (youtubeTab.id) {
            chrome.tabs.reload(youtubeTab.id).catch((error) => {
              console.log(
                "Could not reload tab:",
                youtubeTab.id,
                error
              );
            });

            // Enable sidepanel for YouTube tabs
            if (youtubeTab.url && !youtubeTab.url.includes("/shorts/")) {
              chrome.sidePanel
                .setOptions({
                  tabId: youtubeTab.id,
                  path: "sidepanel/index.html",
                  enabled: true,
                })
                .catch((error) => {
                  console.log(
                    "Could not enable sidepanel for tab:",
                    youtubeTab.id,
                    error
                  );
                });
            }
          }
        }
      } else {
        // When disabling, reload all YouTube tabs to remove content scripts
        // and disable sidepanel
        for (const youtubeTab of tabs) {
          if (youtubeTab.id) {
            // Disable sidepanel for YouTube tabs
            chrome.sidePanel
              .setOptions({
                tabId: youtubeTab.id,
                enabled: false,
              })
              .catch((error) => {
                console.log(
                  "Could not disable sidepanel for tab:",
                  youtubeTab.id,
                  error
                );
              });

            // Reload tab to remove content scripts
            chrome.tabs.reload(youtubeTab.id).catch((error) => {
              console.log(
                "Could not reload tab:",
                youtubeTab.id,
                error
              );
            });
          }
        }

        // Send message to background script to stop polling and disconnect socket
        chrome.runtime
          .sendMessage({
            action: MessageAction.TOGGLE_EXTENSION,
            payload: { enabled: newState },
          })
          .catch((error) => {
            console.log("Could not send message to background script:", error);
          });
      }
    } catch (error) {
      console.log("Error querying YouTube tabs:", error);
    }
  };

  const handleGoToHome = () => {
    const hostUrl = process.env.PUBLIC_HOST_URL || "";
    if (hostUrl) {
      chrome.tabs.create({ url: hostUrl });
    }
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <p className={styles.loadingText}>Loading...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header Section */}
      <div className={styles.header}>
        <div className={styles.logoSection}>
          <img src={piLensLogo} alt="Pi Lens" className={styles.logo} />
          <span className={styles.appName}>Pi Lens</span>
        </div>
        <div className={styles.toggleWrapper}>
          <button
            className={`${styles.toggleSwitch} ${
              isEnabled ? styles.toggleOn : styles.toggleOff
            }`}
            onClick={handleToggle}
            type="button"
            aria-label={isEnabled ? "Disable extension" : "Enable extension"}
          >
            <span className={styles.toggleHandle} />
          </button>
        </div>
      </div>

      {/* Content Section */}
      <div className={styles.content}>
        <button
          className={styles.goToHomeButton}
          onClick={handleGoToHome}
          type="button"
        >
          <span className={styles.buttonText}>Go to home</span>
        </button>
      </div>
    </div>
  );
};

export default Popup;
