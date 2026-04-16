import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { StorageKey } from "@/shared/lib/constants";

/**
 * Hook that listens for SIDEPANEL_OPTION changes from chrome storage.
 * When a module is selected from the floating icon on YouTube, this hook
 * will navigate to the root "/" where Sidepanel can handle module switching.
 * 
 * This should be used in all route components that are rendered outside of 
 * the main Sidepanel component (e.g., Quiz, Pyqs, Practice pages).
 */
export const useSidepanelOptionListener = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Only set up listener if we're not already at root
    // (Sidepanel at root already handles this)
    if (location.pathname === "/") {
      return undefined;
    }

    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === "local" && changes[StorageKey.SIDEPANEL_OPTION]) {
        const optionId = changes[StorageKey.SIDEPANEL_OPTION].newValue as string | null;
        if (optionId) {
          // A new module was selected from the floating icon
          // Navigate to root where Sidepanel will handle the module switch
          // Don't clear the storage - let Sidepanel handle it
          navigate("/");
        }
      }
    };

    // Set up chrome storage listener if available
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.onChanged
    ) {
      chrome.storage.onChanged.addListener(handleStorageChange);

      return () => {
        chrome.storage.onChanged.removeListener(handleStorageChange);
      };
    }

    return undefined;
  }, [navigate, location.pathname]);
};

export default useSidepanelOptionListener;
