import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import SidepanelHeader from "@/shared/components/SidepanelHeader";
import { apiClient } from "@/shared/services/api-client";
import { useFlag } from "@/shared/services/unleash";
import { UNLEASH_FEATURE_FLAGS } from "@/shared/services/unleash";
import { QUIZ_API_URLS } from "@/shared/constants/api.constants";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";
import ConfirmationModal from "@/web/components/ConfirmationModal";
import { useSidepanelNavigation } from "@/extension/sidepanel/hooks/useSidepanelNavigation";
import { useSidepanelOptionListener } from "@/extension/sidepanel/hooks/useSidepanelOptionListener";
import { getVideoEntity } from "@/shared/services/videoEntity.service";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking/constants";
import QuizList from "./components/QuizList";
import NewQuizButton from "./components/NewQuizButton";
import QuizEndMessage from "./components/QuizEndMessage";
import { QuizListShimmer } from "./components/QuizCardShimmer";
import QuizErrorFallback from "./components/QuizErrorFallback";
import type {
  QuizMetaItem,
  QuizStatusWithOrder,
  QuizPlayStatusResponse,
  AddQuizResponse,
} from "./types";

interface VideoEntityItem {
  type: string;
  type_id?: string;
  state: string;
  meta?: {
    quizzes?: QuizMetaItem[];
  };
}

interface VideoEntityData {
  videoId: string;
  state: string;
  entities: VideoEntityItem[];
  title?: string;
}

interface QuizPageProps {
  onHomeClick?: () => void;
  onCloseClick?: () => void;
}

const QuizPage = (props: QuizPageProps) => {
  const { onHomeClick, onCloseClick } = props;
  const navigate = useNavigate();
  const { navigateToHome, closeSidepanel, goToPyqs } = useSidepanelNavigation();

  useSidepanelOptionListener();

  const isAddQuizEnabled = useFlag(UNLEASH_FEATURE_FLAGS.PI_LENS_QUIZ);
  const { videoEntity } = useSidepanelContext();

  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [availableQuizzes, setAvailableQuizzes] = useState<QuizMetaItem[]>([]);
  const [quizStatuses, setQuizStatuses] = useState<QuizStatusWithOrder[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAddingQuiz, setIsAddingQuiz] = useState(false);
  const [hasNoQuiz, setHasNoQuiz] = useState(false);
  const [hasPyqs, setHasPyqs] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedQuizForReattempt, setSelectedQuizForReattempt] = useState<{
    quizId: string;
    attemptId?: string;
  } | null>(null);
  const [videoTitle, setVideoTitle] = useState<string>("");
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);

  const extractQuizMetaFromEntity = (
    entityData: VideoEntityData | null,
  ): QuizMetaItem[] => {
    if (!entityData?.entities) return [];
    const quizEntity = entityData.entities.find(
      (entity) => entity.type === "QUIZ",
    );
    return quizEntity?.meta?.quizzes || [];
  };

  const extractQuizEntityStateSync = (
    entityData: VideoEntityData | null,
  ): string | null => {
    if (!entityData?.entities) return null;
    const quizEntity = entityData.entities.find(
      (entity) => entity.type === "QUIZ",
    );
    return quizEntity?.state || null;
  };

  const checkPyqAvailability = (
    entityData: VideoEntityData | null,
  ): boolean => {
    if (!entityData?.entities) return false;
    const pyqEntity = entityData.entities.find(
      (entity) => entity.type === "PYQ",
    );
    const state = pyqEntity?.state?.toUpperCase()?.trim();
    return state === "COMPLETED" || state === "IN_PROCESS";
  };

  const fetchQuizPlayStatus = async (
    quizIds: string[],
    videoId: string,
  ): Promise<QuizPlayStatusResponse | null> => {
    try {
      if (!quizIds || quizIds.length === 0 || !videoId) {
        return null;
      }

      const validQuizIds = quizIds.filter(
        (id) => id && typeof id === "string" && id.trim() !== "",
      );

      if (validQuizIds.length === 0) {
        return null;
      }

      const response = (await apiClient.post(
        `${QUIZ_API_URLS.quizPlayStatus}?videoId=${videoId}`,
        { quizIds: validQuizIds },
      )) as QuizPlayStatusResponse;

      return response;
    } catch (error: unknown) {
      console.error("Failed to fetch quiz play status:", error);
      return null;
    }
  };

  const addQuizForUser = async (
    quizId: string,
    quizOrder: number,
    videoId: string,
  ): Promise<AddQuizResponse | null> => {
    try {
      const response = (await apiClient.post(
        `${QUIZ_API_URLS.addQuiz}?videoId=${videoId}`,
        { quizId, quizOrder, videoId },
      )) as AddQuizResponse;
      return response;
    } catch (error: unknown) {
      console.error("Failed to add quiz:", error);
      return null;
    }
  };

  const getActiveTabVideoId = useCallback(async (): Promise<string | null> => {
    if (typeof chrome !== "undefined" && chrome.tabs) {
      try {
        const tabs = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (tabs[0]?.url) {
          const videoId = getVideoIdFromUrl(tabs[0].url);
          if (videoId) return videoId;
        }
      } catch {
        // Ignore errors
      }
    }

    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
        if (result?.CURRENT_VIDEO_ENTITY?.videoId) {
          return result.CURRENT_VIDEO_ENTITY.videoId;
        }
      } catch {
        // Ignore errors
      }
    }

    return null;
  }, []);

  const fetchVideoEntityDirect = useCallback(
    async (videoId: string): Promise<VideoEntityData | null> => {
      try {
        if (typeof chrome !== "undefined" && chrome.storage?.local) {
          try {
            const currentResult = await chrome.storage.local.get(
              "CURRENT_VIDEO_ENTITY",
            );
            const storedEntity = currentResult?.CURRENT_VIDEO_ENTITY;
            if (storedEntity?.videoId === videoId) {
              const entityData =
                storedEntity.videoEntity?.data || storedEntity.videoEntity;
              if (entityData) return entityData as VideoEntityData;
            }
          } catch {
            // Ignore errors
          }
        }

        try {
          const response = await getVideoEntity(videoId);
          if (response?.success && response?.data) {
            return response.data as unknown as VideoEntityData;
          }
        } catch (error: any) {
          if (error?.message?.includes("Token not available")) {
            console.log(
              "[Quiz] Skipping video-entity API call - token not available",
            );
            return null;
          }
          throw error;
        }
      } catch {
        // Ignore errors
      }

      return null;
    },
    [],
  );

  const refreshQuizStatuses = useCallback(
    async (quizzes: QuizMetaItem[], videoId: string) => {
      if (quizzes.length === 0) return;

      const quizIds = quizzes.map((q) => q.quizId);
      const statusResponse = await fetchQuizPlayStatus(quizIds, videoId);

      const statuses = statusResponse?.data?.quizStatuses || [];

      if (statuses.length === 0) {
        const firstQuiz = quizzes[0];
        setIsAddingQuiz(true);
        const addResponse = await addQuizForUser(
          firstQuiz.quizId,
          firstQuiz.quizOrder,
          videoId,
        );
        setIsAddingQuiz(false);

        if (addResponse?.success) {
          const refreshedResponse = await fetchQuizPlayStatus(quizIds, videoId);
          if (refreshedResponse?.data?.quizStatuses) {
            setQuizStatuses(refreshedResponse.data.quizStatuses);
          }
        }
      } else {
        setQuizStatuses(statuses);
      }
    },
    [],
  );

  useEffect(() => {
    const fetchVideoTitle = async () => {
      try {
        if (typeof chrome !== "undefined" && chrome.tabs) {
          const tabs = await chrome.tabs.query({
            active: true,
            currentWindow: true,
          });
          if (tabs[0]?.title) {
            const title = tabs[0].title.replace(" - YouTube", "").trim();
            setVideoTitle(title);
          }
        }
      } catch {
        // Ignore errors
      }
    };
    fetchVideoTitle();
  }, []);

  const loadQuizData = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);

    try {
      const videoId = await getActiveTabVideoId();
      if (!videoId) {
        setHasNoQuiz(true);
        setIsLoading(false);
        return;
      }

      setCurrentVideoId(videoId);

      let entityData: VideoEntityData | null = videoEntity as VideoEntityData;
      if (!entityData) {
        entityData = await fetchVideoEntityDirect(videoId);
      }

      if (!entityData) {
        setHasNoQuiz(true);
        setIsLoading(false);
        return;
      }

      if (entityData.title) {
        setVideoTitle(entityData.title);
      }

      setHasPyqs(checkPyqAvailability(entityData));

      const entityState = extractQuizEntityStateSync(entityData);
      if (entityState === "PENDING" || entityState === "IN_PROCESS") {
        setIsLoading(false);
        return;
      }

      const quizzes = extractQuizMetaFromEntity(entityData);
      if (quizzes.length === 0) {
        setHasNoQuiz(true);
        setIsLoading(false);
        return;
      }

      setAvailableQuizzes(quizzes);
      setHasNoQuiz(false);

      await refreshQuizStatuses(quizzes, videoId);
      setIsLoading(false);
    } catch (error) {
      console.error("[Quiz] Error loading quiz data:", error);
      setHasError(true);
      setIsLoading(false);
    }
  }, [
    videoEntity,
    getActiveTabVideoId,
    fetchVideoEntityDirect,
    refreshQuizStatuses,
  ]);

  useEffect(() => {
    loadQuizData();
  }, [loadQuizData]);

  const handleAttemptClick = (quizId: string, quizOrder: number) => {
    trackGaEvent(GAEventName.PI_LENS_VIDEO_QUIZ_ACTIONS, {
      action: "start_quiz_click",
      quiz_order: quizOrder,
    });

    navigate("/quiz/practice", {
      state: {
        quizId,
        module: "quiz",
        isResume: false,
      },
    });
  };

  const handleResumeClick = (quizId: string, attemptId?: string) => {
    trackGaEvent(GAEventName.PI_LENS_VIDEO_QUIZ_ACTIONS, {
      action: "resume_quiz_click",
    });

    navigate("/quiz/practice", {
      state: {
        quizId,
        attemptId,
        module: "quiz",
        isResume: true,
      },
    });
  };

  const handleReattemptClick = (quizId: string, attemptId?: string) => {
    trackGaEvent(GAEventName.PI_LENS_VIDEO_QUIZ_ACTIONS, {
      action: "reattempt_quiz_click",
    });

    setSelectedQuizForReattempt({ quizId, attemptId });
    setShowConfirmModal(true);
  };

  const handleShareClick = async (
    quizId: string,
    totalQuestions: number,
    correctCount: number,
  ) => {
    if (!currentVideoId) return;

    trackGaEvent(GAEventName.PI_LENS_VIDEO_QUIZ_ACTIONS, {
      action: "share_quiz_click",
      quizId,
    });

    const accuracyPct =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const hostUrl = process.env.PUBLIC_HOST_URL || "https://pi-lens.pw.live";
    const deepLink = `${hostUrl}/redirect?video_id=${currentVideoId}&redirection_type=quiz`;

    const shareText = `I scored ${accuracyPct}% on this quiz! Think you can beat me? 🧠🔥\n\nTake the challenge here: ${deepLink}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Quiz Challenge",
          text: shareText,
        });
      } catch {
        // Ignored
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        // Could show a small custom toast if desired, ignoring for fallback
      } catch {
        // Ignored
      }
    }
  };

  const handleNewQuizClick = async () => {
    if (!currentVideoId || availableQuizzes.length === 0) return;

    const usedQuizIds = new Set(quizStatuses.map((s) => s.quizId));
    const nextQuiz = availableQuizzes.find((q) => !usedQuizIds.has(q.quizId));

    if (!nextQuiz) {
      console.log("No more quizzes available");
      return;
    }

    trackGaEvent(GAEventName.PI_LENS_VIDEO_QUIZ_ACTIONS, {
      action: "new_quiz_click",
    });

    setIsAddingQuiz(true);
    const addResponse = await addQuizForUser(
      nextQuiz.quizId,
      nextQuiz.quizOrder,
      currentVideoId,
    );

    if (addResponse?.success) {
      await refreshQuizStatuses(availableQuizzes, currentVideoId);
    }
    setIsAddingQuiz(false);
  };

  const handleModalConfirm = async () => {
    if (!selectedQuizForReattempt) return;

    const { quizId, attemptId } = selectedQuizForReattempt;

    if (attemptId) {
      setIsRefreshing(true);
      try {
        await apiClient.post(QUIZ_API_URLS.refreshQuiz, {
          attemptId,
          quizId,
        });
      } catch (error) {
        console.error("Failed to reset quiz:", error);
        setIsRefreshing(false);
        setShowConfirmModal(false);
        setSelectedQuizForReattempt(null);
        return;
      }
      setIsRefreshing(false);
    }

    setShowConfirmModal(false);
    setSelectedQuizForReattempt(null);

    navigate("/quiz/practice", {
      state: {
        quizId,
        module: "quiz",
        isResume: false,
      },
    });
  };

  const handlePyqsClick = () => {
    goToPyqs();
  };

  const allQuizzesUsed =
    availableQuizzes.length > 0 &&
    quizStatuses.length >= availableQuizzes.length &&
    quizStatuses.every((s) => s.action !== "Start");

  const mostRecentQuiz =
    quizStatuses.length > 0
      ? quizStatuses.reduce((max, curr) =>
          curr.quizOrder > max.quizOrder ? curr : max,
        )
      : null;

  const latestQuizStartedOrCompleted =
    mostRecentQuiz?.action === "Re-attempt" ||
    mostRecentQuiz?.action === "Resume";

  const hasMoreQuizzesAvailable =
    availableQuizzes.length > 0 &&
    quizStatuses.length < availableQuizzes.length &&
    quizStatuses.length > 0;

  const canAddMoreQuiz =
    hasMoreQuizzesAvailable && latestQuizStartedOrCompleted;

  return (
    <div className="flex h-screen flex-col bg-grey-6">
      <SidepanelHeader
        title={
          <h1 className="text-lg font-bold text-text-heading flex flex-col justify-center leading-0">
            Quiz
          </h1>
        }
        className="p-4 border-b border-grey-200"
        contentClassName="flex-1"
        onHomeClick={onHomeClick || navigateToHome}
        showBackButton
        onBackClick={onHomeClick || navigateToHome}
        showCloseButton={false}
        onCloseClick={onCloseClick || closeSidepanel}
      />

      <div className="relative flex-1 overflow-hidden">
        <div className="h-full overflow-auto p-4 pb-8 scrollbar-hide">
          {isLoading && <QuizListShimmer />}

          {!isLoading && hasError && (
            <QuizErrorFallback onRetry={loadQuizData} />
          )}

          {!isLoading && !hasError && hasNoQuiz && (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <NoQuizIcon />
              <p className="text-sm text-text-option text-center">
                No quiz available for this video yet.
              </p>
            </div>
          )}

          {!isLoading && !hasError && !hasNoQuiz && quizStatuses.length > 0 && (
            <div className="flex flex-col gap-4">
              <h2 className="text-base font-semibold leading-6 text-[#D9D9DA]">
                Quiz based on this video
              </h2>

              <QuizList
                quizStatuses={quizStatuses}
                videoTitle={videoTitle}
                isRefreshing={isRefreshing}
                onAttemptClick={handleAttemptClick}
                onResumeClick={handleResumeClick}
                onReattemptClick={handleReattemptClick}
                onShareClick={handleShareClick}
              />

              {isAddQuizEnabled && canAddMoreQuiz && (
                <NewQuizButton
                  onClick={handleNewQuizClick}
                  disabled={isAddingQuiz}
                />
              )}

              {allQuizzesUsed && (
                <>
                  {isAddQuizEnabled && (
                    <NewQuizButton onClick={handleNewQuizClick} disabled />
                  )}
                  <QuizEndMessage
                    hasPyqs={hasPyqs}
                    onPyqsClick={handlePyqsClick}
                  />
                </>
              )}
            </div>
          )}
        </div>

        {!isLoading && !hasError && !hasNoQuiz && quizStatuses.length > 1 && (
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-grey-6 to-transparent" />
        )}

        {showConfirmModal && (
          <ConfirmationModal
            title="Reattempt Quiz?"
            description="Do you want to reattempt this Quiz? Your previous progress will be cleared."
            confirmText="Yes, Reattempt"
            onCancel={() => {
              setShowConfirmModal(false);
              setSelectedQuizForReattempt(null);
            }}
            onConfirm={handleModalConfirm}
          />
        )}
      </div>
    </div>
  );
};

const NoQuizIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="64"
    height="64"
    viewBox="0 0 64 64"
    fill="none"
  >
    <path
      d="M32 8C18.745 8 8 18.745 8 32C8 45.255 18.745 56 32 56C45.255 56 56 45.255 56 32C56 18.745 45.255 8 32 8ZM32 52C21.506 52 12 42.494 12 32C12 21.506 21.506 12 32 12C42.494 12 52 21.506 52 32C52 42.494 42.494 52 32 52Z"
      fill="#6B7280"
    />
    <path
      d="M32 24C29.791 24 28 25.791 28 28H24C24 23.582 27.582 20 32 20C36.418 20 40 23.582 40 28C40 31.192 38.054 33.916 35.248 35.156C34.478 35.496 34 36.258 34 37.104V38H30V37.104C30 34.654 31.434 32.444 33.666 31.458C35.058 30.846 36 29.496 36 28C36 25.791 34.209 24 32 24Z"
      fill="#6B7280"
    />
    <circle cx="32" cy="44" r="2" fill="#6B7280" />
  </svg>
);

export default QuizPage;
