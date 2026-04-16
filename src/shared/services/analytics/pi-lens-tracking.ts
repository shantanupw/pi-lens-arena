// Pi Lens Tracking Helper Functions
// Sends events directly to backend API endpoint
// Backend handles all analytics processing

import { analyticsService } from "./analytics.service";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { getCommonEventProperties } from "@/shared/utils/analytics-common";
import {
  PiLensEventName,
  PiLensPageNavigateParams,
  PiLensPhoneNumberPageActionParams,
  PiLensSignupSuccessParams,
  PiLensOnboardingPageActionParams,
  PiLensOnboardingCompletedParams,
  PiLensPermissionsActionParams,
  PiLensLaunchParams,
  PiLensHomePageActionParams,
  PiLensHomeViewHistoryActionParams,
  PiLensAccountActionParams,
  PiLensLogoutParams,
  PiLensOverlayTransitionsParams,
  PiLensOverlayToolClickParams,
  PiLensOverlayNotificationsParams,
  PiLensPollsParams,
  PiLensPollActionParams,
  PiLensResourcesPageNavigateParams,
  PiLensResourcesPageActionParams,
  PiLensVideoPyqActionsParams,
  PiLensVideoQuizActionsParams,
} from "./pi-lens-events";

/**
 * ============================================
 * PAGE NAVIGATION
 * ============================================
 */

export const trackPageNavigate = (params: PiLensPageNavigateParams): void => {
  analyticsService
    .trackEvent(PiLensEventName.PAGE_NAVIGATE, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track page navigate:", error);
    });
};

/**
 * ============================================
 * PHONE NUMBER PAGE
 * ============================================
 */

export const trackPhoneNumberPageAction = (
  params: PiLensPhoneNumberPageActionParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.PHONE_NUMBER_PAGE_ACTION, params)
    .catch((error) => {
      console.error(
        "[Analytics] Failed to track phone number page action:",
        error
      );
    });
};

export const trackSignupSuccess = (params: PiLensSignupSuccessParams): void => {
  analyticsService
    .trackEvent(PiLensEventName.SIGNUP_SUCCESS, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track signup success:", error);
    });
};

/**
 * ============================================
 * ONBOARDING
 * ============================================
 */

export const trackOnboardingPageAction = (
  params: PiLensOnboardingPageActionParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.ONBOARDING_PAGE_ACTION, params)
    .catch((error) => {
      console.error(
        "[Analytics] Failed to track onboarding page action:",
        error
      );
    });
};

export const trackOnboardingCompleted = (
  params: PiLensOnboardingCompletedParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.ONBOARDING_COMPLETED, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track onboarding completed:", error);
    });
};

/**
 * ============================================
 * PERMISSIONS
 * ============================================
 */

export const trackPermissionsAction = (
  params: PiLensPermissionsActionParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.PERMISSIONS_ACTION, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track permissions action:", error);
    });
};

/**
 * ============================================
 * LAUNCH
 * ============================================
 */

export const trackLaunch = (params: PiLensLaunchParams): void => {
  analyticsService.trackEvent(PiLensEventName.LAUNCH, params).catch((error) => {
    console.error("[Analytics] Failed to track launch:", error);
  });
};

/**
 * ============================================
 * HOME PAGE
 * ============================================
 */

export const trackHomePageAction = (
  params: PiLensHomePageActionParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.HOME_PAGE_ACTION, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track home page action:", error);
    });
};

export const trackHomeViewHistoryAction = (
  params: PiLensHomeViewHistoryActionParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.HOME_VIEW_HISTORY_ACTION, params)
    .catch((error) => {
      console.error(
        "[Analytics] Failed to track home view history action:",
        error
      );
    });
};

/**
 * ============================================
 * ACCOUNT
 * ============================================
 */

export const trackAccountAction = (params: PiLensAccountActionParams): void => {
  analyticsService
    .trackEvent(PiLensEventName.ACCOUNT_ACTION, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track account action:", error);
    });
};

export const trackLogout = (params: PiLensLogoutParams): void => {
  analyticsService.trackEvent(PiLensEventName.LOGOUT, params).catch((error) => {
    console.error("[Analytics] Failed to track logout:", error);
  });
};

/**
 * ============================================
 * OVERLAY
 * ============================================
 */

export const trackOverlayTransitions = (
  params: PiLensOverlayTransitionsParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.OVERLAY_TRANSITIONS, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track overlay transitions:", error);
    });
};

export const trackOverlayToolClick = (
  params: PiLensOverlayToolClickParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.OVERLAY_TOOL_CLICK, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track overlay tool click:", error);
    });
};

export const trackOverlayNotifications = (
  params: PiLensOverlayNotificationsParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.OVERLAY_NOTIFICATIONS, params)
    .catch((error) => {
      console.error(
        "[Analytics] Failed to track overlay notifications:",
        error
      );
    });
};

/**
 * ============================================
 * POLLS
 * ============================================
 */

export const trackPolls = (params: PiLensPollsParams): void => {
  analyticsService.trackEvent(PiLensEventName.POLLS, params).catch((error) => {
    console.error("[Analytics] Failed to track polls:", error);
  });
};

export const trackPollAction = (params: PiLensPollActionParams): void => {
  analyticsService
    .trackEvent(PiLensEventName.POLL_ACTION, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track poll action:", error);
    });
};

/**
 * ============================================
 * RESOURCES
 * ============================================
 */

export const trackResourcesPageNavigate = (
  params: PiLensResourcesPageNavigateParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.RESOURCES_PAGE_NAVIGATE, params)
    .catch((error) => {
      console.error(
        "[Analytics] Failed to track resources page navigate:",
        error
      );
    });
};

export const trackResourcesPageAction = (
  params: PiLensResourcesPageActionParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.RESOURCES_PAGE_ACTION, params)
    .catch((error) => {
      console.error(
        "[Analytics] Failed to track resources page action:",
        error
      );
    });
};

/**
 * ============================================
 * VIDEO CONTENT
 * ============================================
 */

export const trackVideoPyqActions = (
  params: PiLensVideoPyqActionsParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.VIDEO_PYQ_ACTIONS, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track video PYQ actions:", error);
    });
};

export const trackVideoQuizActions = (
  params: PiLensVideoQuizActionsParams
): void => {
  analyticsService
    .trackEvent(PiLensEventName.VIDEO_QUIZ_ACTIONS, params)
    .catch((error) => {
      console.error("[Analytics] Failed to track video quiz actions:", error);
    });
};

/**
 * ============================================
 * ASK AI
 * ============================================
 */

export const trackAskAiClick = (params: {
  has_transcript: boolean;
  is_first_time: boolean;
}): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_CLICK, {
        ...common,
        ...params,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI click:", error);
    }
  })();
};

export const trackAskAiIntroAction = (params: {
  action: "close" | "try_now";
}): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_INTRO_ACTION, {
        ...common,
        ...params,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI intro action:", error);
    }
  })();
};

export const trackAskAiStopStreaming = (params: {
  conversation_turn: number;
}): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_STOP_STREAMING, {
        ...common,
        ...params,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI stop streaming:", error);
    }
  })();
};

export const trackAskAiHowItWorksOpened = (): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_HOW_IT_WORKS_OPENED, {
        ...common,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI how it works opened:", error);
    }
  })();
};

export const trackAskAiOfflineShown = (): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_OFFLINE_SHOWN, {
        ...common,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI offline shown:", error);
    }
  })();
};

export const trackAskAiNudgeShown = (params: {
  action: "cancel" | "try_now";
}): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_NUDGE_SHOWN, {
        ...common,
        ...params,
        nudge_count: 1,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI nudge shown:", error);
    }
  })();
};

export const trackAskAiSttEdit = (): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_STT_EDIT, {
        ...common,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI STT edit:", error);
    }
  })();
};

export const trackAskAiPanelClosed = (params: {
  queries_sent: number;
  close_method: string;
  session_duration_sec: number;
}): void => {
  void (async () => {
    try {
      const common = await getCommonEventProperties();
      await trackGaEvent(PiLensEventName.ASKAI_PANEL_CLOSED, {
        ...common,
        ...params,
      } as Record<string, unknown>);
    } catch (error) {
      console.error("[Analytics] Failed to track ask AI panel closed:", error);
    }
  })();
};
