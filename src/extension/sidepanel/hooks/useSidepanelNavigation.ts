import { useNavigate } from "react-router-dom";
import { useCallback } from "react";
import { StorageKey, SidepanelOptionId } from "@/shared/lib/constants";

/**
 * Hook for navigating between sidepanel modules.
 * This handles the case where components are rendered via RouteList routes
 * and need to navigate back to the root "/" where Sidepanel handles module switching.
 */
export const useSidepanelNavigation = () => {
  const navigate = useNavigate();

  /**
   * Navigate to a specific sidepanel module.
   * Sets the SIDEPANEL_OPTION in chrome storage and navigates to root.
   */
  const navigateToModule = useCallback(
    async (moduleId: SidepanelOptionId) => {
      if (typeof chrome !== "undefined" && chrome.storage) {
        // Set the option in chrome storage so Sidepanel can pick it up
        await chrome.storage.local.set({
          [StorageKey.SIDEPANEL_OPTION]: moduleId,
        });
      }
      // Navigate to root where Sidepanel component handles the module rendering
      navigate("/");
    },
    [navigate],
  );

  /**
   * Navigate to home (root sidepanel view).
   * Clears any active module selection.
   */
  const navigateToHome = useCallback(async () => {
    if (typeof chrome !== "undefined" && chrome.storage) {
      await chrome.storage.local.remove([
        StorageKey.SIDEPANEL_OPTION,
        StorageKey.SIDEPANEL_ACTIVE_OPTION,
        StorageKey.SIDEPANEL_ACTIVE_HASH_PATH,
        StorageKey.SIDEPANEL_VIDEO_ID,
        StorageKey.RESOURCES_SUB_VIEW_STATE,
      ]);
    }
    navigate("/");
  }, [navigate]);

  /**
   * Close sidepanel (if in extension context).
   */
  const closeSidepanel = useCallback(() => {
    if (typeof chrome !== "undefined" && chrome.runtime) {
      chrome.runtime.sendMessage({ action: "closeSidePanel" });
    }
  }, []);

  return {
    navigateToModule,
    navigateToHome,
    closeSidepanel,
    // Convenience methods for specific modules
    goToQuiz: () => navigateToModule(SidepanelOptionId.QUIZ),
    goToPyqs: () => navigateToModule(SidepanelOptionId.PYQS),
    goToResources: () => navigateToModule(SidepanelOptionId.RESOURCES),
    goToPolls: () => navigateToModule(SidepanelOptionId.POLLS),
  };
};

export default useSidepanelNavigation;
