import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Back from "@/extension/sidepanel/assets/Back";
import { useSidepanelNavigation } from "@/extension/sidepanel/hooks/useSidepanelNavigation";
import { useSidepanelOptionListener } from "@/extension/sidepanel/hooks/useSidepanelOptionListener";
import { apiClient } from "@/shared/services/api-client";
import { QUIZ_API_URLS } from "@/shared/constants/api.constants";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking/constants";

// API Response Types
interface ChapterApiData {
  chapterId: string;
  chapterName: string;
  pdf: string;
  quizId: string;
  previousYearQuestionCount: number;
}

interface ExamData {
  name: string;
  chapters: ChapterApiData[];
}

interface PyqApiResponse {
  success: boolean;
  statusCode: number;
  data: {
    videoId: string;
    exams: ExamData[];
  };
}

interface ChapterData {
  chapterId: string;
  chapter: string;
  questionsPerYear: number;
  pdf: string;
  quizId: string;
  quizStatus?: QuizStatus; // User status for this quiz
}

interface UserStatusRequest {
  quizIds: string[];
}

interface QuizStatus {
  quizId: string;
  action: "Start" | "Resume" | "Re-attempt";
  totalQuestions: number;
  createdAt?: string; // For "Start" action
  attemptId?: string; // For "Resume" action
  lastAttemptedAt?: string; // For "Resume" action
  questionsAttemptedCount?: number; // For "Resume" action
  lastCompletedAt?: string; // For "Re-attempt" action
  correctCount?: number; // For "Re-attempt" action
  skipCount?: number; // For "Re-attempt" action
  incorrectCount?: number; // For "Re-attempt" action
}

interface UserStatusResponse {
  statusCode?: number;
  success?: boolean;
  data?: {
    quizStatuses?: QuizStatus[];
  };
  from?: string;
}

type ExamType = string;

interface ExamFilter {
  id: ExamType;
  label: string;
}

interface PyqsPageProps {
  onHomeClick?: () => void;
  onCloseClick?: () => void;
  onViewPYQsClick?: () => void;
}

const PyqsPage = (props: PyqsPageProps) => {
  const { onViewPYQsClick, onHomeClick } = props;
  const navigate = useNavigate();
  const { navigateToHome } = useSidepanelNavigation();

  // Listen for module switches from floating icon
  useSidepanelOptionListener();

  // Get videoEntity and currentVideoId from context
  const { videoEntity, currentVideoId } = useSidepanelContext();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [examFilters, setExamFilters] = useState<ExamFilter[]>([]);
  const [selectedExam, setSelectedExam] = useState<ExamType>("");
  const [chaptersData, setChaptersData] = useState<ChapterData[]>([]);
  const [allExamData, setAllExamData] = useState<Record<string, ChapterData[]>>(
    {},
  );
  const [userStatusData, setUserStatusData] = useState<Record<string, any>>({});

  // Extract PYQ entity state synchronously from videoEntity for dependency tracking
  const pyqEntityState = useMemo((): string | null => {
    if (videoEntity?.entities) {
      const pyqEntity = videoEntity.entities.find(
        (entity: any) => entity?.type === "PYQ",
      );
      if (pyqEntity?.state) {
        return pyqEntity.state;
      }
    }
    return null;
  }, [videoEntity]);

  // Track the last processed state to prevent duplicate API calls
  const lastProcessedStateRef = useRef<string | null>(null);
  const lastProcessedVideoIdRef = useRef<string | null>(null);

  /**
   * Get the video ID from the active tab or from stored CURRENT_VIDEO_ENTITY
   */
  const getActiveTabVideoId = useCallback(async (): Promise<string | null> => {
    // First try chrome.tabs.query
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
        // Ignore tab query errors
      }
    }

    // Fallback: Get videoId from CURRENT_VIDEO_ENTITY in storage
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
        if (result?.CURRENT_VIDEO_ENTITY?.videoId) {
          return result.CURRENT_VIDEO_ENTITY.videoId;
        }
      } catch {
        // Ignore storage errors
      }
    }

    return null;
  }, []);

  /**
   * Fetch user status for given quizIds
   * Handles edge cases gracefully
   */
  const fetchUserStatus = async (
    quizIds: string[],
  ): Promise<UserStatusResponse | null> => {
    try {
      if (!quizIds?.length) return null;

      const validQuizIds = quizIds.filter(
        (id) => id && typeof id === "string" && id.trim() !== "",
      );

      if (!validQuizIds.length) return null;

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
        return null;
      }

      const queryJson = {
        videoId,
      };

      const params = new URLSearchParams(queryJson).toString();

      const payload: UserStatusRequest = {
        quizIds: validQuizIds,
      };

      const response = (await apiClient.post(
        `${QUIZ_API_URLS.userStatus}?${params}`,
        payload,
      )) as UserStatusResponse;

      return response;
    } catch (error: unknown) {
      console.error("Failed to fetch user status:", error);
      return null;
    }
  };

  /**
   * Extract PYQ entity state from video entity data
   */
  const extractPyqEntityState = useCallback(async (): Promise<
    string | null
  > => {
    // First try videoEntity from context
    if (videoEntity?.entities) {
      const pyqEntity = videoEntity.entities.find(
        (entity: any) => entity?.type === "PYQ",
      );
      if (pyqEntity?.state) {
        return pyqEntity.state;
      }
    }

    // Try to get from storage if not in context
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
        const storedEntity = result?.CURRENT_VIDEO_ENTITY;
        if (storedEntity?.videoEntity?.data?.entities) {
          const pyqEntity = storedEntity.videoEntity.data.entities.find(
            (entity: any) => entity?.type === "PYQ",
          );
          if (pyqEntity?.state) {
            return pyqEntity.state;
          }
        }
      } catch (error) {
        console.error("[PYQ] Error getting entity state from storage:", error);
      }
    }

    return null;
  }, [videoEntity]);

  useEffect(() => {
    let isMounted = true;

    const fetchPyqData = async () => {
      try {
        // Get videoId from context or fallback to async extraction
        let videoId = currentVideoId;
        if (!videoId) {
          videoId = await getActiveTabVideoId();
        }

        if (!videoId) {
          if (isMounted) {
            setIsLoading(false);
            setError(
              "Unable to get video ID. Please make sure you're on a YouTube video.",
            );
          }
          return;
        }

        // Reset refs if videoId changed (new video)
        if (videoId !== lastProcessedVideoIdRef.current) {
          console.log("[PYQ] Video ID changed, resetting state tracking", {
            oldVideoId: lastProcessedVideoIdRef.current,
            newVideoId: videoId,
          });
          lastProcessedStateRef.current = null;
          lastProcessedVideoIdRef.current = videoId;
        }

        setIsLoading(true);
        setError(null);

        // Get entity state - try from context first, then async extraction
        let currentState = pyqEntityState;
        if (!currentState) {
          currentState = await extractPyqEntityState();
        }

        const currentNormalizedState =
          currentState?.toUpperCase()?.trim() || null;

        console.log("[PYQ] Checking entity state", {
          pyqEntityState,
          currentState,
          currentNormalizedState,
          lastProcessedState: lastProcessedStateRef.current,
          videoId,
          lastProcessedVideoId: lastProcessedVideoIdRef.current,
        });

        // Skip if state hasn't changed for the same video (prevent duplicate API calls)
        // But don't skip if currentNormalizedState is null (need to fetch state first)
        if (
          currentNormalizedState !== null &&
          currentNormalizedState === lastProcessedStateRef.current &&
          videoId === lastProcessedVideoIdRef.current
        ) {
          console.log("[PYQ] State unchanged, skipping fetch");
          if (isMounted) {
            setIsLoading(false);
          }
          return;
        }

        // Update the ref to track this state
        lastProcessedStateRef.current = currentNormalizedState;

        // Only fetch PYQ data if entity state is COMPLETED
        if (currentNormalizedState !== "COMPLETED") {
          if (isMounted) {
            setIsLoading(false);
            if (
              currentNormalizedState === "IN_PROCESS" ||
              currentNormalizedState === "PENDING"
            ) {
              setError("PYQ data is being processed. Please wait...");
            } else if (currentNormalizedState === "SKIPPED") {
              setError("PYQ data is not available for this video");
            } else if (currentNormalizedState === "FAILED") {
              setError("Failed to process PYQ data for this video");
            } else if (!currentState) {
              setError("PYQ entity state not available");
            } else {
              setError(`PYQ data is not available (State: ${currentState})`);
            }
          }
          return;
        }

        const response: PyqApiResponse = await apiClient.get(
          `/pi-lens-service/pyq/${videoId}`,
        );

        if (response?.success && response?.data) {
          const { data } = response;

          // Check if exams array exists and has data
          if (
            !data.exams ||
            !Array.isArray(data.exams) ||
            data.exams.length === 0
          ) {
            if (isMounted) {
              setError("No PYQ data available for this video");
            }
            return;
          }

          // Create exam filters from exams array
          const filters: ExamFilter[] = data.exams.map((exam) => ({
            id: exam.name,
            label: exam.name,
          }));
          setExamFilters(filters);

          // Process chapters data for each exam type
          const processedData: Record<string, ChapterData[]> = {};
          data.exams.forEach((exam) => {
            if (
              exam?.chapters &&
              Array.isArray(exam.chapters) &&
              exam.chapters.length > 0
            ) {
              processedData[exam.name] = exam.chapters.map((chapter) => ({
                chapterId: chapter.chapterId,
                chapter: chapter.chapterName,
                questionsPerYear: chapter.previousYearQuestionCount,
                pdf: chapter.pdf,
                quizId: chapter.quizId,
              }));
            }
          });

          // Check if we have any processed data
          const hasProcessedData = Object.keys(processedData).length > 0;
          console.log("[PYQ] Processed data check", {
            hasProcessedData,
            processedDataKeys: Object.keys(processedData),
            examsCount: data.exams.length,
          });

          if (!hasProcessedData) {
            console.log("[PYQ] No processed data found, showing error");
            if (isMounted) {
              setIsLoading(false);
              setError("No chapters found in PYQ data for this video");
            }
            return;
          }

          // Extract all quizIds from processed data (filter out empty strings)
          const allQuizIds: string[] = [];
          Object.values(processedData).forEach((chapters) => {
            chapters.forEach((chapter) => {
              if (chapter.quizId && chapter.quizId.trim() !== "") {
                allQuizIds.push(chapter.quizId);
              }
            });
          });

          // Determine initial selected exam - use first exam that has chapters
          const firstExamWithChapters = Object.keys(processedData)[0] || "";
          const firstExam = firstExamWithChapters || data.exams[0]?.name || "";

          // Fetch user status for all quizIds if available
          if (allQuizIds.length > 0) {
            try {
              const userStatusResponse = await fetchUserStatus(allQuizIds);
              if (userStatusResponse?.data?.quizStatuses) {
                // Convert array to Record<quizId, QuizStatus> for easy lookup
                const statusMap: Record<string, QuizStatus> = {};
                userStatusResponse.data.quizStatuses.forEach((status) => {
                  if (status.quizId) {
                    statusMap[status.quizId] = status;
                  }
                });
                setUserStatusData(statusMap);

                // Update processedData with quiz status
                Object.keys(processedData).forEach((examType) => {
                  processedData[examType] = processedData[examType].map(
                    (chapter) => ({
                      ...chapter,
                      quizStatus: statusMap[chapter.quizId],
                    }),
                  );
                });
              }
            } catch (err) {
              console.error("Error fetching user status:", err);
              // Continue even if user status fails
            }
          }

          if (!isMounted) return;

          // Set all exam data (with or without quiz status)
          setAllExamData(processedData);

          // Set initial selected exam and chapters
          if (firstExam && processedData[firstExam]) {
            setSelectedExam(firstExam);
            setChaptersData(processedData[firstExam]);

            // Track view_pyq and exams_shown
            const examNames = data.exams.map((e) => e.name).join(", ");
            const initialExam = firstExam;

            trackGaEvent(GAEventName.PI_LENS_VIDEO_PYQ_ACTIONS, {
              action: "view_pyq",
              exams_shown: examNames,
              exam_selected: initialExam,
            });
          } else {
            // Fallback: set first available exam
            const firstAvailableExam = Object.keys(processedData)[0];
            if (firstAvailableExam) {
              setSelectedExam(firstAvailableExam);
              setChaptersData(processedData[firstAvailableExam]);
            } else {
              // No chapters available
              setIsLoading(false);
              setError("No chapters found in PYQ data for this video");
              return;
            }
          }
        } else {
          if (isMounted) {
            setError("Failed to fetch PYQ data");
          }
        }
      } catch (err) {
        console.error("Error fetching PYQ data:", err);
        if (isMounted) {
          setError("Failed to load PYQ data");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchPyqData();

    return () => {
      isMounted = false;
    };
  }, [pyqEntityState, currentVideoId]);

  // Update chapters when selected exam changes
  useEffect(() => {
    if (selectedExam && allExamData[selectedExam]) {
      setChaptersData(allExamData[selectedExam]);
    }
  }, [selectedExam, allExamData]);

  const showExamFilters = examFilters.length > 1;

  const handleViewPYQsClick = () => {
    if (onViewPYQsClick) {
      onViewPYQsClick();
    } else {
      // Navigate to PYQs detail page with all data
      navigate(`/pyqs/detail`, {
        state: {
          examFilters,
          selectedExam,
          allExamData,
          chaptersData,
          userStatusData, // Pass user status data for CTA determination
        },
      });
    }
  };

  const handleChapterClick = (chapter: ChapterData) => {
    // Track chapter click
    trackGaEvent(GAEventName.PI_LENS_VIDEO_PYQ_ACTIONS, {
      action: "chapter_click",
      chapter_name: chapter.chapter,
      exam_type: selectedExam,
      has_pdf: Boolean(chapter.pdf),
    });

    // Navigate to PYQs detail page with the selected chapter pre-selected
    navigate("/pyqs/detail", {
      state: {
        examFilters,
        selectedExam,
        allExamData,
        chaptersData,
        userStatusData,
        selectedChapterId: chapter.chapterId, // Pre-select this chapter
      },
    });
  };

  return (
    <div className="flex h-screen flex-col bg-grey-6">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-grey-200">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <button
            type="button"
            onClick={() => (onHomeClick ? onHomeClick() : navigateToHome())}
            className="cursor-pointer p-2 shrink-0"
            aria-label="Back to Pi Lens home"
          >
            <Back />
          </button>
          <h1 className="min-w-0 truncate text-lg font-bold text-text-heading">
            Previous Year Questions (PYQs)
          </h1>
        </div>
        {/* <div className="flex items-center gap-3">
          <div
            className="cursor-pointer p-2"
            onClick={onCloseClick ?? closeSidepanel}
          >
            <Close />
          </div>
        </div> */}
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-auto">
        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center h-full">
            <div className="text-text-body">Loading...</div>
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="flex items-center justify-center h-full">
            <div className="text-auxillary-red-400">{error}</div>
          </div>
        )}

        {/* Data Content */}
        {!isLoading && !error && (
          <>
            {/* Title Section */}
            <div className="mb-4">
              <h2 className="text-base font-semibold text-text-heading">
                PYQs from {chaptersData.length}{" "}
                {chaptersData.length === 1 ? "chapter" : "chapters"} in this
                video
              </h2>
              <p className="text-sm text-text-option mt-1">
                These PYQs are from last 5 years' exam data
              </p>
            </div>

            {/* Exam Type Filter - Conditional based on API response */}
            {showExamFilters && (
              <div className="flex gap-3 mb-4">
                {examFilters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => {
                      setSelectedExam(filter.id);
                      trackGaEvent(GAEventName.PI_LENS_VIDEO_PYQ_ACTIONS, {
                        action: "exam_select_click",
                        exam_selected: filter.label,
                        exams_shown: examFilters.map((f) => f.label).join(", "),
                      });
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      selectedExam === filter.id
                        ? "bg-grey-50 border border-[#8B7BF7] text-white"
                        : "bg-grey-50 border border-grey-200 text-text-body hover:border-grey-300"
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            )}

            {/* Table */}
            <div className="rounded-lg overflow-hidden border border-grey-200">
              {/* Table Header */}
              <div className="flex bg-grey-50">
                <div className="flex-1 px-2 sm:px-4 py-3 min-w-0">
                  <span className="text-sm font-medium text-text-option">
                    Chapters
                  </span>
                </div>
              </div>

              {/* Table Body */}
              {chaptersData.length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <span className="text-sm text-text-body">
                    No chapters found
                  </span>
                </div>
              ) : (
                chaptersData?.map((item, index) => (
                  <button
                    type="button"
                    key={item.chapterId || index}
                    onClick={() => handleChapterClick(item)}
                    className={`flex items-center cursor-pointer transition-all hover:bg-grey-200 w-full text-left ${
                      index !== chaptersData.length - 1
                        ? "border-b border-grey-200"
                        : ""
                    } ${index % 2 === 0 ? "bg-grey-10" : "bg-grey-50"}`}
                  >
                    <div className="flex-1 px-2 sm:px-4 py-3.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-text-heading break-words hover:text-[#8B7BF7] transition-colors">
                          {item.chapter}
                        </span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          className="flex-shrink-0 opacity-60"
                        >
                          <path
                            d="M6 12L10 8L6 4"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* Footer Button */}
      {!isLoading && !error && chaptersData.length > 0 && (
        <div className="p-4 border-t border-grey-200">
          <button
            onClick={handleViewPYQsClick}
            className="w-full flex items-center justify-center gap-2 bg-white text-grey-6 font-semibold py-3 px-4 rounded-lg hover:bg-grey-900 transition-colors"
          >
            <span>View PYQs</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M4.16669 10H15.8334M15.8334 10L10 4.16667M15.8334 10L10 15.8333"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default PyqsPage;
