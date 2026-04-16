import { useState, useEffect } from "react";

/**
 * Hook to detect if the Pi Lens extension is installed
 * Works by checking if the extension has injected a marker in the DOM
 * or by attempting to communicate with the extension
 */
export const useExtensionDetection = () => {
  const [isExtensionInstalled, setIsExtensionInstalled] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    let checkCount = 0;
    const maxChecks = 10;
    let intervalId: NodeJS.Timeout;

    const checkExtensionInstalled = () => {
      checkCount++;

      // Method 1: Check for a DOM marker that the extension injects
      const extensionMarker = document.querySelector(
        "[data-pi-lens-extension]",
      );
      if (extensionMarker) {
        console.log("✅ Extension detected via DOM marker");
        setIsExtensionInstalled(true);
        setIsChecking(false);
        if (intervalId) clearInterval(intervalId);
        return true;
      }

      // Method 2: Check for injected meta tag or global variable
      if ((window as any).__PI_LENS_EXTENSION_INSTALLED__) {
        console.log("✅ Extension detected via global variable");
        setIsExtensionInstalled(true);
        setIsChecking(false);
        if (intervalId) clearInterval(intervalId);
        return true;
      }

      // If we've checked enough times, stop and mark as not installed
      if (checkCount >= maxChecks) {
        console.log("❌ Extension not detected after", maxChecks, "checks");
        setIsExtensionInstalled(false);
        setIsChecking(false);
        if (intervalId) clearInterval(intervalId);
        return false;
      }

      return false;
    };

    // Check immediately
    const foundImmediately = checkExtensionInstalled();

    // If not found immediately, retry every 200ms
    if (!foundImmediately) {
      intervalId = setInterval(() => {
        checkExtensionInstalled();
      }, 200);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  return { isExtensionInstalled, isChecking };
};
