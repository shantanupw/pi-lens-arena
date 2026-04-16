import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import SidepanelHeader from "@/shared/components/SidepanelHeader";
import { PdfViewer } from "@/shared/components/PdfViewer";
import { apiClient } from "@/shared/services/api-client";
import { QUIZ_API_URLS } from "@/shared/constants/api.constants";
import ConfirmationModal from "@/web/components/ConfirmationModal";
import { useSidepanelOptionListener } from "@/extension/sidepanel/hooks/useSidepanelOptionListener";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking/constants";

type ExamType = string;

interface ExamFilter {
  id: ExamType;
  label: string;
}

interface QuizStatus {
  quizId: string;
  action: "Start" | "Resume" | "Re-attempt";
  totalQuestions: number;
  createdAt?: string;
  attemptId?: string;
  lastAttemptedAt?: string;
  questionsAttemptedCount?: number;
  lastCompletedAt?: string;
  correctCount?: number;
  skipCount?: number;
  incorrectCount?: number;
}

interface ChapterData {
  chapterId: string;
  chapter: string;
  questionsPerYear: number;
  pdf: string;
  quizId: string;
  quizStatus?: QuizStatus;
}

interface ChapterOption {
  id: string;
  name: string;
  pdfLink: string;
  quizId: string;
}

interface LocationState {
  examFilters: ExamFilter[];
  selectedExam: ExamType;
  allExamData: Record<string, ChapterData[]>;
  chaptersData: ChapterData[];
  userStatusData?: Record<string, QuizStatus>;
  selectedChapterId?: string; // Optional: pre-select a specific chapter
}

interface PyqsDetailPageProps {
  /** Practice state: 'not-started' | 'in-progress' | 'completed' */
  practiceState?: PracticeState;
  onDownloadClick?: () => void;
  onPracticeClick?: () => void;
}

export type PracticeState = "not-started" | "in-progress" | "completed";

const PyqsDetailPage = (props: PyqsDetailPageProps) => {
  const { practiceState = "not-started", onPracticeClick } = props;

  const onDownloadClick = async () => {
    if (!activePdfLink) {
      console.log("downloadError", {
        error: "No PDF link available",
        activePdfLink,
      });
      return;
    }

    try {
      // Generate filename from exam type and chapter name
      const selectedExamLabel =
        examFilters.find((filter) => filter.id === selectedExam)?.label ||
        selectedExam;
      const chapterName = selectedChapter?.name || "Chapter";
      const sanitizedExamLabel = selectedExamLabel.replace(
        /[^a-zA-Z0-9]/g,
        "-",
      );
      const sanitizedChapterName = chapterName.replace(/[^a-zA-Z0-9]/g, "-");
      const downloadTitle = `PYQs-${sanitizedExamLabel}-${sanitizedChapterName}`;

      // Fetch the PDF
      const response = await fetch(activePdfLink, {
        method: "GET",
        mode: "cors",
      });

      if (!response.ok) {
        throw new Error(
          `Failed to download file: ${response.status} ${response.statusText}`,
        );
      }

      const blob = await response.blob();
      const blobUrlToUse = window.URL.createObjectURL(blob);

      // Create download link and trigger download
      const link = document.createElement("a");
      link.href = blobUrlToUse;
      link.download = `${downloadTitle}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Track download_pyq
      trackGaEvent(GAEventName.PI_LENS_VIDEO_PYQ_ACTIONS, {
        action: "download_pyq",
        exams_shown: examFilters.map((f) => f.label).join(", "),
        exam_selected: selectedExamLabel,
        chapter: selectedChapter?.name,
      });

      // Revoke the blob URL
      window.URL.revokeObjectURL(blobUrlToUse);
    } catch (error) {
      console.log("downloadError", {
        error,
        activePdfLink,
        selectedChapter: selectedChapter?.name,
      });
      // Fallback: try to open in new tab
      const link = document.createElement("a");
      link.href = activePdfLink;
      link.download = `${selectedChapter?.name || "PYQs"}.pdf`;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState | null;

  // Listen for module switches from floating icon
  useSidepanelOptionListener();

  // Get data from navigation state
  const examFiltersFromState = locationState?.examFilters || [];
  const selectedExamFromState = locationState?.selectedExam || "";
  const allExamDataFromState = locationState?.allExamData || {};
  const userStatusDataFromState = locationState?.userStatusData || {};

  /**
   * Convert quizStatus action to PracticeState
   */
  const getPracticeStateFromAction = (action?: string): PracticeState => {
    if (!action) return "not-started";

    switch (action) {
      case "Start":
        return "not-started";
      case "Resume":
        return "in-progress";
      case "Re-attempt":
        return "completed";
      default:
        return "not-started";
    }
  };

  // Convert chapter data to chapter options format
  const convertToChapterOptions = (
    chapters: ChapterData[],
  ): ChapterOption[] => {
    return chapters.map((chapter) => ({
      id: chapter.chapterId,
      name: chapter.chapter,
      pdfLink: chapter.pdf,
      quizId: chapter.quizId,
    }));
  };

  const [selectedExam, setSelectedExam] = useState<ExamType>(
    selectedExamFromState,
  );
  const [allExamData] =
    useState<Record<string, ChapterData[]>>(allExamDataFromState);
  const [examFilters] = useState<ExamFilter[]>(examFiltersFromState);

  // Derive chapters from selected exam
  const chapters = useMemo(() => {
    const chaptersData = allExamData[selectedExam] || [];
    return convertToChapterOptions(chaptersData);
  }, [selectedExam, allExamData]);

  const showExamFilters = examFilters.length > 1;
  const showChapterDropdown = chapters.length > 1;

  // Pre-select chapter if provided in location state
  const initialChapterIndex = useMemo(() => {
    const chapterId = locationState?.selectedChapterId;
    if (!chapterId || !chapters.length) return 0;

    const index = chapters.findIndex((ch) => ch.id === chapterId);
    return index >= 0 ? index : 0;
  }, [locationState?.selectedChapterId, chapters]);

  const [selectedChapterIndex, setSelectedChapterIndex] =
    useState(initialChapterIndex);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [localUserStatusData] = useState<Record<string, QuizStatus>>(
    userStatusDataFromState,
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Reset chapter index when exam changes
  useEffect(() => {
    setSelectedChapterIndex(0);
  }, [selectedExam]);

  // Update selectedChapterIndex when initialChapterIndex changes (e.g., when chapters load/update)
  useEffect(() => {
    setSelectedChapterIndex(initialChapterIndex);
  }, [initialChapterIndex]);

  const selectedChapter = useMemo(() => {
    if (!chapters.length) {
      return null;
    }
    return chapters[selectedChapterIndex] || chapters[0];
  }, [chapters, selectedChapterIndex]);

  // Calculate practiceState from selected chapter's quizStatus
  const calculatedPracticeState = useMemo((): PracticeState => {
    // Use prop if provided (for external control)
    if (practiceState !== "not-started") {
      return practiceState;
    }

    // Otherwise, calculate from quizStatus
    if (!selectedChapter?.quizId) {
      return "not-started";
    }

    const quizStatus =
      localUserStatusData[selectedChapter.quizId] ||
      allExamDataFromState[selectedExam]?.find(
        (ch) => ch.quizId === selectedChapter.quizId,
      )?.quizStatus;

    return getPracticeStateFromAction(quizStatus?.action);
  }, [
    practiceState,
    selectedChapter,
    localUserStatusData,
    allExamDataFromState,
    selectedExam,
  ]);

  const activePdfLink = selectedChapter?.pdfLink;

  const handleChapterSelect = (index: number) => {
    const chapterName = chapters[index]?.name;
    const selectedExamLabel =
      examFilters.find((filter) => filter.id === selectedExam)?.label ||
      selectedExam;

    trackGaEvent(GAEventName.PI_LENS_VIDEO_PYQ_ACTIONS, {
      action: "chapter_selected",
      exams_shown: examFilters.map((f) => f.label).join(", "),
      exam_selected: selectedExamLabel,
      chapter: chapterName,
    });

    setSelectedChapterIndex(index);
    setIsDropdownOpen(false);
  };

  /**
   * Handle sync button click - opens reattempt confirmation modal
   */
  const handleSyncClick = () => {
    const quizId = selectedChapter?.quizId;
    const quizStatus = localUserStatusData[quizId || ""];
    const attemptId = quizStatus?.attemptId;

    if (!attemptId) {
      console.warn("No attemptId available for refresh");
      return;
    }

    setShowConfirmModal(true);
  };

  /**
   * Handle modal confirmation - reset quiz and navigate to fresh attempt
   */
  const handleModalConfirm = async () => {
    const quizId = selectedChapter?.quizId;
    if (!quizId) return;

    const quizStatus = localUserStatusData[quizId];
    const attemptId = quizStatus?.attemptId;

    // If there's an existing attempt, reset it first
    if (attemptId) {
      setIsRefreshing(true);
      try {
        await apiClient.post(QUIZ_API_URLS.refreshQuiz, {
          attemptId,
          quizId: quizId,
        });
      } catch (error) {
        console.error("Failed to reset quiz:", error);
        setIsRefreshing(false);
        setShowConfirmModal(false);
        return;
      }
      setIsRefreshing(false);
    }

    setShowConfirmModal(false);
    navigate("/pyqs/practice", {
      state: {
        quizId: quizId,
        module: "pyq",
        isResume: false,
      },
    });
  };

  const handleBackClick = () => {
    navigate("/pyqs");
  };

  return (
    <div className="flex h-screen min-h-0 flex-col bg-grey-6">
      {/* Header */}
      <SidepanelHeader
        title={
          <h1 className="text-lg font-bold text-text-heading flex flex-col justify-center leading-0 truncate min-w-0">
            Previous Year Questions (PYQs)
          </h1>
        }
        className="flex-shrink-0 p-4 border-b border-grey-200"
        contentClassName="flex-1 min-w-0"
        showBackButton
        onBackClick={handleBackClick}
        showDownloadButton={true}
        onDownloadClick={onDownloadClick}
      />

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Exam Type Filter - Conditional based on API response */}
        {showExamFilters && (
          <div className="flex flex-shrink-0 flex-wrap gap-2 p-4 pb-2">
            {examFilters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => {
                  setSelectedExam(filter.id);
                  trackGaEvent(GAEventName.PI_LENS_VIDEO_PYQ_ACTIONS, {
                    action: "exam_select_click",
                    exams_shown: examFilters.map((f) => f.label).join(", "),
                    exam_selected: filter.label,
                  });
                }}
                className={`shrink-0 px-3 py-2 rounded-full text-sm font-medium transition-colors ${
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

        {/* Chapter Dropdown - Conditional based on API response */}
        {showChapterDropdown && (
          <div className="relative flex-shrink-0 px-4 py-2">
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-lg border border-grey-200 bg-grey-10 px-4 py-3 text-left text-sm text-text-heading focus:outline-none"
            >
              <span className="truncate">{selectedChapter?.name}</span>
              <span
                className={`ml-3 inline-block h-0 w-0 border-x-[6px] border-t-[6px] border-x-transparent border-t-text-heading transition-transform ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute left-4 right-4 z-20 mt-2 rounded-lg border border-grey-200 bg-grey-10 shadow-lg">
                <ul className="max-h-60 overflow-y-auto py-1">
                  {chapters.map((chapter, index) => {
                    const isSelected = index === selectedChapterIndex;

                    return (
                      <li key={chapter.id}>
                        {index !== 0 && (
                          <div className="h-px bg-grey-200 mx-3" />
                        )}
                        <button
                          type="button"
                          onClick={() => handleChapterSelect(index)}
                          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-text-body hover:bg-grey-50"
                        >
                          <span className="mr-4 flex-1">{chapter.name}</span>
                          <span
                            className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? "border-[#8B7BF7] bg-[#251F3A]"
                                : "border-grey-300"
                            }`}
                          >
                            <span
                              className={`h-3 w-3 rounded-full ${
                                isSelected ? "bg-[#8B7BF7]" : "bg-transparent"
                              }`}
                            />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* PDF Viewer */}
        <div className="min-h-0 flex-1 overflow-hidden">
          <PdfViewer
            pdfUrl={activePdfLink}
            showZoomControls={true}
            backgroundColor="bg-grey-6"
            textColor="text-text-body"
            className="h-full min-h-0 overflow-hidden"
          />
        </div>
      </div>

      {/* Footer Button - hidden when no quizId available */}
      {selectedChapter?.quizId && selectedChapter.quizId.trim() !== "" && (
        <div className="flex-shrink-0 p-4 border-t border-grey-200">
          <PracticeButton
            practiceState={calculatedPracticeState}
            isRefreshing={isRefreshing}
            onSyncClick={handleSyncClick}
            onClick={() => {
              if (onPracticeClick) {
                onPracticeClick();
              } else {
                // Track practice/resume/reattempt click
                const selectedExamLabel =
                  examFilters.find((filter) => filter.id === selectedExam)
                    ?.label || selectedExam;

                let action = "";
                if (calculatedPracticeState === "not-started")
                  action = "practice_pyq_click";
                else if (calculatedPracticeState === "in-progress")
                  action = "resume_pyq_click";
                else if (calculatedPracticeState === "completed")
                  action = "reattempt_pyq_click";

                if (action) {
                  trackGaEvent(GAEventName.PI_LENS_VIDEO_PYQ_ACTIONS, {
                    action,
                    exams_shown: examFilters.map((f) => f.label).join(", "),
                    exam_selected: selectedExamLabel,
                    chapter: selectedChapter?.name,
                  });
                }

                // Show confirmation modal for reattempt
                if (calculatedPracticeState === "completed") {
                  setShowConfirmModal(true);
                  return;
                }

                // Navigate to practice screen with quizId and attemptId if available
                const quizStatus =
                  localUserStatusData[selectedChapter?.quizId || ""] ||
                  allExamDataFromState[selectedExam]?.find(
                    (ch) => ch.quizId === selectedChapter?.quizId,
                  )?.quizStatus;

                navigate("/pyqs/practice", {
                  state: {
                    quizId: selectedChapter?.quizId,
                    attemptId: quizStatus?.attemptId,
                    module: "pyq", // Specify module for feedback cooldown tracking
                    isResume: calculatedPracticeState === "in-progress", // Flag to indicate resume flow
                  },
                });
              }
            }}
          />

          {/* Confirmation Modal for reattempt */}
          {showConfirmModal && (
            <ConfirmationModal
              title="Reattempt PYQs?"
              description="Do you want to reattempt the PYQs? Your progress will be lost."
              confirmText="Yes, Reattempt"
              onCancel={() => setShowConfirmModal(false)}
              onConfirm={handleModalConfirm}
            />
          )}
        </div>
      )}
    </div>
  );
};

// Practice Button Component with 3 states
interface PracticeButtonProps {
  practiceState: PracticeState;
  onClick: () => void;
  disabled?: boolean;
  isRefreshing?: boolean;
  onSyncClick?: () => void;
}

const PracticeButton = ({
  practiceState,
  onClick,
  disabled = false,
  isRefreshing = false,
  onSyncClick,
}: PracticeButtonProps) => {
  const buttonConfig = {
    "not-started": {
      label: "Practice some PYQs",
      showSyncIcon: false,
    },
    "in-progress": {
      label: "Resume Practice",
      showSyncIcon: true,
    },
    completed: {
      label: "Reattempt PYQs",
      showSyncIcon: false,
    },
  };

  const { label, showSyncIcon } = buttonConfig[practiceState];

  return (
    <div className="flex items-center gap-3">
      {/* Sync Icon Box - Only shown for in-progress state */}
      {showSyncIcon && (
        <button
          onClick={onSyncClick}
          disabled={isRefreshing}
          className={`flex items-center justify-center w-12 h-12 rounded-lg border border-grey-200 bg-grey-10 transition-colors ${
            isRefreshing
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-grey-50 cursor-pointer"
          }`}
        >
          <SyncIcon className={isRefreshing ? "animate-spin" : ""} />
        </button>
      )}

      {/* Main Button */}
      <button
        onClick={disabled ? undefined : onClick}
        disabled={disabled}
        className={`flex-1 flex items-center justify-center gap-2 bg-white text-grey-6 font-semibold py-3 px-4 rounded-lg transition-colors ${
          disabled
            ? "opacity-50 cursor-not-allowed"
            : "hover:bg-grey-900 cursor-pointer"
        }`}
      >
        <span>{label}</span>
        <ArrowRightIcon />
      </button>
    </div>
  );
};

// Arrow Right Icon
const ArrowRightIcon = () => (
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
);

// Sync/Refresh Icon for Resume Practice
const SyncIcon = ({ className = "" }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    className={className}
  >
    <path
      d="M14.1667 2.5V6.66667H10M5.83333 17.5V13.3333H10M2.5 10C2.5 5.85786 5.85786 2.5 10 2.5C12.7614 2.5 15.1756 4.01247 16.4167 6.25M17.5 10C17.5 14.1421 14.1421 17.5 10 17.5C7.23858 17.5 4.82437 15.9875 3.58333 13.75"
      stroke="#D9D9DA"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default PyqsDetailPage;
