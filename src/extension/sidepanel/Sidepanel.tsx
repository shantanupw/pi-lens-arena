import { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Resources from "./components/Resources";
import {
  PollWidget,
  PollZeroState,
  POLL_QUESTION_TYPE,
  PollHeader,
  LeaderboardScreen,
  getPollTitle,
  getPollOptionsWithDisabledState,
  getUserAnswerLabelForResult,
} from "./components/Poll";
import type {
  PollOption,
  PollQuestionType,
  LeaderboardEntry,
  SocketPollResultData,
} from "./components/Poll/types";
import { useSocketEventsFromBackground, useSocketEvents } from "@/shared/hooks";
import { useIsLoggedIn } from "@/shared/hooks/useTokenListener";
import { EmitContext } from "@/shared/lib/constants/socketEnum";
import {
  MessageAction,
  SidepanelOptionId,
  StorageKey,
} from "@/shared/lib/constants";
import AskAi from "@/extension/sidepanel/components/AskAi";
import QuizPage from "@/extension/sidepanel/components/Quiz";
import PyqsPage from "@/extension/sidepanel/components/Pyqs";
import { pollApiService } from "./components/Poll/services/pollApi";
import {
  fetchLeaderboard,
  fetchLeaderboardSelf,
  fetchShowUserResult,
  getCurrentUserId as getLeaderboardUserId,
} from "./components/Poll/services/leaderboardApi";
import {
  transformSocketResultToLeaderboard,
  isUserAnswerCorrect as checkUserAnswer,
  hasCorrectAnswers as checkHasCorrectAnswers,
  getTopResponses,
  getCurrentUserEntry,
  getOptionLabel,
  getUserSubmittedAnswerFromSocket,
  getUserAnswerLabelFromSocket,
} from "./components/Poll/utils/pollResultTransformer";
import {
  getIntendedPath,
  setIntendedPath,
  clearIntendedPath,
} from "@/shared/utils/storage.utils";
import { authService } from "@/shared/services/api.service";
import LoginModal from "@/web/pages/login";
import { getVideoEntity } from "@/shared/services/videoEntity.service";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import { shouldShowFeedbackModal } from "./components/Poll/components/FeedbackModal";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";
import { registerSidepanelContextSetters } from "./messageListeners";
import { Toast } from "@/shared/components/Toast";
import SidepanelLoader from "./components/SidepanelLoader";
import SidepanelHome from "./SidepanelHome";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import {
  getPollType,
  formatPollOptions,
  getSelectedOptionLabel,
  getPollResult,
  getQuestionTypeForTracking,
  getNumberOfOptions,
} from "@/shared/utils/poll-tracking.utils";
import { setupPiLensGlobalStateSync } from "@/shared/hooks/usePiLensGlobalState";

// Helper to get userId from chrome storage
const getCurrentUserId = (): Promise<string | undefined> => {
  return new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get(["user"], (result) => {
        try {
          // Try "user" key first
          const userDetails = result.user;

          if (userDetails) {
            const parsed =
              typeof userDetails === "string"
                ? JSON.parse(userDetails)
                : userDetails;

            const userId = parsed?.userId || parsed?.id || parsed?._id;

            resolve(userId || undefined);
          } else {
            resolve(undefined);
          }
        } catch (error) {
          resolve(undefined);
        }
      });
    } else {
      resolve(undefined);
    }
  });
};

// Interface for persisted poll state
interface PersistedPollState {
  pollSeqNumber?: number;
  questionType: PollQuestionType;
  pollOptions: PollOption[];
  selectedOptionIds: (string | number)[];
  integerValue: string;
  showCorrectAnswer: boolean;
  showWrongAnswer: boolean;
  showLeaderboard: boolean;
  hasCorrectAnswers: boolean;
  showPoll: boolean;
  timerDuration: number; // Original duration in seconds
  pollStartTime: number; // Timestamp when poll started (for timer calculation)
  pollId: string | null;
  scheduleId?: string; // Schedule ID for filtering by current video/class
  isAwaitingResult: boolean;
  topResponses: LeaderboardEntry[];
  fullLeaderboard: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | undefined;
  isSubmitted: boolean;
  timestamp: number; // To check if state is stale
  hasResultAvailable?: boolean; // Result received from background
  resultData?: any; // Result data from socket (to be processed)
}

// Helper to save poll state to chrome storage (per poll ID)
const savePollState = (
  pollId: string | null,
  state: Partial<PersistedPollState>,
  scheduleId?: string | null,
): void => {
  if (typeof chrome !== "undefined" && chrome.storage && pollId) {
    const stateToSave: PersistedPollState = {
      ...state,
      pollId, // Ensure pollId is always in state
      scheduleId: scheduleId || state.scheduleId, // Include scheduleId for filtering
      timestamp: Date.now(),
    } as PersistedPollState;
    const storageKey = `POLL_STATE_${pollId}`;
    chrome.storage.local.set({ [storageKey]: stateToSave });
  }
};

// Helper to load poll state from chrome storage (per poll ID)
const loadPollState = (
  pollId: string | null,
): Promise<PersistedPollState | null> => {
  return new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome.storage && pollId) {
      const storageKey = `POLL_STATE_${pollId}`;
      chrome.storage.local.get(storageKey, (result) => {
        const state = result[storageKey] as PersistedPollState | undefined;
        if (state) {
          // Check if state is not older than 5 minutes (300000 ms)
          const isStale = Date.now() - state.timestamp > 300000;
          if (isStale) {
            // Clear stale state
            chrome.storage.local.remove(storageKey);
            resolve(null);
          } else {
            resolve(state);
          }
        } else {
          resolve(null);
        }
      });
    } else {
      resolve(null);
    }
  });
};

// Helper to clear poll state from chrome storage (specific poll ID)
const clearPollState = (pollId: string | null): void => {
  if (typeof chrome !== "undefined" && chrome.storage && pollId) {
    const storageKey = `POLL_STATE_${pollId}`;
    chrome.storage.local.remove(storageKey);
  }
};

// Helper to get current scheduleId from CURRENT_VIDEO_ENTITY
const getCurrentScheduleId = async (): Promise<string | null> => {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    try {
      const stored = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
      const storedEntity = stored?.CURRENT_VIDEO_ENTITY;
      if (storedEntity?.videoEntity?.data?.entities) {
        const scheduleEntity = storedEntity.videoEntity.data.entities.find(
          (entity: any) => entity.type === "SCHEDULE",
        );
        if (scheduleEntity?.type_id) {
          return scheduleEntity.type_id;
        }
      }
    } catch (error) {
      console.warn("[SidePanel] Failed to get current scheduleId:", error);
    }
  }
  return null;
};

// Helper to load latest poll state on mount (filtered by current scheduleId)
const loadLatestPollState = async (): Promise<PersistedPollState | null> => {
  if (typeof chrome !== "undefined" && chrome.storage) {
    // Get current scheduleId to filter poll states
    const currentScheduleId = await getCurrentScheduleId();

    return new Promise((resolve) => {
      chrome.storage.local.get(null, (allItems) => {
        // If there's a pending LATEST_POLL_START (active poll start event),
        // prefer that over any previously persisted poll state.
        const latestPollStart = allItems["LATEST_POLL_START"];
        if (latestPollStart && latestPollStart.operation === "start") {
          resolve(null);
          return;
        }

        const pollStates = Object.keys(allItems)
          .filter((key) => key.startsWith("POLL_STATE_"))
          .map((key) => allItems[key] as PersistedPollState)
          .filter((state) => {
            // Filter out stale states (older than 5 minutes)
            const isStale = Date.now() - state.timestamp > 300000;
            if (isStale) return false;

            if (!currentScheduleId) {
              return false;
            }
            if (!state.scheduleId) {
              return false;
            }
            return state.scheduleId === currentScheduleId;
          })
          .sort((a, b) => b.timestamp - a.timestamp);

        if (pollStates.length > 0) {
          resolve(pollStates[0]);
        } else {
          resolve(null);
        }
      });
    });
  }
  return null;
};

// Helper to clear old poll states for a specific scheduleId (cleanup when new poll starts)
// Only clears states for the SAME schedule, preserving states from other videos/classes
// Can exclude a specific pollId to preserve current poll state during restore
const clearAllOldPollStates = async (
  currentScheduleId?: string | null,
  excludePollId?: string | null,
): Promise<void> => {
  if (typeof chrome !== "undefined" && chrome.storage) {
    // If no scheduleId provided, try to get it from CURRENT_VIDEO_ENTITY
    const scheduleIdToMatch =
      currentScheduleId || (await getCurrentScheduleId());

    return new Promise((resolve) => {
      chrome.storage.local.get(null, (allItems) => {
        const pollStateKeys = Object.keys(allItems).filter((key) => {
          if (!key.startsWith("POLL_STATE_")) return false;

          // Never delete the excluded pollId (current active poll)
          if (excludePollId && key === `POLL_STATE_${excludePollId}`) {
            return false;
          }

          // If we have a scheduleId to match, only clear states for this schedule
          if (scheduleIdToMatch) {
            const state = allItems[key] as PersistedPollState;
            // Clear if: same scheduleId OR no scheduleId in state (legacy)
            return !state.scheduleId || state.scheduleId === scheduleIdToMatch;
          }

          // No scheduleId to match - only clear stale states (older than 5 minutes)
          const state = allItems[key] as PersistedPollState;
          const isStale = Date.now() - state.timestamp > 300000;
          return isStale;
        });

        if (pollStateKeys.length > 0) {
          chrome.storage.local.remove(pollStateKeys, () => {
            resolve();
          });
        } else {
          resolve();
        }
      });
    });
  }
};

// Map route paths to sidepanel option IDs (shared constant to avoid duplication)
const PATH_TO_OPTION_MAP: Record<string, string> = {
  "/resources": SidepanelOptionId.RESOURCES,
  "/quiz": SidepanelOptionId.QUIZ,
  "/pyqs": SidepanelOptionId.PYQS,
  "/polls": SidepanelOptionId.POLLS,
  "/ask-ai": SidepanelOptionId.ASK_AI,
};

const SidePanel = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentVideoId,
    setCurrentVideoId,
    setVideoEntity,
    isSidepanelLoading,
    setIsSidepanelLoading,
    videoEntity,
  } = useSidepanelContext();

  useEffect(() => {
    setupPiLensGlobalStateSync();
  }, []);

  // Auth state - using token listener hook for automatic updates
  const { hasToken, hasUser, isInitialized: isTokenChecked } = useIsLoggedIn();
  const isLoggedIn = hasToken && hasUser;

  const [isCheckingOnboarding, setIsCheckingOnboarding] =
    useState<boolean>(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] =
    useState<boolean>(false);

  // Feedback toast state
  const [feedbackToastMessage, setFeedbackToastMessage] = useState<
    string | null
  >(null);

  // Error toast state for poll submission
  const [errorToastMessage, setErrorToastMessage] = useState<string | null>(
    null,
  );

  // Poll state management
  const [questionType, setQuestionType] = useState<PollQuestionType>("single");
  const [pollOptions, setPollOptions] = useState<PollOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const selectedOptionRef = useRef<string | null>(null);
  selectedOptionRef.current = selectedOption;
  /** Tracks when user explicitly navigated home (back button). Prevents readOption from
   *  restoring SIDEPANEL_ACTIVE_OPTION on the "/" path after handleHome cleared it. */
  const userNavigatedHomeRef = useRef<boolean>(false);
  /** After first chrome.storage read for module selection (avoids home flash when opening with a tab). */
  const [sidepanelOptionHydrated, setSidepanelOptionHydrated] =
    useState<boolean>(false);
  // Example: Single Choice Poll
  const [selectedOptionIds, setSelectedOptionIds] = useState<
    (string | number)[]
  >([]);
  const [integerValue, setIntegerValue] = useState<string>("");
  const [showCorrectAnswer, setShowCorrectAnswer] = useState<boolean>(false);
  const [showWrongAnswer, setShowWrongAnswer] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  // Store which result screen was showing before going to leaderboard
  const [previousResultScreen, setPreviousResultScreen] = useState<
    "correct" | "wrong" | null
  >(null);
  // Track if back button should show on result screen (only after navigating from leaderboard)
  const [showBackButtonOnResult, setShowBackButtonOnResult] =
    useState<boolean>(false);
  const [hasCorrectAnswers, setHasCorrectAnswers] = useState<boolean>(true);
  const [showPoll, setShowPoll] = useState<boolean>(false);
  const [isPollLive, setIsPollLive] = useState<boolean>(true); // Track if current poll is live or recorded
  const [timerDuration, setTimerDuration] = useState<number>(30);
  const [originalDuration, setOriginalDuration] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number | undefined>(undefined);
  const [pollStartTime, setPollStartTime] = useState<number | null>(null);
  const [pollId, setPollId] = useState<string | null>(null);
  const [pollSeqNumber, setPollSeqNumber] = useState<number | undefined>(
    undefined,
  );
  const [isAwaitingResult, setIsAwaitingResult] = useState<boolean>(false);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] =
    useState<boolean>(false);
  const [isPollApiLoading, setIsPollApiLoading] = useState<boolean>(false);
  const [topResponses, setTopResponses] = useState<LeaderboardEntry[]>([]);
  const [fullLeaderboard, setFullLeaderboard] = useState<LeaderboardEntry[]>(
    [],
  );
  const [currentUserEntry, setCurrentUserEntry] = useState<
    LeaderboardEntry | undefined
  >(undefined);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // Keep ref in sync with state
  useEffect(() => {
    isSubmittedRef.current = isSubmitted;
  }, [isSubmitted]);

  useEffect(() => {
    currentPollIdRef.current = pollId;
    pollActiveRef.current =
      !!showPoll && !showCorrectAnswer && !showWrongAnswer && !showLeaderboard;
  }, [pollId, showPoll, showCorrectAnswer, showWrongAnswer, showLeaderboard]);

  const [isStateLoaded, setIsStateLoaded] = useState<boolean>(false);
  const [correctOptionLabel, setCorrectOptionLabel] = useState<string>("");
  const [userAnswerLabelFromSocket, setUserAnswerLabelFromSocket] =
    useState<string>("");
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [videoResources, setVideoResources] = useState<any | null>(null);
  const [showFeedback, setShowFeedback] = useState<boolean>(false);
  // Track if user has already submitted feedback (within cooldown period)
  const [hasUserSubmittedFeedback, setHasUserSubmittedFeedback] =
    useState<boolean>(false);
  // Track which screen was showing before FeedbackModal opened
  const [screenBeforeFeedback, setScreenBeforeFeedback] = useState<{
    showLeaderboard: boolean;
    showCorrectAnswer: boolean;
    showWrongAnswer: boolean;
  } | null>(null);
  const handlePollEventRef = useRef<((data: any) => Promise<void>) | null>(
    null,
  );
  const isSubmittedRef = useRef<boolean>(false);
  const timerCompletedRef = useRef<boolean>(false);
  const currentPollIdRef = useRef<string | null>(null);
  const pollActiveRef = useRef<boolean>(false);

  // React to token changes from the hook
  useEffect(() => {
    registerSidepanelContextSetters({
      setCurrentVideoId,
      setVideoEntity,
    });
  }, [setCurrentVideoId, setVideoEntity]);

  // Check if user has already submitted feedback (within cooldown period) on mount
  useEffect(() => {
    const checkFeedbackStatus = async () => {
      const currentUserId = await getCurrentUserId();
      if (currentUserId) {
        const canShowFeedback = await shouldShowFeedbackModal(currentUserId);
        // If canShowFeedback is false, it means user has already submitted feedback within cooldown
        setHasUserSubmittedFeedback(!canShowFeedback);
      }
    };
    checkFeedbackStatus();
  }, []);

  // React to token changes from the hook
  useEffect(() => {
    if (!isTokenChecked) {
      return;
    }

    // If not logged in (no token or no user) and not on login page, redirect to login
    if (!isLoggedIn && window.location.hash !== "#/login") {
      navigate("/login");
    }

    // If logged in (has token and user) and on login page, navigate to home
    if (isLoggedIn && window.location.hash === "#/login") {
      navigate("/");
    }
  }, [isLoggedIn, isTokenChecked, navigate]);

  // Listen for SIDEPANEL_OPTION changes
  useEffect(() => {
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if (areaName === "local" && changes[StorageKey.SIDEPANEL_OPTION]) {
        const optionId = changes[StorageKey.SIDEPANEL_OPTION].newValue as
          | string
          | null;
        if (optionId) {
          console.log("[SidePanel] Storage listener: New option selected", {
            optionId,
            currentSelectedOption: selectedOption,
          });
          userNavigatedHomeRef.current = false;
          setSelectedOption(optionId);
          // Also update SIDEPANEL_ACTIVE_OPTION to persist the new selection
          if (typeof chrome !== "undefined" && chrome.storage) {
            chrome.storage.local
              .set({
                [StorageKey.SIDEPANEL_ACTIVE_OPTION]: optionId,
              })
              .catch(console.error);
          }
          // Clear the temporary SIDEPANEL_OPTION after reading
          chrome.storage.local.remove(StorageKey.SIDEPANEL_OPTION);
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
  }, []);

  // Persist currently active sidepanel option for generic notification handling
  useEffect(() => {
    // Only persist if selectedOption is not null or undefined
    // We don't want to persist null values as that would clear the stored option
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      selectedOption !== null &&
      selectedOption !== undefined
    ) {
      console.log("[SidePanel] Persisting SIDEPANEL_ACTIVE_OPTION", {
        selectedOption,
        currentPath: location.pathname,
      });
      const persistPayload: Record<string, string> = {
        [StorageKey.SIDEPANEL_ACTIVE_OPTION]: selectedOption,
      };
      if (currentVideoId) {
        persistPayload[StorageKey.SIDEPANEL_VIDEO_ID] = currentVideoId;
      }
      chrome.storage.local.set(persistPayload).catch((error) => {
        console.error(
          "[SidePanel] Error persisting active sidepanel option in chrome storage:",
          error,
        );
      });
    } else {
      console.log(
        "[SidePanel] Skipping persistence of SIDEPANEL_ACTIVE_OPTION",
        {
          selectedOption,
          currentPath: location.pathname,
          reason:
            selectedOption === null
              ? "selectedOption is null"
              : "selectedOption is undefined",
        },
      );
    }

    // NOTE: We do NOT clear SIDEPANEL_ACTIVE_OPTION on unmount because:
    // 1. The component may unmount when navigating to routes like /resources/full-video-summary
    // 2. We want to preserve the selectedOption when navigating between routes
    // 3. The sidepanel close event should be handled by background script, not component unmount
    // If we need to clear it on actual sidepanel close, that should be handled elsewhere
  }, [selectedOption, location.pathname, currentVideoId]);

  // Set selectedOption based on current route path FIRST (for direct navigation to /polls, /quiz, etc.)
  // This handles cases where user navigates directly to a route (e.g., after onboarding)
  // or when intendedPath is already cleared but route is set
  // This runs BEFORE readOption to ensure route-based navigation works
  // BUT we skip this if we're waiting for login flow to complete (to avoid conflicts)
  useEffect(() => {
    if (!isLoggedIn || !isTokenChecked) {
      return;
    }

    // Don't set from route if we're in the middle of login flow
    // Let readOption handle it via intendedPath first
    const checkIntendedPath = async () => {
      const intendedPath = await getIntendedPath();
      if (intendedPath) {
        // If there's an intendedPath, let readOption handle it
        return;
      }

      const currentPath = location.pathname;
      const mappedOption = PATH_TO_OPTION_MAP[currentPath];

      // Only set if:
      // 1. Route matches a known path
      // 2. selectedOption is null or different (to avoid unnecessary updates)
      // 3. No intendedPath exists (to avoid conflicts with login flow)
      if (
        mappedOption &&
        (selectedOption === null || selectedOption !== mappedOption)
      ) {
        console.log("[SidePanel] Route-based: Setting from route", {
          currentPath,
          mappedOption,
          selectedOption,
        });
        setSelectedOption(mappedOption);
      }
    };

    checkIntendedPath();
  }, [location.pathname, isLoggedIn, isTokenChecked, selectedOption]);

  // Read the selected option from chrome.storage when component mounts
  // Add retry logic to handle potential race condition where storage might not be set yet
  // This runs AFTER route-based check to allow route to take priority if intendedPath is cleared
  useEffect(() => {
    if (!isTokenChecked) {
      return;
    }

    if (!isLoggedIn) {
      setSidepanelOptionHydrated(true);
      return;
    }

    // When handleHome already cleared storage and set selectedOption to null,
    // skip readOption to avoid unnecessary retries and loader flashes.
    if (userNavigatedHomeRef.current) {
      return;
    }

    setSidepanelOptionHydrated(false);
    let cancelled = false;

    const readOption = (retryCount = 0) => {
      if (cancelled) return;

      console.log("[SidePanel] readOption called", {
        retryCount,
        currentPath: location.pathname,
        currentSelectedOption: selectedOptionRef.current,
        isLoggedIn,
        isTokenChecked,
      });

      const markHydrated = () => {
        if (!cancelled) setSidepanelOptionHydrated(true);
      };

      // Read both SIDEPANEL_OPTION (new selection) and SIDEPANEL_ACTIVE_OPTION (persisted selection)
      chrome.storage.local.get(
        [StorageKey.SIDEPANEL_OPTION, StorageKey.SIDEPANEL_ACTIVE_OPTION],
        async (result) => {
          if (cancelled) return;

          const newOptionId = result[StorageKey.SIDEPANEL_OPTION];
          const persistedOptionId = result[StorageKey.SIDEPANEL_ACTIVE_OPTION];

          console.log("[SidePanel] readOption storage result", {
            retryCount,
            newOptionId,
            persistedOptionId,
            currentPath: location.pathname,
            currentSelectedOption: selectedOptionRef.current,
          });

          // New selection takes priority (from floating icon click)
          if (newOptionId) {
            console.log(
              "[SidePanel] Setting selectedOption from SIDEPANEL_OPTION",
              {
                newOptionId,
                retryCount,
              },
            );
            setSelectedOption(newOptionId);
            // Also update SIDEPANEL_ACTIVE_OPTION to persist the new selection
            if (typeof chrome !== "undefined" && chrome.storage) {
              chrome.storage.local
                .set({
                  [StorageKey.SIDEPANEL_ACTIVE_OPTION]: newOptionId,
                })
                .catch(console.error);
            }
            // Clear the storage after reading to avoid stale data
            chrome.storage.local.remove(StorageKey.SIDEPANEL_OPTION);
            markHydrated();
            return;
          }

          // Restore from persisted option (e.g. re-opening sidepanel after close)
          // SIDEPANEL_ACTIVE_OPTION survives close, so on fresh re-open at "/"
          // it restores the last active module.
          if (persistedOptionId) {
            console.log(
              "[SidePanel] Setting selectedOption from SIDEPANEL_ACTIVE_OPTION",
              {
                persistedOptionId,
                retryCount,
              },
            );
            setSelectedOption(persistedOptionId);
            markHydrated();
            return;
          }

          // If no explicit option, honor intended path (e.g., /resources, /quiz, /pyqs)
          const intendedPath = await getIntendedPath();
          if (cancelled) return;

          console.log("[SidePanel] Checking intendedPath", {
            intendedPath,
            retryCount,
            currentPath: location.pathname,
          });
          if (intendedPath) {
            // Map intended path to sidepanel option
            const mappedOption = PATH_TO_OPTION_MAP[intendedPath];
            if (mappedOption) {
              console.log(
                "[SidePanel] Setting selectedOption from intendedPath",
                {
                  intendedPath,
                  mappedOption,
                  retryCount,
                },
              );
              setSelectedOption(mappedOption);
              // Clear intended path after using it
              clearIntendedPath().catch(console.error);
              markHydrated();
              return;
            }
          }

          // If no option found and route-based useEffect hasn't set it yet, check route as fallback
          const currentPath = location.pathname;
          const routeMappedOption = PATH_TO_OPTION_MAP[currentPath];
          const currentSelected = selectedOptionRef.current;
          console.log("[SidePanel] Checking route as fallback", {
            currentPath,
            routeMappedOption,
            currentSelectedOption: currentSelected,
            retryCount,
          });
          if (routeMappedOption && currentSelected === null) {
            console.log("[SidePanel] Setting selectedOption from route", {
              currentPath,
              routeMappedOption,
              retryCount,
            });
            setSelectedOption(routeMappedOption);
            markHydrated();
            return;
          }

          if (retryCount < 3) {
            // Retry up to 3 times with increasing delay (50ms, 100ms, 200ms)
            const delay = 50 * Math.pow(2, retryCount);
            console.log("[SidePanel] Retrying readOption", {
              retryCount,
              nextRetryCount: retryCount + 1,
              delay,
            });
            setTimeout(() => readOption(retryCount + 1), delay);
          } else {
            console.log(
              "[SidePanel] All retries exhausted, setting selectedOption to null",
              {
                retryCount,
                currentPath: location.pathname,
                currentSelectedOption: selectedOptionRef.current,
              },
            );
            setSelectedOption(null);
            markHydrated();
          }
        },
      );
    };

    readOption();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, isTokenChecked, location.pathname]); // Re-run when login status or route changes

  // Check onboarding status when resources or Ask Ai is selected and user has token
  useEffect(() => {
    const checkOnboardingForProtectedModules = async () => {
      const isResourcesSelected =
        selectedOption === SidepanelOptionId.RESOURCES;
      const isAskAiSelected = selectedOption === SidepanelOptionId.ASK_AI;

      if (
        (isResourcesSelected || isAskAiSelected) &&
        isLoggedIn &&
        isTokenChecked
      ) {
        setIsCheckingOnboarding(true);
        try {
          const onboardingStatus = await authService.checkOnboardingStatus();

          const completed = onboardingStatus.hasOnboardingData === true;
          setHasCompletedOnboarding(completed);

          if (!completed) {
            // Store intended path and redirect to onboarding
            await setIntendedPath(
              isResourcesSelected ? "/resources" : "/ask-ai",
            );
            navigate("/onboarding");
          }
        } catch (error) {
          console.error(
            "SidePanel: Error checking onboarding status from api service:",
            error,
          );
          setHasCompletedOnboarding(false);
        } finally {
          setIsCheckingOnboarding(false);
        }
      }
    };

    checkOnboardingForProtectedModules();
  }, [selectedOption, isLoggedIn, isTokenChecked, navigate]);

  // Setup bridge to receive events from background and publish to PubSub
  useSocketEventsFromBackground();

  // Load persisted state on mount
  useEffect(() => {
    const loadState = async () => {
      const savedState = await loadLatestPollState();
      if (savedState) {
        // Check if result was received while sidepanel was closed
        if (savedState.hasResultAvailable && savedState.resultData) {
          const resultData = savedState.resultData;
          const currentUserId = await getCurrentUserId();
          const socketData = {
            data: {
              result: resultData,
              leaderboard: resultData.leaderboard || [],
            },
          } as SocketPollResultData;

          const userSubmittedAnswer = getUserSubmittedAnswerFromSocket(
            socketData,
            currentUserId,
          );

          const userSubmittedOptionId = userSubmittedAnswer?.optionId;
          const userSubmittedIntegerValue = userSubmittedAnswer?.integerValue;

          // Get user's answer label directly from socket event (for display)
          const userAnswerLabelFromSocketData = getUserAnswerLabelFromSocket(
            socketData,
            currentUserId,
          );

          // Transform socket data
          const fullLeaderboardData = transformSocketResultToLeaderboard(
            socketData,
            currentUserId,
          );
          const topFiveResponses = getTopResponses(fullLeaderboardData, 5);
          const userEntry = getCurrentUserEntry(
            fullLeaderboardData,
            currentUserId,
          );

          // Determine if user actually submitted based on leaderboard entry
          // (more reliable than savedState.isSubmitted for minimal state)
          const userDidSubmit = !!userEntry || savedState.isSubmitted;

          const isCorrect = userDidSubmit
            ? checkUserAnswer(
                socketData,
                userSubmittedOptionId,
                userSubmittedIntegerValue || "",
              )
            : false;
          const hasCorrectStudents = checkHasCorrectAnswers({
            data: { result: resultData },
          } as SocketPollResultData);

          // Extract poll options from result data if not in saved state (minimal state case)
          let pollOptionsToSet = savedState.pollOptions || [];
          const correctOptionIds = Array.isArray(resultData.correctOption)
            ? resultData.correctOption
            : [];

          if (
            (!pollOptionsToSet || pollOptionsToSet.length === 0) &&
            resultData.pollOptions
          ) {
            pollOptionsToSet = resultData.pollOptions.map((option: any) => ({
              id: option.optionId,
              label:
                option.optionLabel ||
                option.optionDescription ||
                `Option ${option.optionId}`,
              value: `option-${option.optionId}`,
              isCorrect: correctOptionIds.includes(option.optionId),
            }));
          }

          // Set correct option label for display in error messages (only when restoring state after sidepanel was closed)
          // Handle INTEGER polls (which don't have pollOptions)
          if (resultData.type === "INTEGER" && correctOptionIds.length > 0) {
            const label = String(correctOptionIds[0]);
            setCorrectOptionLabel(label);
          } else if (
            correctOptionIds.length > 0 &&
            resultData.type !== "INTEGER" &&
            pollOptionsToSet.length > 0
          ) {
            // For MCQ polls, format the labels
            const correctLabels = correctOptionIds.map(
              (id: string | number) => {
                const opt = pollOptionsToSet.find((o) => o.id === id);
                return opt?.label || String(id);
              },
            );

            if (correctLabels.length === 1) {
              setCorrectOptionLabel(correctLabels[0]);
            } else if (correctLabels.length === 2) {
              const label = `${correctLabels[0]} & ${correctLabels[1]}`;
              setCorrectOptionLabel(label);
            } else {
              const lastLabel = correctLabels[correctLabels.length - 1];
              const firstLabels = correctLabels.slice(0, -1).join(", ");
              const label = `${firstLabels} & ${lastLabel}`;
              setCorrectOptionLabel(label);
            }
          }

          // Set result state
          setPollSeqNumber(
            savedState.pollSeqNumber ??
              (typeof resultData?.pollSeqNumber === "number"
                ? resultData.pollSeqNumber
                : undefined),
          );
          setQuestionType(savedState.questionType || resultData.type);
          setPollOptions(pollOptionsToSet);

          // CRITICAL: Use server-submitted answer from socket, not local storage
          // Convert server optionId to the format expected by state
          //
          // EDGE CASE: If leaderboard is empty (user answered incorrectly), userSubmittedOptionId will be undefined.
          // In such cases, use saved local state as fallback.
          if (userSubmittedOptionId !== undefined) {
            if (Array.isArray(userSubmittedOptionId)) {
              setSelectedOptionIds(userSubmittedOptionId);
            } else {
              setSelectedOptionIds([userSubmittedOptionId]);
            }
          } else {
            if (
              savedState.selectedOptionIds &&
              savedState.selectedOptionIds.length > 0 &&
              userDidSubmit
            ) {
              setSelectedOptionIds(savedState.selectedOptionIds);
            } else {
              setSelectedOptionIds([]);
            }
          }

          // Use server-submitted integer value if available
          // EDGE CASE: For INTEGER polls, if leaderboard is empty (user answered incorrectly),
          // userSubmittedIntegerValue will be undefined and we'll use empty string
          // This is acceptable as we have no server data for incorrect INTEGER answers
          if (
            resultData.type === "INTEGER" &&
            userSubmittedIntegerValue === undefined &&
            savedState.integerValue
          ) {
            setIntegerValue(savedState.integerValue);
          } else {
            setIntegerValue(userSubmittedIntegerValue || "");
          }

          // Store user answer label from socket for display
          setUserAnswerLabelFromSocket(userAnswerLabelFromSocketData);

          setShowPoll(true);
          setIsPollLive(true); // This is a live poll from saved state
          setPollId(savedState.pollId);
          setIsSubmitted(userDidSubmit);
          setIsAwaitingResult(false);
          // Show correct/wrong based on whether user submitted
          if (!userDidSubmit) {
            // User didn't submit - show wrong answer with "You didn't answer"
            setShowCorrectAnswer(false);
            setShowWrongAnswer(true);
          } else if (isCorrect) {
            setShowCorrectAnswer(true);
            setShowWrongAnswer(false);
          } else {
            setShowCorrectAnswer(false);
            setShowWrongAnswer(true);
          }
          setShowLeaderboard(false);

          // Track result page viewed
          (async () => {
            try {
              const pollType = getPollType(isPollLive);
              const poll = getPollTitle(questionType);
              const options = formatPollOptions(pollOptionsToSet);
              const optionSelected =
                questionType === POLL_QUESTION_TYPE.INTEGER
                  ? savedState.integerValue || ""
                  : getSelectedOptionLabel(selectedOptionIds, pollOptionsToSet);
              const result = getPollResult(isCorrect);

              await trackGaEvent(GAEventName.PI_LENS_POLL_ACTION, {
                poll_type: pollType,
                poll,
                options,
                question_type: getQuestionTypeForTracking(questionType),
                no_of_options: getNumberOfOptions(pollOptionsToSet),
                action: "result_page_viewed",
                option_selected: optionSelected,
                result,
              });
            } catch (error) {
              console.error(
                "[Sidepanel] ❌ Error tracking result page viewed:",
                error,
              );
            }
          })();
          setHasCorrectAnswers(hasCorrectStudents);
          setTopResponses(topFiveResponses);
          setFullLeaderboard(fullLeaderboardData);
          setCurrentUserEntry(userEntry);

          // When current user not in poll_result leaderboard, fetch their result from show-user-result API
          // Use canonical resolver (USER_DETAILS/TOKEN) so fallback runs when local "user" store is unavailable
          if (!userEntry && resultData.pollId) {
            getLeaderboardUserId().then((userId) => {
              if (userId) {
                fetchShowUserResult(resultData.pollId, userId).then((entry) => {
                  if (entry) setCurrentUserEntry(entry);
                });
              }
            });
          }

          // Timer is not relevant when result is available (poll already ended)
          setTimerDuration(0);
          setElapsedTime(undefined);
          setPollStartTime(null);
        } else {
          // Normal state restoration
          setPollSeqNumber(savedState.pollSeqNumber);
          setQuestionType(savedState.questionType);
          setPollOptions(savedState.pollOptions);
          setSelectedOptionIds(savedState.selectedOptionIds);
          setIntegerValue(savedState.integerValue);
          setShowCorrectAnswer(savedState.showCorrectAnswer);
          setShowWrongAnswer(savedState.showWrongAnswer);
          setShowLeaderboard(savedState.showLeaderboard);
          setHasCorrectAnswers(savedState.hasCorrectAnswers);
          setShowPoll(savedState.showPoll);
          setPollId(savedState.pollId);
          setIsAwaitingResult(savedState.isAwaitingResult);
          setTopResponses(savedState.topResponses);
          setFullLeaderboard(savedState.fullLeaderboard);
          setCurrentUserEntry(savedState.currentUserEntry);
          setIsSubmitted(savedState.isSubmitted);

          // When current user not in saved leaderboard, fetch their result from show-user-result API
          // Use canonical resolver (USER_DETAILS/TOKEN) so fallback runs when local "user" store is unavailable
          if (
            !savedState.currentUserEntry &&
            savedState.pollId &&
            (savedState.showCorrectAnswer || savedState.showWrongAnswer)
          ) {
            getLeaderboardUserId().then((userId) => {
              if (userId) {
                fetchShowUserResult(savedState.pollId!, userId).then(
                  (entry) => {
                    if (entry) setCurrentUserEntry(entry);
                  },
                );
              }
            });
          }

          // Restore timer with remaining time calculation
          if (savedState.pollStartTime && savedState.timerDuration > 0) {
            const currentTime = Date.now();
            const elapsed = (currentTime - savedState.pollStartTime) / 1000; // elapsed in seconds
            const remaining = Math.max(0, savedState.timerDuration - elapsed);

            if (remaining > 0) {
              setPollStartTime(savedState.pollStartTime);
              setTimerDuration(remaining);
              setOriginalDuration(savedState.timerDuration);
              // Calculate elapsed time from saved state
              const savedElapsed = savedState.timerDuration - remaining;
              setElapsedTime(savedElapsed > 0 ? savedElapsed : undefined);
            } else {
              // Timer expired while sidepanel was closed
              setTimerDuration(0);
              setElapsedTime(undefined);
              setPollStartTime(null);
              // If poll was submitted, show awaiting result; otherwise also show awaiting result since timer expired
              setIsAwaitingResult(true);
              // Disable options when timer expires
              if (!savedState.isSubmitted) {
                setIsSubmitted(true); // Prevent further submissions
              }
            }
          } else {
            setTimerDuration(savedState.timerDuration);
            setElapsedTime(undefined); // Fresh poll, no elapsed time
            setPollStartTime(savedState.pollStartTime || null);
          }
        }
      }
      setIsStateLoaded(true);
    };
    loadState();
  }, []);

  // Check for LATEST_POLL_START and LATEST_POLL_STOP_EXPIRY when polls option is selected
  useEffect(() => {
    const checkLatestPollEvents = async () => {
      // Only check if polls option is selected and state is loaded
      if (selectedOption !== SidepanelOptionId.POLLS || !isStateLoaded) {
        return;
      }

      // Wait for handlePollEventRef to be set (with retry logic)
      let retryCount = 0;
      const maxRetries = 10;
      const checkRef = async () => {
        if (handlePollEventRef.current) {
          try {
            const result = await chrome.storage.local.get([
              "LATEST_POLL_START",
              "LATEST_POLL_STOP_EXPIRY",
            ]);
            const latestPollStart = result.LATEST_POLL_START;
            const latestPollStopExpiry = result.LATEST_POLL_STOP_EXPIRY;

            // Process stop_expiry first (if exists), then start
            // This ensures we show the correct state if poll expired
            if (
              latestPollStopExpiry &&
              latestPollStopExpiry.operation === "stop_expiry"
            ) {
              // Process the poll stop_expiry event using handlePollEvent
              await handlePollEventRef.current(latestPollStopExpiry);

              // Clear LATEST_POLL_STOP_EXPIRY after processing
              await chrome.storage.local.remove("LATEST_POLL_STOP_EXPIRY");
            }

            if (latestPollStart && latestPollStart.operation === "start") {
              // Process the poll start event using handlePollEvent
              await handlePollEventRef.current(latestPollStart);

              // Clear LATEST_POLL_START after processing
              await chrome.storage.local.remove("LATEST_POLL_START");
            }
          } catch (error) {
            console.error(
              "[SidePanel] ❌ Error checking latest poll events:",
              error,
            );
          }
        } else if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(checkRef, 50);
        }
      };

      // Start checking after a small delay
      setTimeout(checkRef, 50);
    };

    checkLatestPollEvents();
  }, [selectedOption, isStateLoaded]);

  // Save state whenever it changes (per poll ID)
  useEffect(() => {
    // Only save if state has been loaded AND we have a pollId
    if (!isStateLoaded || !pollId) return;

    // Only save if there's actually a poll state worth saving
    if (
      !showPoll &&
      !showCorrectAnswer &&
      !showWrongAnswer &&
      !showLeaderboard &&
      !isAwaitingResult
    ) {
      return; // Don't save empty state
    }

    // When timer completed (duration=0) and awaiting result, save 0 so restore doesn't recompute countdown
    // Use timerCompletedRef to persist correct state even if React hasn't re-rendered yet (e.g. user closes quickly)
    const durationToSave =
      timerCompletedRef.current || (timerDuration === 0 && isAwaitingResult)
        ? 0
        : (originalDuration ??
          (pollStartTime && timerDuration > 0
            ? timerDuration + (Date.now() - pollStartTime) / 1000
            : timerDuration));

    const stateToSave: Partial<PersistedPollState> = {
      pollSeqNumber,
      questionType,
      pollOptions,
      selectedOptionIds,
      integerValue,
      showCorrectAnswer,
      showWrongAnswer,
      showLeaderboard,
      hasCorrectAnswers,
      showPoll,
      timerDuration: durationToSave, // Store full duration for restore
      pollStartTime: pollStartTime || undefined, // Store start time for timer calculation
      pollId,
      scheduleId: scheduleId || undefined, // Include scheduleId for filtering
      isAwaitingResult: timerCompletedRef.current || isAwaitingResult,
      topResponses,
      fullLeaderboard,
      currentUserEntry,
      isSubmitted, // Do NOT override with timerCompletedRef - user may not have clicked Submit
    };
    savePollState(pollId, stateToSave, scheduleId);
    if (timerCompletedRef.current) {
      timerCompletedRef.current = false;
    }
  }, [
    isStateLoaded,
    pollSeqNumber,
    questionType,
    pollOptions,
    selectedOptionIds,
    integerValue,
    showCorrectAnswer,
    showWrongAnswer,
    showLeaderboard,
    hasCorrectAnswers,
    showPoll,
    timerDuration,
    originalDuration,
    pollStartTime,
    pollId,
    scheduleId,
    isAwaitingResult,
    topResponses,
    fullLeaderboard,
    currentUserEntry,
    isSubmitted,
  ]);

  // Helper: fetch and apply active poll using scheduleId (preferred)
  const fetchAndApplyActivePoll = useCallback(async () => {
    // Prefer scheduleId as backend expects scheduleId in entity URL
    const entityId = scheduleId;

    if (!entityId) {
      return;
    }

    try {
      setIsPollApiLoading(true);
      const activePoll = await pollApiService.getActivePoll(entityId);
      if (activePoll && (activePoll.pollId || activePoll._id)) {
        // Process active poll similar to poll start event
        // Format the data to match socket event format
        const pollEventData = {
          operation: "start",
          pollId: activePoll.pollId || activePoll._id,
          data: activePoll,
          room: scheduleId ? `poll_${scheduleId}_room` : undefined,
        };

        // Process the active poll by calling handlePollEvent via ref
        if (handlePollEventRef.current) {
          await handlePollEventRef.current(pollEventData).catch((error) => {
            console.error(
              "[SidePanel] ❌ Error processing active poll:",
              error,
            );
          });
        }
      } else {
        console.log("[SidePanel] ℹ️ No active poll found");
      }
    } catch (error) {
      console.error("[SidePanel] ❌ Error fetching active poll:", error);
    } finally {
      setIsPollApiLoading(false);
    }
  }, [pollId, scheduleId]);

  /**
   * Extract SCHEDULE entity state from video entity data
   */
  const extractScheduleEntityState = useCallback((): string | null => {
    if (!videoEntity?.entities) {
      return null;
    }

    const scheduleEntity = videoEntity.entities.find(
      (entity: any) => entity?.type === "SCHEDULE",
    );

    return scheduleEntity?.state || null;
  }, [videoEntity]);

  // Show sidePanel loader when entity state is IN_PROCESS AND API is loading
  useEffect(() => {
    // Only show loader when polls tab is selected
    if (selectedOption !== SidepanelOptionId.POLLS) {
      setIsSidepanelLoading(false);
      return;
    }

    const entityState = extractScheduleEntityState();
    const shouldShowLoader = entityState === "IN_PROCESS" && isPollApiLoading;

    console.log("[Polls] SidePanel loader state", {
      entityState,
      isPollApiLoading,
      shouldShowLoader,
    });

    setIsSidepanelLoading(shouldShowLoader);
  }, [
    selectedOption,
    extractScheduleEntityState,
    isPollApiLoading,
    setIsSidepanelLoading,
  ]);

  console.log("Roope selectedOption", selectedOption);

  // Fetch scheduleId from video entity when user joins YouTube video
  // This is needed when user joins AFTER poll has started
  useEffect(() => {
    const fetchScheduleIdFromVideo = async () => {
      // Only fetch if we don't have scheduleId yet and polls tab is selected
      if (scheduleId || selectedOption !== SidepanelOptionId.POLLS) {
        return;
      }

      // Wait until state is loaded
      if (!isStateLoaded) {
        return;
      }

      try {
        // Get current YouTube video ID
        let videoId: string | null = null;

        // Try to get from chrome.tabs (for sidepanel context)
        if (typeof chrome !== "undefined" && chrome.tabs) {
          try {
            const tabs = await chrome.tabs.query({
              active: true,
              currentWindow: true,
            });
            if (tabs.length > 0 && tabs[0].url) {
              videoId = getVideoIdFromUrl(tabs[0].url);
            }
          } catch (error) {
            console.log("[SidePanel] Error getting videoId from tabs:", error);
          }
        }

        if (!videoId) {
          return;
        }

        // 🔍 First, try to use CURRENT_VIDEO_ENTITY from chrome.storage.local
        let videoEntityResponse: any | null = null;
        if (typeof chrome !== "undefined" && chrome.storage?.local) {
          try {
            const stored = await chrome.storage.local.get(
              "CURRENT_VIDEO_ENTITY",
            );
            const storedEntity = stored?.CURRENT_VIDEO_ENTITY;

            // Use cached entity if videoId matches
            if (
              storedEntity?.videoId === videoId &&
              storedEntity?.videoEntity
            ) {
              videoEntityResponse = storedEntity.videoEntity;
            }
          } catch (storageError) {
            console.warn(
              "[SidePanel] ⚠️ Failed to read CURRENT_VIDEO_ENTITY, will fallback to API:",
              storageError,
            );
          }
        }

        // If not in cache, call API as a fallback (first-time / race-case)
        if (!videoEntityResponse) {
          try {
            videoEntityResponse = await getVideoEntity(videoId);
          } catch (error: any) {
            console.error("[SidePanel] ❌ Error fetching video entity:", error);
            // If token not available, skip this API call
            if (error?.message?.includes("Token not available")) {
              console.log(
                "[SidePanel] ⏭️ Skipping video-entity API call - token not available",
              );
              return;
            }
            throw error;
          }
        }

        if (
          videoEntityResponse?.success &&
          videoEntityResponse?.data?.entities
        ) {
          // Find SCHEDULE entity
          const scheduleEntity = videoEntityResponse.data.entities.find(
            (entity: any) => entity.type === "SCHEDULE",
          );

          if (scheduleEntity && scheduleEntity.type_id) {
            const extractedScheduleId = scheduleEntity.type_id;
            setScheduleId(extractedScheduleId);

            // Immediately call fetchAndApplyActivePoll after setting scheduleId
            // Check if we should fetch active poll (no visible poll state)
            const hasVisiblePollState =
              showPoll ||
              showCorrectAnswer ||
              showWrongAnswer ||
              showLeaderboard ||
              isAwaitingResult;

            if (!hasVisiblePollState) {
              // Use the extracted scheduleId directly to call getActivePoll API
              try {
                setIsPollApiLoading(true);
                const activePoll =
                  await pollApiService.getActivePoll(extractedScheduleId);
                if (activePoll && (activePoll.pollId || activePoll._id)) {
                  // Process active poll similar to poll start event
                  const pollEventData = {
                    operation: "start",
                    pollId: activePoll.pollId || activePoll._id,
                    data: activePoll,
                    room: `poll_${extractedScheduleId}_room`,
                  };

                  // Wait for handlePollEventRef to be available (with retry)
                  let retryCount = 0;
                  const maxRetries = 10;
                  const processPoll = async () => {
                    if (handlePollEventRef.current) {
                      await handlePollEventRef
                        .current(pollEventData)
                        .catch((error) => {
                          console.error(
                            "[SidePanel] ❌ Error processing active poll:",
                            error,
                          );
                        });
                    } else if (retryCount < maxRetries) {
                      retryCount++;
                      console.log(
                        `[SidePanel] ⏳ Waiting for handlePollEventRef (retry ${retryCount}/${maxRetries})`,
                      );
                      setTimeout(processPoll, 100);
                    } else {
                      console.error(
                        "[SidePanel] ❌ handlePollEventRef not available after retries",
                      );
                    }
                  };

                  processPoll();
                } else {
                  console.log("[SidePanel] ℹ️ No active poll found");
                }
              } catch (error) {
                console.error(
                  "[SidePanel] ❌ Error calling getActivePoll API:",
                  error,
                );
              } finally {
                setIsPollApiLoading(false);
              }
            } else {
              console.log(
                "[SidePanel] ⏸️ Poll state already visible, skipping active poll fetch",
              );
            }
          } else {
            console.log(
              "[SidePanel] ⚠️ No SCHEDULE entity found in video entity",
            );
          }
        }
      } catch (error) {
        console.error(
          "[SidePanel] ❌ Error fetching scheduleId from video entity:",
          error,
        );
      }
    };

    fetchScheduleIdFromVideo();
  }, [
    selectedOption,
    scheduleId,
    isStateLoaded,
    showPoll,
    showCorrectAnswer,
    showWrongAnswer,
    showLeaderboard,
    isAwaitingResult,
  ]);

  // When sidepanel (Polls tab) opens, try to fetch any already active poll
  // This covers the case where:
  // - Teacher ne poll start kar diya ho
  // - User sidepanel baad mein open kare (socket already connected ho sakta hai)
  // - Ya socket se start event miss ho gaya ho
  // - User joins YouTube video AFTER poll has started
  useEffect(() => {
    if (selectedOption !== SidepanelOptionId.POLLS) {
      return;
    }

    // Wait until initial persisted poll state (if any) is loaded
    if (!isStateLoaded) {
      return;
    }

    // If we already have some poll UI / result / awaiting state,
    // then active poll already handled; no need to re-fetch.
    const hasVisiblePollState =
      showPoll ||
      showCorrectAnswer ||
      showWrongAnswer ||
      showLeaderboard ||
      isAwaitingResult;

    if (hasVisiblePollState) {
      return;
    }

    // Wait for scheduleId to be available before fetching active poll
    if (!scheduleId) {
      return;
    }

    // Sidepanel just opened on Polls with no current poll UI -> try active-poll API
    fetchAndApplyActivePoll();
  }, [
    selectedOption,
    isStateLoaded,
    scheduleId,
    showPoll,
    showCorrectAnswer,
    showWrongAnswer,
    showLeaderboard,
    isAwaitingResult,
    fetchAndApplyActivePoll,
  ]);

  // Define socket event handlers

  const handleSocketConnected = useCallback(
    (data: any) => {
      console.log("[SidePanel] 🔗 Socket connected:", data);
      // On first connect, try to fetch any already-active poll for this schedule
      fetchAndApplyActivePoll();
    },
    [fetchAndApplyActivePoll],
  );

  const handleSocketDisconnect = useCallback((data: any) => {
    console.log("[SidePanel] 🔗 Socket disconnected:", data);
    // Handle socket disconnect
  }, []);

  const handleSocketReconnect = useCallback(
    async (data: any) => {
      console.log("[SidePanel] 🔗 Socket reconnecting:", data);

      // On reconnect, also try to fetch any active poll (using scheduleId/pollId)
      await fetchAndApplyActivePoll();
    },
    [fetchAndApplyActivePoll],
  );

  const handleSocketError = useCallback((data: any) => {
    console.log("[SidePanel] 🔗 Socket error:", data);
    // Handle socket error
  }, []);

  const handlePollEvent = useCallback(
    async (data: any) => {
      // Extract scheduleId from room name if available (format: "poll_{scheduleId}_room")
      if (data?.room && !scheduleId) {
        const roomMatch = data.room.match(/poll_([a-f0-9]{24})_room/);
        if (roomMatch && roomMatch[1]) {
          const extractedScheduleId = roomMatch[1];
          setScheduleId(extractedScheduleId);
        }
      }

      // Handle poll start event
      if (data?.operation === "start" && data?.data) {
        const pollData = data.data;

        // Set poll ID first
        const newPollId = pollData.pollId || pollData._id;

        // Skip if we're already showing this poll with active state (avoid resetting timer on duplicate events)
        if (currentPollIdRef.current === newPollId && pollActiveRef.current) {
          return;
        }

        // Try to load saved state for this specific poll ID FIRST (before clearing)
        const savedState = await loadPollState(newPollId);

        // Clear old poll states for this schedule only (preserves states from other videos/classes)
        // Exclude the current pollId to prevent losing state we're about to restore
        await clearAllOldPollStates(scheduleId, newPollId);

        if (savedState) {
          // Restore state for this poll
          setPollSeqNumber(savedState.pollSeqNumber);
          setQuestionType(savedState.questionType);
          setPollOptions(savedState.pollOptions);
          setSelectedOptionIds(savedState.selectedOptionIds);
          setIntegerValue(savedState.integerValue);
          setShowCorrectAnswer(savedState.showCorrectAnswer);
          setShowWrongAnswer(savedState.showWrongAnswer);
          setShowLeaderboard(savedState.showLeaderboard);
          setHasCorrectAnswers(savedState.hasCorrectAnswers);
          setShowPoll(savedState.showPoll);
          setPollId(savedState.pollId);
          setIsAwaitingResult(savedState.isAwaitingResult);
          setTopResponses(savedState.topResponses);
          setFullLeaderboard(savedState.fullLeaderboard);
          setCurrentUserEntry(savedState.currentUserEntry);
          setIsSubmitted(savedState.isSubmitted);

          // Restore timer with remaining time calculation
          if (savedState.pollStartTime && savedState.timerDuration > 0) {
            const currentTime = Date.now();
            const elapsed = (currentTime - savedState.pollStartTime) / 1000;
            const remaining = Math.max(0, savedState.timerDuration - elapsed);

            if (remaining > 0) {
              setPollStartTime(savedState.pollStartTime);
              setTimerDuration(remaining);
              setOriginalDuration(savedState.timerDuration);
              // Calculate elapsed time from saved state
              const savedElapsed = savedState.timerDuration - remaining;
              setElapsedTime(savedElapsed > 0 ? savedElapsed : undefined);
            } else {
              // Timer expired
              setTimerDuration(0);
              setElapsedTime(undefined);
              setPollStartTime(null);
              setIsAwaitingResult(true);
              // Disable options when timer expires
              if (!savedState.isSubmitted) {
                setIsSubmitted(true); // Prevent further submissions
              }
            }
          } else {
            setTimerDuration(savedState.timerDuration);
            setPollStartTime(savedState.pollStartTime || null);
          }
        } else {
          // Fresh poll - setup new state
          // Map poll type from backend format to component format
          const typeMap: Record<string, PollQuestionType> = {
            SINGLE: "single",
            MULTIPLE: "multiple",
            INTEGER: "integer",
            VOTE: "vote",
          };

          const mappedType = typeMap[pollData.type] || "single";
          // Use expiryDuration from poll data, default to 0 for timeless polls
          const newTimerDuration = pollData.expiryDuration || 0;

          // Map poll options from backend format to component format
          let mappedOptions: PollOption[] = [];
          if (pollData.pollOptions && Array.isArray(pollData.pollOptions)) {
            const correctOptionIds = Array.isArray(pollData.correctOption)
              ? pollData.correctOption
              : [];

            mappedOptions = pollData.pollOptions.map((option: any) => ({
              id: option.optionId,
              label: getOptionLabel(
                option.optionId,
                option.optionLabel,
                option.optionDescription,
              ),
              value: `option-${option.optionId}`,
              isCorrect: correctOptionIds.includes(option.optionId),
            }));
          }

          // Set fresh state for new poll
          // Prefer serverTime (from backend) to calculate elapsed time, to avoid client clock drift issues
          const serverPollStartTime = pollData.pollStartTime; // seconds (Unix)
          const serverTime = pollData.serverTime; // seconds (Unix, from API)

          let elapsedSinceServerStart = 0;
          let remainingTime = newTimerDuration;

          if (
            serverTime &&
            serverPollStartTime &&
            newTimerDuration &&
            newTimerDuration > 0
          ) {
            // All values in seconds – purely server based
            const elapsedOnServer = Math.max(
              0,
              serverTime - serverPollStartTime,
            );
            elapsedSinceServerStart = elapsedOnServer;
            remainingTime = Math.max(0, newTimerDuration - elapsedOnServer);
          } else if (
            serverPollStartTime &&
            newTimerDuration &&
            newTimerDuration > 0
          ) {
            // No serverTime but we have pollStartTime - use client time as fallback
            // Convert current time to Unix seconds
            const currentUnixSeconds = Math.floor(Date.now() / 1000);
            const elapsedOnClient = Math.max(
              0,
              currentUnixSeconds - serverPollStartTime,
            );
            elapsedSinceServerStart = elapsedOnClient;
            remainingTime = Math.max(0, newTimerDuration - elapsedOnClient);
          } else if (newTimerDuration > 0) {
            // No timing data at all - treat as fresh poll starting now
            elapsedSinceServerStart = 0;
            remainingTime = newTimerDuration;
          } else {
            // No timing data – treat as timeless or immediate
            elapsedSinceServerStart = 0;
            remainingTime = newTimerDuration;
          }

          // Check if poll has already expired (only for timed polls)
          // For timeless polls (newTimerDuration === 0), never consider them expired
          const hasExpired = newTimerDuration > 0 && remainingTime <= 0;

          setQuestionType(mappedType);
          setPollId(newPollId);
          setPollSeqNumber(
            typeof pollData.pollSeqNumber === "number"
              ? pollData.pollSeqNumber
              : undefined,
          );
          // Set timer duration to remaining time, not full duration
          setTimerDuration(remainingTime);
          setOriginalDuration(newTimerDuration);
          // Store elapsed time for timer sync
          setElapsedTime(
            elapsedSinceServerStart > 0 ? elapsedSinceServerStart : undefined,
          );
          // For client-side restoration: pollStartTime must represent when poll actually started
          setPollStartTime(
            newTimerDuration > 0
              ? Date.now() - elapsedSinceServerStart * 1000
              : null,
          );
          setPollOptions(mappedOptions);
          setSelectedOptionIds([]);
          setIntegerValue("");
          setShowCorrectAnswer(false);
          setShowWrongAnswer(false);
          setShowLeaderboard(false);

          // Track poll displayed event (pi_lens_polls_view)
          (async () => {
            try {
              const pollType = getPollType(isPollLive);
              const options = formatPollOptions(mappedOptions);

              await trackGaEvent(GAEventName.PI_LENS_POLLS_VIEW, {
                poll_type: pollType,
                options,
              });
            } catch (error) {
              console.error(
                "[Sidepanel] ❌ Error tracking poll displayed:",
                error,
              );
            }
          })();

          // If poll has expired (only for timed polls), show awaiting result state
          // For timeless polls, never set isAwaitingResult or isSubmitted
          if (hasExpired) {
            setIsAwaitingResult(true);
            setIsSubmitted(true); // Disable options by marking as submitted
          } else {
            setIsAwaitingResult(false);
            setIsSubmitted(false);
          }

          setTopResponses([]);
          setFullLeaderboard([]);
          setCurrentUserEntry(undefined);
          setCorrectOptionLabel("");
          setUserAnswerLabelFromSocket("");
          setShowPoll(true);
          setIsPollLive(true); // This is a live poll from socket event

          // Track poll viewed event
          (async () => {
            try {
              const pollType = getPollType(isPollLive);
              const poll = getPollTitle(mappedType);
              const options = formatPollOptions(mappedOptions);

              await trackGaEvent(GAEventName.PI_LENS_POLL_ACTION, {
                poll_type: pollType,
                poll,
                options,
                question_type: getQuestionTypeForTracking(mappedType),
                no_of_options: getNumberOfOptions(mappedOptions),
                action: "viewed",
              });
            } catch (error) {
              console.error(
                "[Sidepanel] ❌ Error tracking poll viewed:",
                error,
              );
            }
          })();
        }
      }

      // Handle poll stop/expiry event - show awaiting result and stop timer
      if (data?.operation === "stop_expiry" && data?.pollId) {
        const expiredPollId = data.pollId;

        // If we're currently showing this poll, stop timer and set awaiting result
        if (
          currentPollIdRef.current === expiredPollId &&
          pollActiveRef.current
        ) {
          setTimerDuration(0);
          setElapsedTime(undefined);
          setPollStartTime(null);
          setIsAwaitingResult(true);
          timerCompletedRef.current = true;
        }

        // Try to load saved state for this poll ID
        let savedState = await loadPollState(expiredPollId);

        // If no state found for this specific poll, try loading latest poll state
        if (!savedState) {
          savedState = await loadLatestPollState();

          // Only use it if it matches the expired poll ID
          if (savedState && savedState.pollId !== expiredPollId) {
            savedState = null;
          }
        }

        if (savedState) {
          // Restore all poll data
          setPollSeqNumber(savedState.pollSeqNumber);
          setQuestionType(savedState.questionType);
          setPollOptions(savedState.pollOptions);
          setSelectedOptionIds(savedState.selectedOptionIds);
          setIntegerValue(savedState.integerValue);
          setShowCorrectAnswer(savedState.showCorrectAnswer);
          setShowWrongAnswer(savedState.showWrongAnswer);
          setShowLeaderboard(savedState.showLeaderboard);
          setHasCorrectAnswers(savedState.hasCorrectAnswers);
          setShowPoll(true); // Show poll even if it was closed
          setIsPollLive(true); // This is a live poll from saved state
          setPollId(savedState.pollId);
          setTopResponses(savedState.topResponses);
          setFullLeaderboard(savedState.fullLeaderboard);
          setCurrentUserEntry(savedState.currentUserEntry);
          setIsSubmitted(savedState.isSubmitted);

          // Set awaiting result state
          setIsAwaitingResult(true);

          // Stop timer and persist for correct save/restore on close + reopen
          setTimerDuration(0);
          setElapsedTime(undefined);
          setPollStartTime(null);
          timerCompletedRef.current = true;
        }
        // NOTE: If no saved state exists, do NOT show awaiting result screen
        // because the user wasn't participating in that poll (no poll options to display)
      }

      // Handle poll result event
      if (data?.operation === "result" && data?.data?.result) {
        const socketData = data as SocketPollResultData;
        const resultData = socketData.data.result;

        // Update pollSeqNumber from result (in case not set from start)
        if (typeof resultData.pollSeqNumber === "number") {
          setPollSeqNumber(resultData.pollSeqNumber);
        }

        // CRITICAL: Always ensure poll is visible when result comes
        setShowPoll(true);
        setIsPollLive(true); // This is a live poll result from socket

        // Get current user ID from storage/auth first (needed for leaderboard)
        const currentUserId = await getCurrentUserId();

        // Transform socket data using utilities
        const fullLeaderboardData = transformSocketResultToLeaderboard(
          socketData,
          currentUserId,
        );

        const topFiveResponses = getTopResponses(fullLeaderboardData, 5);

        const userEntry = getCurrentUserEntry(
          fullLeaderboardData,
          currentUserId,
        );

        // When current user not in poll_result leaderboard, fetch their result from show-user-result API
        // Use canonical resolver (USER_DETAILS/TOKEN) so fallback runs when local "user" store is unavailable
        if (!userEntry && resultData.pollId) {
          getLeaderboardUserId().then((userId) => {
            if (userId) {
              fetchShowUserResult(resultData.pollId, userId).then((entry) => {
                if (entry) setCurrentUserEntry(entry);
              });
            }
          });
        }

        // Handle correct option label for INTEGER polls (which don't have pollOptions)
        const correctOptionIds = Array.isArray(resultData.correctOption)
          ? resultData.correctOption
          : [];

        // For INTEGER polls, set correct option label directly
        if (resultData.type === "INTEGER" && correctOptionIds.length > 0) {
          const label = String(correctOptionIds?.[0]);
          setCorrectOptionLabel(label);
        }

        // Update poll options with vote counts from result (only for MCQ polls)
        if (resultData.pollOptions && Array.isArray(resultData.pollOptions)) {
          const updatedOptions: PollOption[] = resultData.pollOptions.map(
            (option: any) => ({
              id: option.optionId,
              label: getOptionLabel(
                option.optionId,
                option.optionLabel,
                option.optionDescription,
              ),
              value: `option-${option.optionId}`,
              isCorrect: correctOptionIds.includes(option.optionId),
            }),
          );

          // Update options state immediately
          setPollOptions(updatedOptions);

          // Set correct option label for MCQ polls
          if (correctOptionIds.length > 0 && resultData.type !== "INTEGER") {
            // For MCQ, format the labels
            const correctLabels = correctOptionIds.map((id) => {
              const opt = updatedOptions.find((o) => o.id === id);
              return opt?.label || String(id);
            });

            if (correctLabels.length === 1) {
              setCorrectOptionLabel(correctLabels?.[0]);
            } else if (correctLabels.length === 2) {
              const label = `${correctLabels?.[0]} & ${correctLabels[1]}`;
              setCorrectOptionLabel(label);
            } else {
              const lastLabel = correctLabels[correctLabels.length - 1];
              const firstLabels = correctLabels.slice(0, -1).join(", ");
              const label = `${firstLabels} & ${lastLabel}`;
              setCorrectOptionLabel(label);
            }
          }
        } else if (resultData.type !== "INTEGER") {
          console.log("[Sidepanel] ⚠️ No pollOptions in result data for MCQ!");
        }

        // CRITICAL: Get user's actual submitted answer from socket event leaderboard
        // This ensures consistency across devices (Android/Web) - use server data, not local state
        const userSubmittedAnswer = getUserSubmittedAnswerFromSocket(
          socketData,
          currentUserId,
        );

        const userSubmittedOptionId = userSubmittedAnswer?.optionId;
        const userSubmittedIntegerValue = userSubmittedAnswer?.integerValue;

        // Get user's answer label directly from socket event (for display)
        const userAnswerLabelFromSocketData = getUserAnswerLabelFromSocket(
          socketData,
          currentUserId,
        );

        // Store user answer label from socket for display
        setUserAnswerLabelFromSocket(userAnswerLabelFromSocketData);

        // Determine if user submitted
        // User submitted if:
        // 1. userEntry exists in leaderboard (most reliable - server confirmed)
        // 2. OR isSubmitted state is true (user clicked submit button)
        const finalUserDidSubmit = !!userEntry || isSubmittedRef.current;

        // Update isSubmitted state based on final check
        setIsSubmitted(finalUserDidSubmit);

        // Use functional state updates to get latest values (avoid stale closures)
        setSelectedOptionIds((prevSelectedIds) => {
          const userSelectedOptionId =
            userSubmittedOptionId !== undefined
              ? userSubmittedOptionId
              : prevSelectedIds.length === 0
                ? undefined
                : prevSelectedIds.length === 1
                  ? typeof prevSelectedIds[0] === "number"
                    ? prevSelectedIds[0]
                    : parseInt(prevSelectedIds[0] as string, 10)
                  : prevSelectedIds.map((id) =>
                      typeof id === "number" ? id : parseInt(id as string, 10),
                    );

          setIntegerValue((prevIntegerValue) => {
            const userIntegerValue =
              userSubmittedIntegerValue !== undefined
                ? userSubmittedIntegerValue
                : prevIntegerValue;

            // Check answer correctness using server-submitted answer (only if user submitted)
            const isCorrect = finalUserDidSubmit
              ? checkUserAnswer(
                  socketData,
                  userSelectedOptionId,
                  userIntegerValue, // Use server-submitted value for INTEGER type polls
                )
              : false;

            const hasCorrectStudents = checkHasCorrectAnswers(socketData);

            // Update all state in proper order
            setFullLeaderboard(fullLeaderboardData);
            setTopResponses(topFiveResponses);
            setCurrentUserEntry(userEntry);
            setHasCorrectAnswers(hasCorrectStudents);

            // Stop timer
            setTimerDuration(0);
            setElapsedTime(undefined);
            setPollStartTime(null);
            timerCompletedRef.current = false;

            // Show appropriate result screen
            setIsAwaitingResult(false);
            setShowLeaderboard(false);
            setPreviousResultScreen(null); // Reset previous result screen when new results come in
            setShowBackButtonOnResult(false); // Reset back button when new results come in

            if (!finalUserDidSubmit) {
              // User didn't submit - show wrong answer screen with "You didn't answer" message
              setShowWrongAnswer(true);
              setShowCorrectAnswer(false);
              // Clear integer value so userAnswerLabel will be empty
              return ""; // Clear integer value
            } else if (isCorrect) {
              setShowCorrectAnswer(true);
              setShowWrongAnswer(false);
              // Use server-submitted value if available, otherwise keep local value
              return userSubmittedIntegerValue !== undefined
                ? userSubmittedIntegerValue
                : prevIntegerValue;
            } else {
              setShowWrongAnswer(true);
              setShowCorrectAnswer(false);
              // Use server-submitted value if available, otherwise keep local value for display
              return userSubmittedIntegerValue !== undefined
                ? userSubmittedIntegerValue
                : prevIntegerValue;
            }
          });

          // Track result page viewed from socket event
          (async () => {
            try {
              const pollType = getPollType(isPollLive);
              const poll = getPollTitle(questionType);
              const options = formatPollOptions(pollOptions);
              const optionSelected =
                questionType === POLL_QUESTION_TYPE.INTEGER
                  ? integerValue
                  : getSelectedOptionLabel(selectedOptionIds, pollOptions);
              const isCorrect = finalUserDidSubmit
                ? checkUserAnswer(
                    socketData,
                    userSelectedOptionId,
                    integerValue,
                  )
                : false;
              const result = getPollResult(isCorrect);

              await trackGaEvent(GAEventName.PI_LENS_POLL_ACTION, {
                poll_type: pollType,
                poll,
                options,
                question_type: getQuestionTypeForTracking(questionType),
                no_of_options: getNumberOfOptions(pollOptions),
                action: "result_page_viewed",
                option_selected: optionSelected,
                result,
              });
            } catch (error) {
              console.error(
                "[Sidepanel] ❌ Error tracking result page viewed from socket:",
                error,
              );
            }
          })();

          // Clear selectedOptionIds if user didn't submit
          if (!finalUserDidSubmit) {
            // User didn't submit - clear selected options to show "You didn't answer"
            return []; // Clear selected options
          }
          // User submitted - use server-submitted answer for display (ensures consistency across devices)
          // Convert server optionId to the format expected by state
          if (userSubmittedOptionId !== undefined) {
            if (Array.isArray(userSubmittedOptionId)) {
              return userSubmittedOptionId;
            } else {
              return [userSubmittedOptionId];
            }
          }
          // Fallback to local state if server data not available (shouldn't happen if user submitted)
          return prevSelectedIds;
        });
      }

      // Handle poll end event (if needed)
      if (data?.operation === "end" || data?.data?.hasPollEnded) {
        // You can handle poll end logic here if needed
      }
    },
    [selectedOptionIds, pollOptions, integerValue, isSubmitted],
  );

  // Store handlePollEvent in ref for use in handleSocketReconnect
  useEffect(() => {
    handlePollEventRef.current = handlePollEvent;
  }, [handlePollEvent]);

  // Subscribe to all socket events using PubSub
  useSocketEvents({
    [EmitContext.CONNECTED]: handleSocketConnected,
    [EmitContext.DISCONNECT]: handleSocketDisconnect,
    [EmitContext.RECONNECT]: handleSocketReconnect,
    [EmitContext.ERROR]: handleSocketError,
    [EmitContext.POLL]: handlePollEvent,
  });

  // Listen for video resources from background (API response, not socket event)
  useEffect(() => {
    const messageListener = (
      message: any,
      _sender: chrome.runtime.MessageSender,
      _sendResponse: (response?: any) => void,
    ) => {
      if (message.action === MessageAction.VIDEO_RESOURCES) {
        const { resources } = message.payload || {};
        if (resources) {
          setVideoResources(resources);
        }
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);
    return () => {
      chrome.runtime.onMessage.removeListener(messageListener);
    };
  }, [setVideoResources]);

  // Poll options and leaderboard are now managed via state from socket events

  const handleOptionSelect = (
    optionIds: string | number | (string | number)[],
  ) => {
    if (Array.isArray(optionIds)) {
      setSelectedOptionIds(optionIds);
    } else {
      setSelectedOptionIds([optionIds]);
    }

    // Track option selected event
    (async () => {
      try {
        const selectedIds = Array.isArray(optionIds) ? optionIds : [optionIds];
        const pollType = getPollType(isPollLive);
        const poll = getPollTitle(questionType);
        const options = formatPollOptions(pollOptions);
        const optionSelected = getSelectedOptionLabel(selectedIds, pollOptions);

        await trackGaEvent(GAEventName.PI_LENS_POLL_ACTION, {
          poll_type: pollType,
          poll,
          options,
          question_type: getQuestionTypeForTracking(questionType),
          no_of_options: getNumberOfOptions(pollOptions),
          action: "option_selected",
          option_selected: optionSelected,
        });
      } catch (error) {
        console.error("[Sidepanel] ❌ Error tracking option selected:", error);
      }
    })();
  };

  const handleIntegerChange = (value: string) => {
    setIntegerValue(value);
  };

  // Callback when timer completes - do NOT auto-submit; just show awaiting result
  const handlePollTimerComplete = useCallback(async () => {
    console.log("[Sidepanel] Main poll timer completed");

    // Mark timer as completed so save/close handlers persist correct state before React re-renders
    timerCompletedRef.current = true;

    // Ensure we save timerDuration=0 for correct restore on close + reopen
    setTimerDuration(0);

    if (!isSubmittedRef.current && pollId) {
      // Disable options and show "Awaiting Results" - do NOT set isSubmitted (user never clicked Submit)
      setIsAwaitingResult(true);
    }
  }, [pollId]);

  const handleSubmit = async () => {
    if (!pollId) {
      return;
    }

    // Mark as submitted to disable options and change button text
    setIsSubmitted(true);

    try {
      if (questionType === POLL_QUESTION_TYPE.INTEGER) {
        // For integer polls, convert the integer value to optionIds format
        // The API expects optionId array, so we'll send the integer value as a string in the array
        await pollApiService.submitPollResponseV2(pollId, [integerValue]);
      } else if (questionType === POLL_QUESTION_TYPE.VOTE) {
        // Vote polls handle submission differently
        // TODO: Implement vote poll submission if needed
      } else {
        // Single or multiple choice poll
        if (selectedOptionIds.length === 0) {
          setIsSubmitted(false); // Reset if no option selected
          return;
        }

        // Submit poll response via API
        await pollApiService.submitPollResponseV2(pollId, selectedOptionIds);

        // Don't show result screen immediately - wait for socket events
        // The result will be shown when we receive the "result" event from socket
        // This ensures we show the actual server-calculated results
      }

      // After submission, show awaiting result state (same for both timed and timeless polls)
      setIsAwaitingResult(true);

      // Track poll submitted event
      (async () => {
        try {
          const pollType = getPollType(isPollLive);
          const poll = getPollTitle(questionType);
          const options = formatPollOptions(pollOptions);
          const optionSelected =
            questionType === POLL_QUESTION_TYPE.INTEGER
              ? integerValue
              : getSelectedOptionLabel(selectedOptionIds, pollOptions);

          await trackGaEvent(GAEventName.PI_LENS_POLL_ACTION, {
            poll_type: pollType,
            poll,
            options,
            question_type: getQuestionTypeForTracking(questionType),
            no_of_options: getNumberOfOptions(pollOptions),
            action: "submitted",
            option_selected: optionSelected,
          });
        } catch (error) {
          console.error("[Sidepanel] ❌ Error tracking poll submitted:", error);
        }
      })();
    } catch (error: any) {
      // Reset submitted state on error so user can retry
      setIsSubmitted(false);
      setIsAwaitingResult(false);
      // Check if error is 400 with "Already voted for poll" message
      if (error?.status === 400) {
        try {
          // Parse error response text if available
          const errorResponse = error?.responseText
            ? JSON.parse(error.responseText)
            : null;

          // Check if error message matches "Already voted for poll"
          const errorMessage =
            errorResponse?.error?.message ||
            errorResponse?.message ||
            error?.message;

          if (
            errorMessage === "Already voted for poll" ||
            errorMessage?.includes("Already voted for poll")
          ) {
            setErrorToastMessage("Already voted for poll");
            // Disable submit button since user has already voted
            setIsSubmitted(true);
          }
        } catch (parseError) {
          // If parsing fails, check error message directly
          if (error?.message?.includes("Already voted")) {
            setErrorToastMessage("Already voted for poll");
          }
        }
      }
    }
  };

  //  Fetch initial leaderboard using scheduleId
  const fetchInitialLeaderboard = useCallback(async () => {
    if (!scheduleId) {
      return;
    }
    try {
      setIsLoadingLeaderboard(true);
      // Get current user ID
      const currentUserId = await getLeaderboardUserId();
      const leaderboardData = await fetchLeaderboard(scheduleId);

      // Handle empty/null data
      if (!leaderboardData || !Array.isArray(leaderboardData)) {
        setFullLeaderboard([]);
        setCurrentUserEntry(undefined);
        return;
      }

      // Mark current user entry
      const leaderboardWithCurrentUser = leaderboardData.map((entry) => ({
        ...entry,
        isCurrentUser: currentUserId ? entry?.userId === currentUserId : false,
      }));

      // Find current user's entry
      const userEntry = currentUserId
        ? leaderboardWithCurrentUser.find((e) => e?.userId === currentUserId)
        : undefined;

      // Update state with API data
      setFullLeaderboard(leaderboardWithCurrentUser);
      setCurrentUserEntry(userEntry);

      // When user not in leaderboard list, fetch their entry from leaderboard/self API
      if (!userEntry && currentUserId && scheduleId) {
        fetchLeaderboardSelf(scheduleId, currentUserId).then((entry) => {
          if (entry) setCurrentUserEntry(entry);
        });
      }
    } catch (error) {
      // On error, clear leaderboard data
      setFullLeaderboard([]);
      setCurrentUserEntry(undefined);
    } finally {
      setIsLoadingLeaderboard(false);
    }
  }, [scheduleId]);

  // Fetch leaderboard when scheduleId is available and polls tab is selected
  // Exactly like fetchAndApplyActivePoll useEffect
  useEffect(() => {
    if (selectedOption !== SidepanelOptionId.POLLS) {
      return;
    }
    // Wait until initial persisted poll state (if any) is loaded
    if (!isStateLoaded) {
      return;
    }
    // If we already have some poll UI / result / awaiting state,
    // then don't fetch leaderboard (poll is active)
    const hasVisiblePollState =
      showPoll ||
      showCorrectAnswer ||
      showWrongAnswer ||
      showLeaderboard ||
      isAwaitingResult ||
      showFeedback;

    if (hasVisiblePollState) {
      return;
    }

    if (!scheduleId) {
      return;
    }

    fetchInitialLeaderboard();
  }, [
    selectedOption,
    isStateLoaded,
    scheduleId,
    showPoll,
    showCorrectAnswer,
    showWrongAnswer,
    showLeaderboard,
    isAwaitingResult,
    showFeedback,
    fetchInitialLeaderboard,
  ]);

  const handleViewLeaderboard = async () => {
    if (!scheduleId) {
      return;
    }

    // Track leaderboard viewed
    (async () => {
      try {
        const pollType = getPollType(isPollLive);
        const poll = getPollTitle(questionType);
        const options = formatPollOptions(pollOptions);

        await trackGaEvent(GAEventName.PI_LENS_POLL_ACTION, {
          poll_type: pollType,
          poll,
          options,
          question_type: getQuestionTypeForTracking(questionType),
          no_of_options: getNumberOfOptions(pollOptions),
          action: "leaderboard_viewed",
        });
      } catch (error) {
        console.error(
          "[Sidepanel] ❌ Error tracking leaderboard viewed:",
          error,
        );
      }
    })();

    try {
      setIsLoadingLeaderboard(true);

      // Get current user ID
      const currentUserId = await getLeaderboardUserId();

      // Fetch full leaderboard (token handled by api-client-wrapper)
      const leaderboardData = await fetchLeaderboard(scheduleId);

      // Mark current user entry
      const leaderboardWithCurrentUser = leaderboardData.map((entry) => ({
        ...entry,
        isCurrentUser: currentUserId ? entry?.userId === currentUserId : false,
      }));

      // Find current user's entry
      const userEntry = currentUserId
        ? leaderboardWithCurrentUser.find((e) => e?.userId === currentUserId)
        : undefined;

      // Update state with API data
      setFullLeaderboard(leaderboardWithCurrentUser);
      setCurrentUserEntry(userEntry);

      // When user not in leaderboard list, fetch their entry from leaderboard/self API
      if (!userEntry && currentUserId && scheduleId) {
        fetchLeaderboardSelf(scheduleId, currentUserId).then((entry) => {
          if (entry) setCurrentUserEntry(entry);
        });
      }

      // Store which result screen was showing before going to leaderboard
      if (showCorrectAnswer) {
        setPreviousResultScreen("correct");
      } else if (showWrongAnswer) {
        setPreviousResultScreen("wrong");
      }

      // Enable back button on result screen
      setShowBackButtonOnResult(true);

      // Show leaderboard screen
      setShowLeaderboard(true);
      setShowCorrectAnswer(false);
      setShowWrongAnswer(false);
    } catch (error) {
      // Store which result screen was showing before going to leaderboard
      if (showCorrectAnswer) {
        setPreviousResultScreen("correct");
      } else if (showWrongAnswer) {
        setPreviousResultScreen("wrong");
      }

      // Enable back button on result screen
      setShowBackButtonOnResult(true);

      // Still show leaderboard with existing data
      setShowLeaderboard(true);
      setShowCorrectAnswer(false);
      setShowWrongAnswer(false);
    } finally {
      setIsLoadingLeaderboard(false);
    }
  };

  const handleClose = async () => {
    // If feedback modal is showing, close it and reset everything
    if (showFeedback) {
      const currentPollId = pollId;
      clearPollState(currentPollId);
      setShowPoll(false);
      setSelectedOptionIds([]);
      setIntegerValue("");
      setShowCorrectAnswer(false);
      setShowWrongAnswer(false);
      setShowLeaderboard(false);
      setIsAwaitingResult(false);
      setIsSubmitted(false);
      setTopResponses([]);
      setFullLeaderboard([]);
      setCurrentUserEntry(undefined);
      setCorrectOptionLabel("");
      setPollId(null);
      setPollSeqNumber(undefined);
      setPollStartTime(null);
      setElapsedTime(undefined);
      setShowFeedback(false);
      // Clear screenBeforeFeedback when closing everything
      setScreenBeforeFeedback(null);
      return;
    }

    // If poll was submitted and result is shown, check cooldown before showing feedback modal
    if (
      isSubmitted &&
      (showCorrectAnswer || showWrongAnswer || showLeaderboard)
    ) {
      // Check if feedback was submitted within last 30 days (per user per video)
      const currentUserId = await getCurrentUserId();
      if (currentUserId) {
        const canShowFeedback = await shouldShowFeedbackModal(
          currentUserId,
          scheduleId as string,
        );

        if (canShowFeedback) {
          // Save current screen state before showing feedback modal
          setScreenBeforeFeedback({
            showLeaderboard,
            showCorrectAnswer,
            showWrongAnswer,
          });
          setShowFeedback(true);
          return; // Exit early, feedback modal will be shown
        } else {
          console.log(
            "[SidePanel] ⏸️ Feedback modal skipped (submitted within last 30 days)",
          );
          // Continue with normal close flow below
        }
      } else {
        // If userId is not available, skip feedback modal (user might not be logged in)
        console.log(
          "[SidePanel] ⏸️ Feedback modal skipped (userId not available)",
        );
      }
    }

    // Normal close flow
    const currentPollId = pollId; // Save current pollId before resetting

    // Determine if poll is still active (result not yet received)
    // For timeless polls, user may have selected/submitted but result not received yet
    const isPollStillActive =
      showPoll && !showCorrectAnswer && !showWrongAnswer && !showLeaderboard;

    // Check if poll is complete (submitted AND result shown)
    const isPollComplete =
      isSubmitted && (showCorrectAnswer || showWrongAnswer || showLeaderboard);

    // Save current state before clearing (for potential reopen or background result handling)
    // ONLY save if:
    // 1. Poll is still active (not submitted OR result not shown yet)
    // 2. AND user hasn't submitted OR is awaiting result
    // DO NOT save if poll is complete (submitted AND result shown)
    if (
      currentPollId &&
      (isPollStillActive || isAwaitingResult) &&
      !isPollComplete
    ) {
      // When timer completed (duration=0) and awaiting result, save 0 so restore doesn't recompute countdown
      // Use timerCompletedRef to persist correct state even if React hasn't re-rendered yet (e.g. user closes quickly)
      const durationToSave =
        timerCompletedRef.current || (timerDuration === 0 && isAwaitingResult)
          ? 0
          : (originalDuration ??
            (pollStartTime && timerDuration > 0
              ? timerDuration + (Date.now() - pollStartTime) / 1000
              : timerDuration));

      const stateToSave: Partial<PersistedPollState> = {
        pollSeqNumber,
        questionType,
        pollOptions,
        selectedOptionIds,
        integerValue,
        showCorrectAnswer,
        showWrongAnswer,
        showLeaderboard,
        hasCorrectAnswers,
        showPoll: false, // Mark as closed
        timerDuration: durationToSave,
        pollStartTime: pollStartTime || undefined,
        pollId: currentPollId,
        scheduleId: scheduleId || undefined, // Include scheduleId for filtering
        isAwaitingResult: timerCompletedRef.current || isAwaitingResult,
        topResponses,
        fullLeaderboard,
        currentUserEntry,
        isSubmitted, // Do NOT override with timerCompletedRef - user may not have clicked Submit
      };
      savePollState(currentPollId, stateToSave, scheduleId);

      // DON'T clear state if poll is still active - background may update it with result
      // State will be cleared when result is processed or poll ends
    } else {
      // Poll has ended (result shown) OR poll is complete - safe to clear state
      console.log("[SidePanel] Clearing poll state on close", {
        currentPollId,
        isPollStillActive,
        isAwaitingResult,
        isPollComplete,
        isSubmitted,
        showCorrectAnswer,
        showWrongAnswer,
        showLeaderboard,
      });
      clearPollState(currentPollId);
    }

    timerCompletedRef.current = false;

    // Reset all state
    setShowPoll(false);
    setSelectedOptionIds([]);
    setIntegerValue("");
    setShowCorrectAnswer(false);
    setShowWrongAnswer(false);
    setShowLeaderboard(false);
    setShowBackButtonOnResult(false);
    setIsAwaitingResult(false);
    setIsSubmitted(false);
    setTopResponses([]);
    setFullLeaderboard([]);
    setCurrentUserEntry(undefined);
    setCorrectOptionLabel("");
    setPollId(null);
    setPollSeqNumber(undefined);
    setPollStartTime(null);
    setElapsedTime(undefined);
    setShowFeedback(false);
    // Clear screenBeforeFeedback when closing normally
    setScreenBeforeFeedback(null);
  };

  const handleHome = async () => {
    console.log("[SidePanel] handleHome called, clearing selectedOption");
    userNavigatedHomeRef.current = true;
    if (typeof chrome !== "undefined" && chrome.storage) {
      await chrome.storage.local.remove([
        StorageKey.SIDEPANEL_OPTION,
        StorageKey.SIDEPANEL_ACTIVE_OPTION,
        StorageKey.SIDEPANEL_ACTIVE_HASH_PATH,
        StorageKey.SIDEPANEL_VIDEO_ID,
        StorageKey.RESOURCES_SUB_VIEW_STATE,
      ]);
    }
    setSelectedOption(null);
    setSidepanelOptionHydrated(true);
    navigate("/");
  };

  const handleFeedbackSubmit = () => {
    // Show a success toast after feedback submission
    setFeedbackToastMessage("Thanks for your feedback!");
    // Mark that user has submitted feedback (to hide close icon on leaderboard)
    setHasUserSubmittedFeedback(true);
  };

  const handleFeedbackClose = async () => {
    // When feedback modal is requested to close, restore the result screen
    const savedScreenState = screenBeforeFeedback;
    setShowFeedback(false);
    setScreenBeforeFeedback(null);

    // Restore the result screen that was showing before feedback modal opened
    if (savedScreenState && pollId && showPoll && isSubmitted) {
      setShowLeaderboard(savedScreenState.showLeaderboard);
      setShowCorrectAnswer(savedScreenState.showCorrectAnswer);
      setShowWrongAnswer(savedScreenState.showWrongAnswer);
      setPreviousResultScreen(null);
      setShowBackButtonOnResult(false);
    }
  };

  const handleBackFromResult = async () => {
    // Track back button click
    (async () => {
      try {
        const pollType = getPollType(isPollLive);
        const poll = getPollTitle(questionType);
        const options = formatPollOptions(pollOptions);

        await trackGaEvent(GAEventName.PI_LENS_POLL_ACTION, {
          poll_type: pollType,
          poll,
          options,
          question_type: getQuestionTypeForTracking(questionType),
          no_of_options: getNumberOfOptions(pollOptions),
          action: "back_button_click",
        });
      } catch (error) {
        console.error(
          "[Sidepanel] ❌ Error tracking back button click:",
          error,
        );
      }
    })();

    // When back button is clicked from leaderboard, show feedback modal and save result screens
    // When user submits or closes feedback, they'll return to the result screen
    if (isSubmitted && previousResultScreen) {
      const currentUserId = await getCurrentUserId();
      if (currentUserId) {
        const canShowFeedback = await shouldShowFeedbackModal(
          currentUserId,
          scheduleId as string,
        );

        if (canShowFeedback) {
          // Save result screen state before showing feedback modal
          // When user submits or closes feedback, we'll restore to result
          setScreenBeforeFeedback({
            showLeaderboard: false,
            showCorrectAnswer: previousResultScreen === "correct",
            showWrongAnswer: previousResultScreen === "wrong",
          });
          setShowFeedback(true);
        } else {
          // Go back to result screen directly without feedback (already shown in last 30 days)
          setShowLeaderboard(false);
          setShowCorrectAnswer(previousResultScreen === "correct");
          setShowWrongAnswer(previousResultScreen === "wrong");
          setShowBackButtonOnResult(false);
          setPreviousResultScreen(null);
        }
      } else {
        // Go back to result screen if not logged in
        setShowLeaderboard(false);
        setShowCorrectAnswer(previousResultScreen === "correct");
        setShowWrongAnswer(previousResultScreen === "wrong");
        setShowBackButtonOnResult(false);
        setPreviousResultScreen(null);
      }
    } else {
      // Fallback: go back to leaderboard
      setShowLeaderboard(true);
      setShowCorrectAnswer(false);
      setShowWrongAnswer(false);
      setShowBackButtonOnResult(false);
    }
  };

  // Show sidepanel loader if loading state is active (independent of token checks)
  if (isSidepanelLoading) {
    return <SidepanelLoader selectedOption={selectedOption} />;
  }

  // Show loading state while checking token
  if (!isTokenChecked) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  // Handle resources option - check token and onboarding first
  if (selectedOption === SidepanelOptionId.RESOURCES) {
    // If not logged in, store intended path and show login
    if (!isLoggedIn) {
      // Store intended path for redirect after login
      setIntendedPath("/resources").catch((error) => {
        console.error("SidePanel: Error storing intended path:", error);
      });
      return (
        <div className="w-full h-screen flex items-center justify-center">
          <LoginModal
            config={{
              mode: "page",
              showCarousel: false,
              autoDetectPlatform: true,
            }}
          />
        </div>
      );
    }

    // If token exists, check onboarding status
    if (isCheckingOnboarding) {
      return (
        <div className="w-full h-screen flex items-center justify-center">
          <p className="text-gray-500">Checking access...</p>
        </div>
      );
    }

    // If onboarding not complete, redirect will happen in useEffect
    // If onboarding complete, show resources
    if (hasCompletedOnboarding) {
      return (
        <div className="w-full h-screen">
          <Resources onNavigateToSidepanelHome={handleHome} />
        </div>
      );
    }

    // Fallback: show loading while redirecting
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <p className="text-gray-500">Redirecting...</p>
      </div>
    );
  }

  if (selectedOption === SidepanelOptionId.ASK_AI) {
    if (!isLoggedIn) {
      setIntendedPath("/ask-ai").catch((error) => {
        console.error(
          "SidePanel: Error storing intended path for ask-ai:",
          error,
        );
      });
      return (
        <div className="w-full h-screen flex items-center justify-center">
          <LoginModal
            config={{
              mode: "page",
              showCarousel: false,
              autoDetectPlatform: true,
            }}
          />
        </div>
      );
    }

    if (isCheckingOnboarding) {
      return (
        <div className="w-full h-screen flex items-center justify-center">
          <p className="text-gray-500">Checking access...</p>
        </div>
      );
    }

    if (hasCompletedOnboarding) {
      return (
        <div className="w-full h-screen">
          <AskAi onNavigateToSidepanelHome={handleHome} />
        </div>
      );
    }

    return (
      <div className="w-full h-screen flex items-center justify-center">
        <p className="text-gray-500">Redirecting...</p>
      </div>
    );
  }

  if (selectedOption === SidepanelOptionId.QUIZ) {
    if (!isLoggedIn) {
      // Store intended path for redirect after login
      setIntendedPath("/quiz").catch((error) => {
        console.error(
          "SidePanel: Error storing intended path for quiz:",
          error,
        );
      });
      return (
        <div className="w-full h-screen flex items-center justify-center">
          <LoginModal
            config={{
              mode: "page",
              showCarousel: false,
              autoDetectPlatform: true,
            }}
          />
        </div>
      );
    }

    return (
      <div className="w-full h-screen">
        <QuizPage onHomeClick={handleHome} />
      </div>
    );
  }

  if (selectedOption === SidepanelOptionId.PYQS) {
    if (!isLoggedIn) {
      // Store intended path for redirect after login
      setIntendedPath("/pyqs").catch((error) => {
        console.error(
          "SidePanel: Error storing intended path for pyqs:",
          error,
        );
      });
      return (
        <div className="w-full h-screen flex items-center justify-center">
          <LoginModal
            config={{
              mode: "page",
              showCarousel: false,
              autoDetectPlatform: true,
            }}
          />
        </div>
      );
    }

    return (
      <div className="w-full h-screen">
        <PyqsPage onHomeClick={handleHome} />
      </div>
    );
  }

  // Handle polls option - check login first
  if (selectedOption === SidepanelOptionId.POLLS) {
    if (!isLoggedIn) {
      // Store intended path for redirect after login
      setIntendedPath("/polls").catch((error) => {
        console.error(
          "SidePanel: Error storing intended path for polls:",
          error,
        );
      });
      return (
        <div className="w-full h-screen flex items-center justify-center">
          <LoginModal
            config={{
              mode: "page",
              showCarousel: false,
              autoDetectPlatform: true,
            }}
          />
        </div>
      );
    }
  }

  const isHomePath = location.pathname === "/" || location.pathname === "";
  if (
    isLoggedIn &&
    isHomePath &&
    selectedOption === null &&
    !sidepanelOptionHydrated
  ) {
    return (
      <div className="conic-gradient-border w-full h-screen">
        <SidepanelLoader selectedOption={null} />
      </div>
    );
  }

  if (
    selectedOption === null &&
    isLoggedIn &&
    isHomePath &&
    sidepanelOptionHydrated
  ) {
    return (
      <div className="conic-gradient-border w-full h-screen">
        <SidepanelHome />
      </div>
    );
  }

  // Show login if not logged in (for other options)
  if (!isLoggedIn) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <LoginModal
          config={{
            mode: "page",
            showCarousel: false,
            autoDetectPlatform: true,
          }}
        />
      </div>
    );
  }

  // Determine what screen to show based on state
  const shouldShowPollWidget =
    showPoll ||
    showCorrectAnswer ||
    showWrongAnswer ||
    showLeaderboard ||
    isAwaitingResult ||
    showFeedback;

  return (
    <>
      {/* Global Toast for poll feedback - rendered outside main container for proper z-index */}
      {feedbackToastMessage && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ zIndex: 99999 }}
        >
          <div className="pointer-events-auto">
            <Toast
              message={feedbackToastMessage}
              type="success"
              onClose={() => setFeedbackToastMessage(null)}
            />
          </div>
        </div>
      )}
      {/* Error Toast for poll submission errors */}
      {errorToastMessage && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ zIndex: 99999 }}
        >
          <div className="pointer-events-auto">
            <Toast
              message={errorToastMessage}
              type="error"
              onClose={() => setErrorToastMessage(null)}
            />
          </div>
        </div>
      )}
      <div className="conic-gradient-border w-full h-screen">
        <div className="w-full h-full">
          {shouldShowPollWidget ? (
            <PollWidget
              questionType={questionType}
              title={getPollTitle(questionType)}
              pollSeqNumber={pollSeqNumber}
              options={getPollOptionsWithDisabledState(
                questionType,
                pollOptions,
                isSubmitted,
                isAwaitingResult,
              )}
              selectedOptionIds={selectedOptionIds}
              onOptionSelect={handleOptionSelect}
              integerValue={integerValue}
              onIntegerChange={handleIntegerChange}
              onSubmit={handleSubmit}
              timerDuration={timerDuration}
              originalDuration={originalDuration || undefined}
              elapsedTime={elapsedTime}
              showTimer={
                (timerDuration > 0 || isAwaitingResult) &&
                !showCorrectAnswer &&
                !showWrongAnswer &&
                !showLeaderboard
              }
              onTimerComplete={handlePollTimerComplete}
              key={`poll-${pollId}`} // Unique key per poll, don't change on timer updates
              isLive={true}
              showCorrectAnswer={showCorrectAnswer}
              showWrongAnswer={showWrongAnswer}
              showLeaderboard={showLeaderboard}
              correctOptionLabel={correctOptionLabel}
              userAnswerLabel={
                userAnswerLabelFromSocket ||
                (isSubmitted
                  ? getUserAnswerLabelForResult(
                      questionType,
                      selectedOptionIds,
                      pollOptions,
                      integerValue,
                    )
                  : "")
              }
              hasCorrectAnswers={hasCorrectAnswers}
              topResponses={topResponses}
              fullLeaderboard={fullLeaderboard}
              currentUserEntry={currentUserEntry}
              onViewLeaderboard={handleViewLeaderboard}
              onBackFromLeaderboard={
                // Only show back button if LeaderboardScreen was opened from PollResultScreen
                previousResultScreen ? handleBackFromResult : undefined
              }
              submitButtonLabel={
                isSubmitted || isAwaitingResult
                  ? "Awaiting Results..."
                  : "Submit"
              }
              isLoadingLeaderboard={isLoadingLeaderboard}
              videoResources={videoResources}
              feedbackType="LIVE_YT_POLL"
              feedbackTypeId={scheduleId || undefined}
              showFeedback={showFeedback}
              onFeedbackSubmit={handleFeedbackSubmit}
              onFeedbackClose={handleFeedbackClose}
              showBackButton={showBackButtonOnResult}
              onBackFromResult={handleBackFromResult}
            />
          ) : (
            <>
              {/* Only show PollZeroState if it's a poll case, not quiz or pyqs */}
              {selectedOption === SidepanelOptionId.POLLS ? (
                <>
                  {/* If scheduleId exists and leaderboard data is available, show LeaderboardScreen */}
                  {scheduleId &&
                  (fullLeaderboard.length > 0 || topResponses.length > 0) &&
                  !isLoadingLeaderboard ? (
                    <LeaderboardScreen
                      leaderboard={
                        fullLeaderboard.length > 0
                          ? fullLeaderboard
                          : topResponses
                      }
                      currentUserEntry={currentUserEntry}
                      showTimer={false}
                      timerDuration={timerDuration}
                      isLive={false}
                    />
                  ) : (
                    <div className="flex flex-col w-full h-full">
                      <PollHeader title={"Poll"} onHome={handleHome} />
                      {isLoadingLeaderboard ? (
                        <div className="flex items-center justify-center flex-1">
                          <p className="text-text-body">Loading...</p>
                        </div>
                      ) : (
                        <PollZeroState onClose={handleClose} />
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default SidePanel;
