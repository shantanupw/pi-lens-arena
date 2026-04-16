// React Hooks for Pi Lens Analytics

import { useCallback } from "react";
import {
  trackPageNavigate,
  trackPhoneNumberPageAction,
  trackSignupSuccess,
  trackOnboardingPageAction,
  trackOnboardingCompleted,
  trackPermissionsAction,
  trackLaunch,
  trackHomePageAction,
  trackHomeViewHistoryAction,
  trackAccountAction,
  trackLogout,
  trackOverlayTransitions,
  trackOverlayToolClick,
  trackOverlayNotifications,
  trackPolls,
  trackPollAction,
  trackResourcesPageNavigate,
  trackResourcesPageAction,
  trackVideoPyqActions,
  trackVideoQuizActions,
  trackAskAiClick,
  trackAskAiIntroAction,
  trackAskAiStopStreaming,
} from "../services/analytics/pi-lens-tracking";
import {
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
} from "../services/analytics/pi-lens-events";

/**
 * Hook for tracking page navigation events
 */
export const usePiLensPageTracking = () => {
  const trackPageNav = useCallback((params: PiLensPageNavigateParams) => {
    trackPageNavigate(params);
  }, []);

  return { trackPageNavigate: trackPageNav };
};

/**
 * Hook for tracking phone number page actions
 */
export const usePiLensPhoneAuth = () => {
  const trackPhoneAction = useCallback((params: PiLensPhoneNumberPageActionParams) => {
    trackPhoneNumberPageAction(params);
  }, []);

  const trackSignup = useCallback((params: PiLensSignupSuccessParams) => {
    trackSignupSuccess(params);
  }, []);

  return {
    trackPhoneNumberPageAction: trackPhoneAction,
    trackSignupSuccess: trackSignup,
  };
};

/**
 * Hook for tracking onboarding events
 */
export const usePiLensOnboarding = () => {
  const trackOnboardingAction = useCallback((params: PiLensOnboardingPageActionParams) => {
    trackOnboardingPageAction(params);
  }, []);

  const trackOnboardingComplete = useCallback((params: PiLensOnboardingCompletedParams) => {
    trackOnboardingCompleted(params);
  }, []);

  return {
    trackOnboardingPageAction: trackOnboardingAction,
    trackOnboardingCompleted: trackOnboardingComplete,
  };
};

/**
 * Hook for tracking permissions
 */
export const usePiLensPermissions = () => {
  const trackPermission = useCallback((params: PiLensPermissionsActionParams) => {
    trackPermissionsAction(params);
  }, []);

  return { trackPermissionsAction: trackPermission };
};

/**
 * Hook for tracking launch events
 */
export const usePiLensLaunch = () => {
  const trackAppLaunch = useCallback((params: PiLensLaunchParams) => {
    trackLaunch(params);
  }, []);

  return { trackLaunch: trackAppLaunch };
};

/**
 * Hook for tracking home page actions
 */
export const usePiLensHomePage = () => {
  const trackHomeAction = useCallback((params: PiLensHomePageActionParams) => {
    trackHomePageAction(params);
  }, []);

  const trackHistoryAction = useCallback((params: PiLensHomeViewHistoryActionParams) => {
    trackHomeViewHistoryAction(params);
  }, []);

  return {
    trackHomePageAction: trackHomeAction,
    trackHomeViewHistoryAction: trackHistoryAction,
  };
};

/**
 * Hook for tracking account actions
 */
export const usePiLensAccount = () => {
  const trackAccountAct = useCallback((params: PiLensAccountActionParams) => {
    trackAccountAction(params);
  }, []);

  const trackUserLogout = useCallback((params: PiLensLogoutParams) => {
    trackLogout(params);
  }, []);

  return {
    trackAccountAction: trackAccountAct,
    trackLogout: trackUserLogout,
  };
};

/**
 * Hook for tracking overlay events
 */
export const usePiLensOverlay = () => {
  const trackTransitions = useCallback((params: PiLensOverlayTransitionsParams) => {
    trackOverlayTransitions(params);
  }, []);

  const trackToolClick = useCallback((params: PiLensOverlayToolClickParams) => {
    trackOverlayToolClick(params);
  }, []);

  const trackNotifications = useCallback((params: PiLensOverlayNotificationsParams) => {
    trackOverlayNotifications(params);
  }, []);

  return {
    trackOverlayTransitions: trackTransitions,
    trackOverlayToolClick: trackToolClick,
    trackOverlayNotifications: trackNotifications,
  };
};

/**
 * Hook for tracking poll events
 */
export const usePiLensPolls = () => {
  const trackPollsEvent = useCallback((params: PiLensPollsParams) => {
    trackPolls(params);
  }, []);

  const trackPollAct = useCallback((params: PiLensPollActionParams) => {
    trackPollAction(params);
  }, []);

  return {
    trackPolls: trackPollsEvent,
    trackPollAction: trackPollAct,
  };
};

/**
 * Hook for tracking resources page events
 */
export const usePiLensResources = () => {
  const trackResourcesNav = useCallback((params: PiLensResourcesPageNavigateParams) => {
    trackResourcesPageNavigate(params);
  }, []);

  const trackResourcesAct = useCallback((params: PiLensResourcesPageActionParams) => {
    trackResourcesPageAction(params);
  }, []);

  return {
    trackResourcesPageNavigate: trackResourcesNav,
    trackResourcesPageAction: trackResourcesAct,
  };
};

/**
 * Hook for tracking video content events (PYQ & Quiz)
 */
export const usePiLensVideoContent = () => {
  const trackPyqAct = useCallback((params: PiLensVideoPyqActionsParams) => {
    trackVideoPyqActions(params);
  }, []);

  const trackQuizAct = useCallback((params: PiLensVideoQuizActionsParams) => {
    trackVideoQuizActions(params);
  }, []);

  return {
    trackVideoPyqActions: trackPyqAct,
    trackVideoQuizActions: trackQuizAct,
  };
};

/**
 * Hook for tracking Ask AI events
 */
export const usePiLensAskAi = () => {
  const trackAskAi = useCallback((params: {
    has_transcript: boolean;
    is_first_time: boolean;
  }) => {
    trackAskAiClick(params);
  }, []);

  const trackAskAiIntro = useCallback((params: {
    action: "close" | "try_now";
  }) => {
    trackAskAiIntroAction(params);
  }, []);

  const trackAskAiStop = useCallback((params: {
    conversation_turn: number;
  }) => {
    trackAskAiStopStreaming(params);
  }, []);

  return {
    trackAskAiClick: trackAskAi,
    trackAskAiIntroAction: trackAskAiIntro,
    trackAskAiStopStreaming: trackAskAiStop,
  };
};

/**
 * Combined hook for all Pi Lens analytics
 */
export const usePiLensAnalytics = () => {
  return {
    ...usePiLensPageTracking(),
    ...usePiLensPhoneAuth(),
    ...usePiLensOnboarding(),
    ...usePiLensPermissions(),
    ...usePiLensLaunch(),
    ...usePiLensHomePage(),
    ...usePiLensAccount(),
    ...usePiLensOverlay(),
    ...usePiLensPolls(),
    ...usePiLensResources(),
    ...usePiLensVideoContent(),
    ...usePiLensAskAi(),
  };
};
