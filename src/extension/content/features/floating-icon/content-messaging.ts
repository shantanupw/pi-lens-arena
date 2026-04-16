import { messaging } from "@/shared/lib/messaging";
import {
  MessageAction,
  SidepanelOptionId,
  StorageKey,
} from "@/shared/lib/constants";
import { isExtensionStorageLoggedIn } from "@/shared/lib/extension-auth-status.lib";
import { getPiLensRemoteConfig } from "@/shared/services/firebase-remote-config.service";
import {
  type UnleashToggleLike,
  isPiLensAskAiUnleashTargetGroup,
} from "@/shared/services/unleash";
import { setAskAiFeatureEnabled } from "@/shared/lib/ask-ai-kill-switch";
import { setStuckAnywhereCoachmarkDelayFromRemoteConfig } from "@/shared/lib/ask-ai-intro-coachmark";
import {
  removeFloatingIcon,
  hideNotification,
  closeDropdown,
  setOptionVisibility,
  handleVideoEntityUpdateForFloatingIcon,
  queueDeferredVideoEntityUpdateIfDropdownOpen,
} from "./floating-icon";

const getVideoCurrentTime = (): number => {
  try {
    const videoElement =
      document.querySelector<HTMLVideoElement>("video.video-stream");
    if (videoElement) {
      return Math.floor(videoElement.currentTime);
    }

    const player = (window as any).yt?.player;
    if (player && typeof player.getCurrentTime === "function") {
      return Math.floor(player.getCurrentTime());
    }

    return 0;
  } catch (error) {
    console.log("[Content] Error getting video current time:", error);
    return 0;
  }
};

/**
 * Loads Firebase RC + Unleash (when logged in) and updates Ask AI kill switch storage.
 * Re-run when auth changes so logged-in users get Unleash evaluation after login.
 */
const applyAskAiFeatureGateFromFirebaseAndUnleash = async (): Promise<void> => {
  const config = await getPiLensRemoteConfig();
  const firebaseAskAiEnabled = config.askAiEnabled;

  const isLoggedIn = await isExtensionStorageLoggedIn();

  let unleashAskAiOn = false;
  if (isLoggedIn) {
    try {
      const raw = await messaging.sendToBackground(
        MessageAction.GET_UNLEASH_FLAGS,
      );
      const toggles: UnleashToggleLike[] = Array.isArray(raw) ? raw : [];
      unleashAskAiOn = isPiLensAskAiUnleashTargetGroup(toggles);
    } catch {
      unleashAskAiOn = false;
    }
  }

  const effectiveEnabled =
    firebaseAskAiEnabled && (isLoggedIn ? unleashAskAiOn : true);

  await setAskAiFeatureEnabled(effectiveEnabled);
  setStuckAnywhereCoachmarkDelayFromRemoteConfig(
    config.askAiRepeatNudgeShowAfterIntroDelaySec,
  );
  if (!effectiveEnabled) {
    setOptionVisibility(SidepanelOptionId.ASK_AI, false);
  }
  await messaging.sendToBackground(MessageAction.UPDATE_GLOBAL_STATE, {
    firebase: {
      initialized: true,
      lastInitializedAt: Date.now(),
      remoteConfig: config,
    },
  });
};

export const registerFloatingIconContentHandlers = (): void => {
  // Initialize Firebase Remote Config + Unleash once floating icon messaging is registered
  void (async () => {
    try {
      await applyAskAiFeatureGateFromFirebaseAndUnleash();
    } catch (error) {
      console.log("[Content] piLensFirebaseRemoteConfigError", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  })();

  if (typeof chrome !== "undefined" && chrome.storage?.onChanged?.addListener) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;
      const authKeysChanged =
        !!changes[StorageKey.TOKEN_CONTEXT] ||
        !!changes[StorageKey.USER_DETAILS];
      if (!authKeysChanged) return;
      void (async () => {
        try {
          await applyAskAiFeatureGateFromFirebaseAndUnleash();
        } catch (error) {
          console.log("[Content] piLensFirebaseRemoteConfigError", {
            step: "reapply_after_auth_change",
            error: error instanceof Error ? error.message : String(error),
          });
        }
      })();
    });
  }

  // Handle hide notification request from background script (e.g., on tab switch)
  messaging.on(MessageAction.HIDE_NOTIFICATION, async () => {
    await hideNotification();
    return { success: true };
  });

  // Handle close dropdown request from background script
  messaging.on(MessageAction.CLOSE_DROPDOWN, async () => {
    console.log("[Content] Close dropdown message received");
    closeDropdown();
    return { success: true };
  });

  // Handle video entity updates from background script for floating icon dropdown
  messaging.on(MessageAction.VIDEO_ENTITY_UPDATE, async (message) => {
    console.log("[Content] VIDEO_ENTITY_UPDATE received", { message });

    const { videoId, videoEntity } = message.payload as {
      videoId?: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      videoEntity?: any;
    };

    console.log("[Content] VIDEO_ENTITY_UPDATE payload extracted", {
      videoId,
      videoEntity,
      videoEntityData: videoEntity?.data,
      videoEntityEntities: videoEntity?.data?.entities,
      videoState: videoEntity?.data?.state,
    });

    if (videoEntity) {
      try {
        await chrome.storage.local.set({
          CURRENT_VIDEO_ENTITY: {
            videoId,
            videoEntity,
          },
        });
        console.log("[Content] Stored video entity in chrome.storage", {
          videoId,
          state: videoEntity?.data?.state,
        });
      } catch (error) {
        console.error("[Content] Error storing video entity:", error);
      }
    }

    const payload = { videoId, videoEntity };
    if (queueDeferredVideoEntityUpdateIfDropdownOpen(payload)) {
      return { success: true };
    }

    handleVideoEntityUpdateForFloatingIcon(payload);

    return { success: true };
  });

  // Handle get video current time request from background script
  messaging.on(MessageAction.GET_VIDEO_CURRENT_TIME, async () => {
    const currentTime = getVideoCurrentTime();
    console.log("[Content] Video current time requested:", { currentTime });
    return { currentTime };
  });

  // Handle video activity created success message from background script
  messaging.on(MessageAction.VIDEO_ACTIVITY_CREATED, async (message) => {
    const { success, data, videoId } = message.payload as {
      success: boolean;
      data: unknown;
      videoId: string;
    };
    console.log("[Content] Video activity created successfully", {
      success,
      videoId,
      data,
    });
    return { success: true };
  });

  // Clean up floating icon when required from background (if needed later)
  messaging.on(MessageAction.TOGGLE_EXTENSION, async (message) => {
    const enabled =
      (message.payload as { enabled?: boolean })?.enabled ??
      (message as unknown as { enabled?: boolean }).enabled ??
      false;

    if (!enabled) {
      removeFloatingIcon();
    }

    return { success: true };
  });
};

