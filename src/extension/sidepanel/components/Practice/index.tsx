import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useLocalLottie } from "@/shared/hooks/useLocalLottie";
import { quizSubmitSuccess } from "@lottie";
import { useSidepanelOptionListener } from "@/extension/sidepanel/hooks/useSidepanelOptionListener";
import ExitModal from "./ExitModal";
import ReportQuestionModal, {
  ReportQuestionSubmitData,
} from "./ReportQuestionModal";
import SolutionFeedbackModal, {
  SolutionFeedbackSubmitData,
} from "./SolutionFeedbackModal";
import QuizFeedbackModal, {
  QuizFeedbackSubmitData,
  shouldShowQuizFeedback,
  incrementQuestionCount,
  PracticeModule,
} from "./QuizFeedbackModal";
import QuestionsLegendPanel from "./QuestionsLegendPanel";
import { QUIZ_API_URLS } from "@/shared/constants/api.constants";
import { apiClient } from "@/shared/services/api-client";
import Header from "./components/Header";
import QuestionNavigation from "./components/QuestionNavigation";
import QuestionContent from "./components/QuestionContent";
import Footer from "./components/Footer";
import SolutionModal from "./components/SolutionModal";
import PercentileFeedback from "./components/PercentileFeedback";
import MotivationalCallout from "./components/MotivationalCallout";
import type { CalloutTrigger } from "./components/MotivationalCallout";
import { QuestionType, AnswerState, BACKEND_QUESTION_TYPES } from "./types";
import { getVideoIdFromUrl } from "../Resources/lib";
import "./quiz-animations.css";

/** Default quiz time limit in seconds (30 minutes) */
const DEFAULT_QUIZ_TIME_SECONDS = 30 * 60;

interface Option {
  id: string;
  label: string;
  text: string;
}

export interface Question {
  id: string;
  questionNumber: number;
  year?: string;
  questionText: string;
  questionImage?: string;
  options: Option[];
  correctAnswerIds: string[]; // Array of correct answer option ids (single item for single select, multiple for multi-select)
  questionType: QuestionType; // "single" or "multiple"
  solution?: string; // Solution text for the question
  correctAnswer?: string; // Correct answer for numeric questions
}

interface ApiQuizQuestion {
  questionId: string;
  questionText: string;
  options: Record<string, string>;
  questionOrder?: number;
  questionType?: string;
  yearOfExamination?: number;
}

interface ApiQuizResponse {
  data?: {
    quizId?: string;
    quizTitle?: string;
    // Using index signature to allow extra fields like quizTopic without strict typing
    [key: string]: any;
    questions?: ApiQuizQuestion[];
  };
}

interface SubmitAnswerRequest {
  quizId?: string;
  questionId: string;
  selectedOption?: string;
  selectedOptions?: string[];
  attemptId?: string;
  selectedAnswer?: number;
}

interface SubmitAnswerResponse {
  statusCode: number;
  data?: {
    isCorrect?: boolean;
    explanation?: string;
    correctAnswerInt?: number;
    attemptId?: string;
    correctOption?: string | string[];
    correctOptions?: string[];
  };
  success?: boolean;
  from?: string;
}

interface SubmitQuizRequest {
  attemptId: string;
}

interface SubmitQuizResponse {
  statusCode: number;
  data?: {
    result?: {
      totalQuestion?: number;
      correct?: number;
      incorrect?: number;
      skipped?: number;
      accuracy?: number;
      time?: string;
      banner?: string;
      appDeeplink?: string;
      webDeepLink?: string;
    };
    message?: string;
  };
  success?: boolean;
  from?: string;
}

interface PracticePageProps {
  questions?: Question[];
  onBackClick?: () => void;
  onSubmitAnswer?: (
    questionId: string,
    selectedOptionIds: string[],
    isCorrect: boolean,
  ) => void;
  onReportClick?: (questionId: string) => void;
  onShowSolution?: (questionId: string) => void;
  /** Module type for tracking feedback cooldown separately */
  module?: PracticeModule;
}

// Resume quiz data types (passed from detail page)
interface ResumeQuizQuestion {
  questionId: string;
  questionText: string;
  options: Record<string, string>;
  selectedOption?: string;
  selectedOptions?: string[];
  isCorrect?: boolean;
  correctOption?: string | string[];
  correctOptions?: string[];
  explanation?: string;
  yearOfExamination?: number;
  questionType?: string;
  selectedAnswer?: number; // User's submitted answer for numeric questions
  correctAnswerInt?: number;
}

interface ResumeQuizData {
  quizId: string;
  quizTitle: string;
  quizTopic: string;
  attemptId: string;
  status: string;
  questions: ResumeQuizQuestion[];
  totalAnswers: number;
}

interface PracticeLocationState {
  quizId?: string;
  attemptId?: string;
  /** Module type passed via navigation state */
  module?: PracticeModule;
  /** Flag to indicate this is a resume flow */
  isResume?: boolean;
}

const PracticePage = (props: PracticePageProps) => {
  const {
    questions,
    onBackClick,
    onSubmitAnswer,
    onReportClick,
    onShowSolution,
    module: moduleProp,
  } = props;
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as PracticeLocationState | null;

  // Prevent body/html scroll when Practice quiz is active
  useEffect(() => {
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const rootEl = document.getElementById("root");
    const originalRootOverflow = rootEl?.style.overflow || "";

    document.body.style.overflow = "hidden";
    document.body.style.height = "100%";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.height = "100%";
    if (rootEl) {
      rootEl.style.overflow = "hidden";
      rootEl.style.height = "100%";
    }

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.height = "";
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.documentElement.style.height = "";
      if (rootEl) {
        rootEl.style.overflow = originalRootOverflow;
        rootEl.style.height = "";
      }
    };
  }, []);

  // Listen for module switches from floating icon
  useSidepanelOptionListener();

  // Redirect to appropriate entry point if accessed directly without required state
  // This only runs once on mount to prevent redirect loops
  useEffect(() => {
    // If no quizId in state and no questions passed as props, redirect to entry point
    const hasRequiredState =
      locationState?.quizId || (questions && questions.length > 0);

    if (!hasRequiredState) {
      // Determine redirect based on URL path
      const isQuizPractice = location.pathname.includes("/quiz/practice");
      const redirectPath = isQuizPractice ? "/quiz" : "/pyqs";
      console.warn(
        `Practice accessed directly without quizId. Redirecting to ${redirectPath}`,
      );
      navigate(redirectPath, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount

  // Determine module from props or location state (props take priority)
  const module: PracticeModule = moduleProp || locationState?.module || "pyq";

  const [questionList, setQuestionList] = useState<Question[]>(questions ?? []);
  // Initialize isLoading to true if we need to fetch quiz data (quizId present but no questions passed)
  const [isLoading, setIsLoading] = useState(
    !!(locationState?.quizId && (!questions || questions.length === 0)),
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [answerState, setAnswerState] = useState<AnswerState>(
    AnswerState.UNANSWERED,
  );
  const [showSolutionModal, setShowSolutionModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showReportQuestionModal, setShowReportQuestionModal] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [showSolutionFeedbackModal, setShowSolutionFeedbackModal] =
    useState(false);
  const [solutionFeedbackType, setSolutionFeedbackType] = useState<
    "upvote" | "downvote"
  >("upvote");
  const [isSubmittingSolutionFeedback, setIsSubmittingSolutionFeedback] =
    useState(false);
  const [showQuizFeedbackModal, setShowQuizFeedbackModal] = useState(false);
  const [isSubmittingQuizFeedback, setIsSubmittingQuizFeedback] =
    useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(false);
  const [exitModalVariant, setExitModalVariant] = useState<"finish" | "exit">(
    "finish",
  );
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [showLegendPanel, setShowLegendPanel] = useState(false);
  const [answeredQuestions, setAnsweredQuestions] = useState<
    Record<number, AnswerState.CORRECT | AnswerState.INCORRECT>
  >({});
  // Store selected options per question index (for resume flow)
  const [savedSelectedOptions, setSavedSelectedOptions] = useState<
    Record<number, string[]>
  >({});
  const [numericAnswers, setNumericAnswers] = useState<Record<string, string>>(
    {},
  );
  const [showNumericValidationError, setShowNumericValidationError] =
    useState(false);
  // Get quizId and attemptId from navigation state
  const initialQuizId = locationState?.quizId || null;
  const initialAttemptId = locationState?.attemptId || null;

  const [quizId, setQuizId] = useState<string | null>(initialQuizId);
  const [attemptId, setAttemptId] = useState<string | null>(initialAttemptId);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  // ── Engagement feature state ──
  const [currentStreak, setCurrentStreak] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeCallout, setActiveCallout] = useState<CalloutTrigger | null>(null);
  const [calloutKey, setCalloutKey] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [questionTimes, setQuestionTimes] = useState<number[]>([]);

  const quizActiveRef = useRef(true);
  const halfwayShownRef = useRef(false);
  const threequarterShownRef = useRef(false);
  const firstCorrectShownRef = useRef(false);

  // Celebration lottie animation - hide when animation completes
  const { containerRef: celebrationRef } = useLocalLottie({
    animationData: showCelebration ? quizSubmitSuccess : null,
    loop: false,
    autoplay: true,
    onComplete: () => setShowCelebration(false),
  });

  // ── Timer interval ──
  useEffect(() => {
    quizActiveRef.current = true;
    const interval = setInterval(() => {
      if (quizActiveRef.current) {
        setElapsedSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => {
      quizActiveRef.current = false;
      clearInterval(interval);
    };
  }, []);

  // Reset question start time when navigating to a new question
  useEffect(() => {
    setQuestionStartTime(Date.now());
  }, [currentQuestionIndex]);

  /**
   * Trigger a motivational callout with deduplication
   */
  const triggerCallout = useCallback((message: string, variant: CalloutTrigger["variant"]) => {
    setActiveCallout({ message, variant });
    setCalloutKey((prev) => prev + 1);
  }, []);

  /**
   * Determine and fire motivational callout based on current quiz state.
   * Called after each answer submission.
   */
  const checkCalloutTriggers = useCallback(
    (isCorrect: boolean, newStreak: number, newAttempted: number, total: number) => {
      // Priority: streak > milestone > encouragement
      // Only show one callout per answer

      // Streak callouts
      if (isCorrect && newStreak === 3) {
        triggerCallout("Nice streak! 🔥 You're on fire.", "success");
        return;
      }
      if (isCorrect && newStreak === 5) {
        triggerCallout("5 in a row! You really know this stuff.", "success");
        return;
      }
      if (isCorrect && newStreak >= 7 && newStreak % 2 === 1) {
        triggerCallout(`${newStreak} streak! Unstoppable 🚀`, "success");
        return;
      }

      // First correct
      if (isCorrect && newAttempted === 1 && !firstCorrectShownRef.current) {
        firstCorrectShownRef.current = true;
        triggerCallout("Great start! Keep it going.", "success");
        return;
      }

      // Halfway milestone
      const halfwayPoint = Math.ceil(total / 2);
      if (newAttempted === halfwayPoint && !halfwayShownRef.current) {
        halfwayShownRef.current = true;
        triggerCallout(
          "Halfway there! This quiz is shareable after you finish 👀",
          "neutral",
        );
        return;
      }

      // 75% milestone  
      const threeQuarterPoint = Math.ceil(total * 0.75);
      if (newAttempted === threeQuarterPoint && !threequarterShownRef.current) {
        threequarterShownRef.current = true;
        triggerCallout("Almost done. Finish strong 💪", "neutral");
        return;
      }

      // Streak broken encouragement (only if they had a streak ≥ 3)
      if (!isCorrect && newStreak === 0) {
        // We check the *previous* streak via the state that was just reset
        // The parent passes the old streak before reset
      }
    },
    [triggerCallout],
  );

  /**
   * Record time taken for the current question and update averages
   */
  const recordQuestionTime = useCallback(() => {
    const elapsed = (Date.now() - questionStartTime) / 1000;
    setQuestionTimes((prev) => [...prev, elapsed]);
  }, [questionStartTime]);

  /**
   * Helper function to save answer state along with selected options
   * This ensures we can restore the complete state when navigating between questions
   */
  const saveAnswerState = (
    questionIndex: number,
    state: AnswerState.CORRECT | AnswerState.INCORRECT,
    options: string[],
  ) => {
    setAnsweredQuestions((prev) => ({
      ...prev,
      [questionIndex]: state,
    }));
    setSavedSelectedOptions((prev) => ({
      ...prev,
      [questionIndex]: options,
    }));
  };

  // Map backend question type to local QuestionType enum
  const mapQuestionType = (type?: string): QuestionType => {
    if (!type) return QuestionType.SINGLE;

    // Explicit mapping for known backend types
    switch (type) {
      case BACKEND_QUESTION_TYPES.SINGLE_CORRECT_CHOICE:
        return QuestionType.SINGLE;
      case BACKEND_QUESTION_TYPES.MULTIPLE_CORRECT_CHOICE:
        return QuestionType.MULTIPLE;
      case BACKEND_QUESTION_TYPES.NUMERICAL_QUESTION:
        return QuestionType.NUMERIC;
      default: {
        const lower = type.toLowerCase();
        if (lower.includes("multiple")) return QuestionType.MULTIPLE;
        return QuestionType.SINGLE;
      }
    }
  };

  useEffect(() => {
    // If questions are passed via props, don't hit API
    if (questions && questions.length > 0) {
      setQuestionList(questions);
      return;
    }

    const isResumeFlow = locationState?.isResume === true;
    const currentQuizId = quizId || locationState?.quizId;
    const currentAttemptId = attemptId || locationState?.attemptId;

    // Skip if no quizId available yet (will re-run when locationState updates)
    if (!currentQuizId) {
      return;
    }

    /**
     * Fetch resume quiz data and populate state
     */
    const fetchResumeQuizData = async () => {
      if (!currentQuizId || !currentAttemptId) {
        setLoadError("Quiz ID and Attempt ID are required to resume.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setLoadError(null);

        const response = (await apiClient.post(QUIZ_API_URLS.resumeQuiz, {
          quizId: currentQuizId,
          attemptId: currentAttemptId,
        })) as { data?: ResumeQuizData };

        const resumeData = response?.data;
        if (
          !resumeData ||
          !resumeData.questions ||
          resumeData.questions.length === 0
        ) {
          setLoadError("No questions available.");
          setQuestionList([]);
          return;
        }

        // Map resume questions to Question format
        const mappedQuestions: Question[] = resumeData.questions.map(
          (q, index) => {
            const optionEntries = Object.entries(q.options || {});
            // Map backend question type to local QuestionType enum
            const questionType = mapQuestionType(q.questionType);

            return {
              id: q.questionId,
              questionNumber: index + 1,
              year: q.yearOfExamination
                ? String(q.yearOfExamination)
                : undefined,
              questionText: q.questionText,
              options:
                questionType === QuestionType.NUMERIC
                  ? []
                  : optionEntries.map(([key, value]) => ({
                      id: key,
                      label: key,
                      text: value,
                    })),
              // Check correctOptions (plural) first for multiple choice, then correctOption (singular)
              correctAnswerIds:
                q.correctOptions && q.correctOptions.length > 0
                  ? q.correctOptions
                  : q.correctOption
                    ? Array.isArray(q.correctOption)
                      ? q.correctOption
                      : [q.correctOption]
                    : [],
              questionType,
              solution: q.explanation || "",
              // Store correct answer for numeric questions
              correctAnswer:
                q.correctAnswerInt !== undefined
                  ? String(q.correctAnswerInt)
                  : undefined,
            };
          },
        );

        // Set quizId and attemptId from resume data
        if (resumeData.quizId) {
          setQuizId(resumeData.quizId);
        }
        if (resumeData.attemptId) {
          setAttemptId(resumeData.attemptId);
        }

        // Pre-populate answered questions state and saved selections from resume data
        const preAnsweredQuestions: Record<
          number,
          AnswerState.CORRECT | AnswerState.INCORRECT
        > = {};
        const preSavedSelectedOptions: Record<number, string[]> = {};
        const preSavedNumericAnswers: Record<string, string> = {};
        let correctAnswers = 0;
        let incorrectAnswers = 0;

        resumeData.questions.forEach((q, index) => {
          const qType = mapQuestionType(q.questionType);
          const isNumericQuestion = qType === QuestionType.NUMERIC;

          // Check if question has been answered
          const hasSelectedOption =
            q.selectedOption ||
            (q.selectedOptions && q.selectedOptions.length > 0);
          const hasNumericAnswer =
            isNumericQuestion && q.isCorrect !== undefined;

          if (hasSelectedOption || hasNumericAnswer) {
            // Save the selected options for this question (MCQ)
            if (q.selectedOptions && q.selectedOptions.length > 0) {
              preSavedSelectedOptions[index] = q.selectedOptions;
            } else if (q.selectedOption) {
              preSavedSelectedOptions[index] = [q.selectedOption];
            }

            // Save numeric answer if applicable
            if (isNumericQuestion && q.selectedAnswer !== undefined) {
              preSavedNumericAnswers[q.questionId] = String(q.selectedAnswer);
            }

            // Track correct/incorrect status
            if (q.isCorrect === true) {
              preAnsweredQuestions[index] = AnswerState.CORRECT;
              correctAnswers++;
            } else if (q.isCorrect === false) {
              preAnsweredQuestions[index] = AnswerState.INCORRECT;
              incorrectAnswers++;
            }
          }
        });

        setAnsweredQuestions(preAnsweredQuestions);
        setSavedSelectedOptions(preSavedSelectedOptions);
        setNumericAnswers(preSavedNumericAnswers);
        setCorrectCount(correctAnswers);
        setIncorrectCount(incorrectAnswers);

        // Always start from first question on resume (user can skip questions)
        setCurrentQuestionIndex(0);

        // If first question was already answered, restore its selected options and state
        if (preAnsweredQuestions[0]) {
          setAnswerState(preAnsweredQuestions[0]);
          setSelectedOptions(preSavedSelectedOptions[0] || []);
        }

        setQuestionList(mappedQuestions);
      } catch (error: unknown) {
        console.error("Failed to fetch resume quiz data:", error);
        setLoadError("Failed to load quiz. Please try again.");
        setQuestionList([]);
      } finally {
        setIsLoading(false);
      }
    };

    /**
     * Fetch fresh quiz questions for new attempt
     */
    const fetchQuizQuestions = async () => {
      try {
        setIsLoading(true);
        setLoadError(null);

        if (!currentQuizId) {
          setLoadError("Quiz ID is required to load questions.");
          setIsLoading(false);
          return;
        }

        // Construct dynamic quiz URL
        const quizUrl = QUIZ_API_URLS.getQuiz(currentQuizId);

        const json = (await apiClient.get(quizUrl)) as ApiQuizResponse;

        // Store quizId from API response (use API response as source of truth)
        if (json.data?.quizId) {
          setQuizId(json.data.quizId);
        }

        const apiQuestions = json.data?.questions ?? [];

        const mappedQuestions: Question[] = apiQuestions
          // Include numerical questions even if they have no options
          ?.filter(
            (q) =>
              q.questionType === BACKEND_QUESTION_TYPES.NUMERICAL_QUESTION ||
              (q.options && Object.keys(q.options).length > 0),
          )
          ?.map((q, index: number) => {
            const optionEntries = Object.entries(
              q.options as Record<string, string>,
            );

            const questionType = mapQuestionType(q.questionType);

            return {
              id: q.questionId,
              questionNumber: q.questionOrder ?? index + 1,
              year: q.yearOfExamination
                ? String(q.yearOfExamination)
                : undefined,
              // Keep rich text HTML from API (including math, bold, etc.)
              questionText: q.questionText,
              options:
                questionType === QuestionType.NUMERIC
                  ? []
                  : optionEntries.map(([key, value]) => ({
                      id: key,
                      label: key,
                      text: value,
                    })),
              // API sample does not provide correct answers; keeping empty for now
              correctAnswerIds: [],
              questionType,
              solution: "",
            };
          });

        if (mappedQuestions.length > 0) {
          setQuestionList(mappedQuestions);
        } else {
          setLoadError("No questions available.");
          setQuestionList([]);
        }
      } catch (error: unknown) {
        console.error("Failed to load quiz questions", error);
        setLoadError("Failed to load questions.");
        setQuestionList([]);
      } finally {
        setIsLoading(false);
      }
    };

    // Use resume API if it's a resume flow, otherwise fetch fresh questions
    if (isResumeFlow) {
      fetchResumeQuizData();
    } else {
      fetchQuizQuestions();
    }
  }, [
    questions,
    locationState?.quizId,
    locationState?.attemptId,
    locationState?.isResume,
  ]);

  const totalQuestions = questionList.length;
  // Progress based on attempted questions (correct or incorrect), not navigation
  const attemptedCount = Object.keys(answeredQuestions).length;
  const progress =
    totalQuestions > 0 ? (attemptedCount / totalQuestions) * 100 : 0;

  const currentQuestion = questionList[currentQuestionIndex];
  const isMultiSelect = currentQuestion?.questionType === QuestionType.MULTIPLE;
  const isFinalQuestion = currentQuestionIndex === totalQuestions - 1;

  const handleBackClick = () => {
    // Show exit confirmation modal
    setExitModalVariant("exit");
    setShowExitModal(true);
  };

  const handleOptionSelect = (optionId: string) => {
    // Only allow selection if not yet answered
    if (answerState === AnswerState.UNANSWERED) {
      if (isMultiSelect) {
        // Multiple select: toggle the option
        setSelectedOptions((prev) =>
          prev.includes(optionId)
            ? prev.filter((id) => id !== optionId)
            : [...prev, optionId],
        );
      } else {
        // Single select: replace the selection
        setSelectedOptions([optionId]);
      }
    }
  };

  const handleNumericChange = (value: string) => {
    if (!currentQuestion) return;
    // Only allow valid numeric input: optional negative sign, digits, and optional decimal point
    const numericRegex = /^-?\d*\.?\d*$/;
    if (value === "" || numericRegex.test(value)) {
      setNumericAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: value,
      }));
      setShowNumericValidationError(false);
    }
  };

  /**
   * Submit answer to API
   * Handles single choice, multiple choice, and numeric questions
   */
  const submitAnswerToAPI = async (
    payload: SubmitAnswerRequest,
  ): Promise<SubmitAnswerResponse | null> => {
    try {
      if (!quizId && !payload.attemptId) {
        console.warn(
          "Cannot submit answer: quizId and attemptId are both missing",
        );
        return null;
      }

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

      const response = (await apiClient.post(
        `${QUIZ_API_URLS.submitAnswer}?${params}`,
        payload,
      )) as SubmitAnswerResponse;

      return response;
    } catch (error: unknown) {
      console.error("Failed to submit answer:", error);
      return null;
    }
  };

  /**
   * Submit quiz to API
   * Called when user finishes/exits the quiz
   */
  const submitQuizToAPI = async (): Promise<SubmitQuizResponse | null> => {
    try {
      if (!attemptId) {
        console.warn("Cannot submit quiz: attemptId is missing");
        return null;
      }

      const payload: SubmitQuizRequest = {
        attemptId,
      };

      const response = (await apiClient.post(
        QUIZ_API_URLS.submitQuiz,
        payload,
      )) as SubmitQuizResponse;

      return response;
    } catch (error: unknown) {
      console.error("Failed to submit quiz:", error);
      return null;
    }
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion) return;
    if (isSubmittingAnswer) return; // Prevent double submission

    // Validate inputs
    if (currentQuestion.questionType === QuestionType.NUMERIC) {
      const value = numericAnswers[currentQuestion.id]?.trim() || "";
      if (!value) {
        setShowNumericValidationError(true);
        return;
      }

      const numericValue = parseFloat(value);
      if (isNaN(numericValue)) {
        setShowNumericValidationError(true);
        return;
      }
      setShowNumericValidationError(false);

      setIsSubmittingAnswer(true);
      try {
        const payload: SubmitAnswerRequest = {
          questionId: currentQuestion.id,
          selectedAnswer: numericValue,
        };

        if (quizId) {
          payload.quizId = quizId;
        } else {
          console.warn(
            "Cannot submit numeric answer: missing attemptId and quizId",
          );
          setIsSubmittingAnswer(false);
          return;
        }

        const response = await submitAnswerToAPI(payload);

        if (response?.data) {
          const isCorrect = response.data.isCorrect ?? false;
          const explanation = response.data.explanation || "";
          const newAttemptId = response.data.attemptId;

          // Update attemptId if received
          if (newAttemptId && !attemptId) {
            setAttemptId(newAttemptId);
          }

          // Update question with correct answer and solution
          setQuestionList((prev) =>
            prev.map((q) => {
              if (q.id === currentQuestion.id) {
                return {
                  ...q,
                  solution: explanation,
                  correctAnswer:
                    response.data?.correctAnswerInt !== undefined
                      ? String(response.data.correctAnswerInt)
                      : q.correctAnswer,
                };
              }
              return q;
            }),
          );

          // Update state based on response
          if (isCorrect) {
            setAnswerState(AnswerState.CORRECT);
            setCorrectCount((prev) => prev + 1);
            const newStreak = currentStreak + 1;
            setCurrentStreak(newStreak);
            saveAnswerState(currentQuestionIndex, AnswerState.CORRECT, [value]);
            setShowCelebration(true);
            recordQuestionTime();
            checkCalloutTriggers(true, newStreak, attemptedCount + 1, totalQuestions);
          } else {
            setAnswerState(AnswerState.INCORRECT);
            setIncorrectCount((prev) => prev + 1);
            const prevStreak = currentStreak;
            setCurrentStreak(0);
            saveAnswerState(currentQuestionIndex, AnswerState.INCORRECT, [
              value,
            ]);
            recordQuestionTime();
            if (prevStreak >= 3) {
              triggerCallout("Tough one. Shake it off.", "encouragement");
            } else {
              checkCalloutTriggers(false, 0, attemptedCount + 1, totalQuestions);
            }
          }

          // Increment question count for feedback tracking
          await incrementQuestionCount(module);

          if (onSubmitAnswer) {
            onSubmitAnswer(currentQuestion.id, [value], isCorrect);
          }
        } else {
          // Fallback: treat as correct if API fails
          console.warn("API response missing data, treating as correct");
          setAnswerState(AnswerState.CORRECT);
          saveAnswerState(currentQuestionIndex, AnswerState.CORRECT, [value]);
        }
      } catch (error) {
        console.error("Error submitting numeric answer:", error);
        // Fallback: treat as correct on error
        setAnswerState(AnswerState.CORRECT);
        saveAnswerState(currentQuestionIndex, AnswerState.CORRECT, [
          numericAnswers[currentQuestion.id]?.trim() || "",
        ]);
      } finally {
        setIsSubmittingAnswer(false);
      }
      return;
    }

    // Handle single/multiple choice questions
    if (selectedOptions.length === 0) return;

    if (!quizId) {
      console.warn("Cannot submit answer: quizId is missing");
      return;
    }

    setIsSubmittingAnswer(true);
    try {
      const isMultiSelect =
        currentQuestion.questionType === QuestionType.MULTIPLE;
      const payload: SubmitAnswerRequest = {
        quizId,
        questionId: currentQuestion.id,
      };

      if (isMultiSelect) {
        payload.selectedOptions = selectedOptions;
      } else {
        payload.selectedOption = selectedOptions[0];
      }

      const response = await submitAnswerToAPI(payload);

      if (response?.data) {
        const isCorrect = response.data.isCorrect ?? false;
        const explanation = response.data.explanation || "";
        const correctOption = response.data.correctOption;
        const correctOptions = response.data.correctOptions;
        const newAttemptId = response.data.attemptId;

        // Update attemptId if received
        if (newAttemptId && !attemptId) {
          setAttemptId(newAttemptId);
        }

        // Update question with correct answer and solution
        setQuestionList((prev) =>
          prev.map((q) => {
            if (q.id === currentQuestion.id) {
              let correctAnswerIds = q.correctAnswerIds;

              // Update correctAnswerIds from API response if available
              // Check correctOptions (plural) first for multiple choice, then correctOption (singular)
              if (
                correctOptions &&
                Array.isArray(correctOptions) &&
                correctOptions.length > 0
              ) {
                correctAnswerIds = correctOptions;
              } else if (correctOption) {
                if (Array.isArray(correctOption)) {
                  correctAnswerIds = correctOption;
                } else if (typeof correctOption === "string") {
                  correctAnswerIds = [correctOption];
                }
              } else if (isCorrect) {
                // If answer is correct but API didn't return correctAnswer,
                // use the selected options as the correct answer
                correctAnswerIds = selectedOptions;
              }

              return {
                ...q,
                solution: explanation,
                correctAnswerIds,
              };
            }
            return q;
          }),
        );

        // Update state based on response
        if (isCorrect) {
          setAnswerState(AnswerState.CORRECT);
          setCorrectCount((prev) => prev + 1);
          const newStreak = currentStreak + 1;
          setCurrentStreak(newStreak);
          saveAnswerState(
            currentQuestionIndex,
            AnswerState.CORRECT,
            selectedOptions,
          );
          setShowCelebration(true);
          recordQuestionTime();
          checkCalloutTriggers(true, newStreak, attemptedCount + 1, totalQuestions);
        } else {
          setAnswerState(AnswerState.INCORRECT);
          setIncorrectCount((prev) => prev + 1);
          const prevStreak = currentStreak;
          setCurrentStreak(0);
          saveAnswerState(
            currentQuestionIndex,
            AnswerState.INCORRECT,
            selectedOptions,
          );
          recordQuestionTime();
          if (prevStreak >= 3) {
            triggerCallout("Tough one. Shake it off.", "encouragement");
          } else {
            checkCalloutTriggers(false, 0, attemptedCount + 1, totalQuestions);
          }
        }

        // Increment question count for feedback tracking
        await incrementQuestionCount(module);

        if (onSubmitAnswer) {
          onSubmitAnswer(currentQuestion.id, selectedOptions, isCorrect);
        }
      } else {
        // Fallback: use local validation if API fails
        console.warn("API response missing, using local validation");
        const correctIds = currentQuestion.correctAnswerIds;
        const selectedSet = new Set(selectedOptions);
        const correctSet = new Set(correctIds);

        const allSelectedAreCorrect = selectedOptions.every((id) =>
          correctSet.has(id),
        );
        const allCorrectAreSelected =
          correctIds.length > 0
            ? correctIds.every((id) => selectedSet.has(id))
            : false;

        const isCorrect =
          allSelectedAreCorrect &&
          (allCorrectAreSelected || correctIds.length === 0);

        if (isCorrect) {
          setAnswerState(AnswerState.CORRECT);
          setCorrectCount((prev) => prev + 1);
          const newStreak = currentStreak + 1;
          setCurrentStreak(newStreak);
          saveAnswerState(
            currentQuestionIndex,
            AnswerState.CORRECT,
            selectedOptions,
          );
          recordQuestionTime();
          checkCalloutTriggers(true, newStreak, attemptedCount + 1, totalQuestions);
        } else {
          setAnswerState(AnswerState.INCORRECT);
          setIncorrectCount((prev) => prev + 1);
          const prevStreak = currentStreak;
          setCurrentStreak(0);
          saveAnswerState(
            currentQuestionIndex,
            AnswerState.INCORRECT,
            selectedOptions,
          );
          recordQuestionTime();
          if (prevStreak >= 3) {
            triggerCallout("Tough one. Shake it off.", "encouragement");
          } else {
            checkCalloutTriggers(false, 0, attemptedCount + 1, totalQuestions);
          }
        }

        if (onSubmitAnswer) {
          onSubmitAnswer(currentQuestion.id, selectedOptions, isCorrect);
        }
      }
    } catch (error) {
      console.error("Error submitting answer:", error);
      // Fallback: treat as incorrect on error
      setAnswerState(AnswerState.INCORRECT);
      setIncorrectCount((prev) => prev + 1);
      setCurrentStreak(0);
      saveAnswerState(
        currentQuestionIndex,
        AnswerState.INCORRECT,
        selectedOptions,
      );
      recordQuestionTime();
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      const newIndex = currentQuestionIndex - 1;
      setCurrentQuestionIndex(newIndex);
      setShowCelebration(false);
      // Restore the answer state and selected options if the question was already answered
      if (answeredQuestions[newIndex]) {
        setAnswerState(answeredQuestions[newIndex]);
        setSelectedOptions(savedSelectedOptions[newIndex] || []);
      } else {
        setAnswerState(AnswerState.UNANSWERED);
        setSelectedOptions([]);
      }
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      const newIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(newIndex);
      setShowCelebration(false);
      // Restore the answer state and selected options if the question was already answered
      if (answeredQuestions[newIndex]) {
        setAnswerState(answeredQuestions[newIndex]);
        setSelectedOptions(savedSelectedOptions[newIndex] || []);
      } else {
        setAnswerState(AnswerState.UNANSWERED);
        setSelectedOptions([]);
      }
    }
  };

  const handleReportClick = () => {
    setShowReportQuestionModal(true);
    if (onReportClick) {
      onReportClick(currentQuestion.id);
    }
  };

  const handleReportSubmit = async (data: ReportQuestionSubmitData) => {
    if (!currentQuestion?.id) return;

    setIsSubmittingReport(true);
    try {
      await apiClient.post(QUIZ_API_URLS.reportQuestion, {
        questionId: currentQuestion.id,
        type: data.type,
        rating: data.rating,
        reason: data.reason || "",
      });

      // Close modal on success
      setShowReportQuestionModal(false);
    } catch (error) {
      console.error("Failed to submit report:", error);
      // Still close modal even on error to not block user
      setShowReportQuestionModal(false);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleShowSolution = () => {
    setShowSolutionModal(true);
    if (onShowSolution) {
      onShowSolution(currentQuestion.id);
    }
  };

  const handleCloseSolutionModal = () => {
    setShowSolutionModal(false);
  };

  const handleSolutionFeedbackClick = (type: "upvote" | "downvote") => {
    setSolutionFeedbackType(type);
    setShowSolutionModal(false); // Close solution modal
    setShowSolutionFeedbackModal(true); // Open feedback modal
  };

  const handleSolutionFeedbackSubmit = async (
    data: SolutionFeedbackSubmitData,
  ) => {
    if (!currentQuestion?.id) return;

    setIsSubmittingSolutionFeedback(true);
    try {
      await apiClient.post(QUIZ_API_URLS.reportQuestion, {
        questionId: currentQuestion.id,
        type: "explanation",
        rating: data.rating,
        reason: data.reason || "",
      });

      setShowSolutionFeedbackModal(false);
    } catch (error) {
      console.error("Failed to submit solution feedback:", error);
      setShowSolutionFeedbackModal(false);
    } finally {
      setIsSubmittingSolutionFeedback(false);
    }
  };

  const handleExitClick = () => {
    setExitModalVariant("finish");
    setShowExitModal(true);
  };

  const handleCloseExitModal = () => {
    setShowExitModal(false);
  };

  const handleConfirmExit = async () => {
    // Prevent double submission
    if (isSubmittingQuiz) {
      return;
    }

    setShowExitModal(false);

    // Only submit quiz if user completed via final question (finish variant)
    if (exitModalVariant === "finish" && attemptId) {
      setIsSubmittingQuiz(true);
      try {
        const response = await submitQuizToAPI();
        if (response?.data?.result) {
          const result = response.data.result;
          console.log("Quiz submitted successfully:", {
            totalQuestion: result.totalQuestion,
            correct: result.correct,
            incorrect: result.incorrect,
            skipped: result.skipped,
            accuracy: result.accuracy,
            time: result.time,
          });
        } else {
          console.warn("Quiz submission response missing data");
        }
      } catch (error) {
        console.error("Error submitting quiz:", error);
        // Continue with navigation even if submission fails
      } finally {
        setIsSubmittingQuiz(false);
      }
    }

    // Check if we should show quiz feedback (30 days cooldown per module)
    const shouldShowFeedback = await shouldShowQuizFeedback(module);
    if (shouldShowFeedback && quizId) {
      setPendingNavigation(true);
      setShowQuizFeedbackModal(true);
    } else {
      // Navigate back directly if feedback not needed
      navigateBack();
    }
  };

  const navigateBack = () => {
    if (onBackClick) {
      onBackClick();
    } else {
      // Navigate to the appropriate entry point based on module type
      // Using explicit navigation instead of navigate(-1) for better reliability in sidepanel
      const targetPath = module === "quiz" ? "/quiz" : "/pyqs";
      navigate(targetPath);
    }
  };

  const handleChallengeClick = async () => {
    const accuracyPct =
      correctCount + incorrectCount > 0
        ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
        : 0;

    const shareText = `I scored ${accuracyPct}% on this quiz! Think you can beat me? 🧠🔥`;

    // Try native share first (works on mobile & some desktop)
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Quiz Challenge",
          text: shareText,
        });
      } catch {
        // User cancelled or share failed — ignore
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // Clipboard not available — ignore
      }
    }
  };

  const handleQuizFeedbackSubmit = async (data: QuizFeedbackSubmitData) => {
    setIsSubmittingQuizFeedback(true);
    try {
      await apiClient.post(QUIZ_API_URLS.quizFeedback, {
        quizId: data.quizId,
        rating: data.rating,
        reason: data.reason || "",
      });
    } catch (error) {
      console.error("Failed to submit quiz feedback:", error);
    } finally {
      setIsSubmittingQuizFeedback(false);
      setShowQuizFeedbackModal(false);
      // Navigate after feedback is submitted or closed
      if (pendingNavigation) {
        setPendingNavigation(false);
        navigateBack();
      }
    }
  };

  const handleQuizFeedbackClose = () => {
    setShowQuizFeedbackModal(false);
    // Navigate after feedback modal is closed
    if (pendingNavigation) {
      setPendingNavigation(false);
      navigateBack();
    }
  };

  const handleQuestionNavigation = (questionIndex: number) => {
    setCurrentQuestionIndex(questionIndex);
    // Restore the answer state and selected options if the question was already answered
    if (answeredQuestions[questionIndex]) {
      setAnswerState(answeredQuestions[questionIndex]);
      setSelectedOptions(savedSelectedOptions[questionIndex] || []);
    } else {
      setAnswerState(AnswerState.UNANSWERED);
      setSelectedOptions([]);
    }
  };

  // Build questions list for legend panel
  const questionsForLegend = questionList.map((q, index) => {
    // If question has been answered, show correct/incorrect status (even if current)
    if (answeredQuestions[index]) {
      return {
        questionNumber: q.questionNumber,
        status: answeredQuestions[index] as "correct" | "incorrect",
      };
    }
    // If current question but not answered yet, show as current
    if (index === currentQuestionIndex) {
      return {
        questionNumber: q.questionNumber,
        status: "current" as const,
      };
    }
    // Otherwise not answered
    return {
      questionNumber: q.questionNumber,
      status: "not-answered" as const,
    };
  });

  return (
    <div className="flex h-screen flex-col bg-grey-6">
      <Header onBack={handleBackClick} />

      <QuestionNavigation
        totalQuestions={totalQuestions}
        currentQuestion={currentQuestion}
        progress={progress}
        attemptedCount={attemptedCount}
        elapsedSeconds={elapsedSeconds}
        totalTimeSeconds={DEFAULT_QUIZ_TIME_SECONDS}
        onOpenLegend={() => setShowLegendPanel(true)}
        onReport={handleReportClick}
        onEndSubmit={handleExitClick}
      />

      <div className="relative flex flex-col flex-1 min-h-0">
        {/* Celebration Lottie Overlay - positioned at bottom to cover footer and lower options */}
        {showCelebration && (
          <div className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none h-[300px]">
            <div
              ref={celebrationRef}
              className="w-full h-full flex items-center justify-center"
            />
          </div>
        )}


        {/* Live percentile indicator — above question */}
        <PercentileFeedback
          attemptedCount={attemptedCount}
          correctCount={correctCount}
          avgTimePerQuestion={
            questionTimes.length > 0
              ? questionTimes.reduce((a, b) => a + b, 0) / questionTimes.length
              : 30
          }
        />

        <QuestionContent
          isLoading={isLoading}
          loadError={loadError}
          totalQuestions={totalQuestions}
          currentQuestion={currentQuestion}
          selectedOptions={selectedOptions}
          answerState={answerState}
          onOptionSelect={handleOptionSelect}
          numericValue={
            currentQuestion ? numericAnswers[currentQuestion.id] : ""
          }
          onNumericChange={handleNumericChange}
          showNumericValidationError={showNumericValidationError}
        />

        {/* Motivational callout — inline above nav buttons */}
        <MotivationalCallout
          callout={activeCallout}
          calloutKey={calloutKey}
        />

        <Footer
          answerState={answerState}
          currentQuestionIndex={currentQuestionIndex}
          isFinalQuestion={isFinalQuestion}
          selectedOptionsCount={selectedOptions.length}
          isNumeric={currentQuestion?.questionType === QuestionType.NUMERIC}
          hasNumericValue={
            currentQuestion
              ? !!numericAnswers[currentQuestion.id]?.trim()
              : false
          }
          isSubmittingAnswer={isSubmittingAnswer}
          correctCount={correctCount}
          attemptedCount={attemptedCount}
          onPrevious={handlePreviousQuestion}
          onNext={handleNextQuestion}
          onExit={handleExitClick}
          onSubmit={handleSubmitAnswer}
          onShowSolution={handleShowSolution}
        />
      </div>

      {/* Solution Modal */}
      <SolutionModal
        isOpen={showSolutionModal}
        onClose={handleCloseSolutionModal}
        solution={
          currentQuestion?.solution ||
          "Solution not available for this question."
        }
        onFeedbackClick={handleSolutionFeedbackClick}
      />

      {/* Solution Feedback Modal */}
      <SolutionFeedbackModal
        isOpen={showSolutionFeedbackModal}
        onClose={() => setShowSolutionFeedbackModal(false)}
        onSubmit={handleSolutionFeedbackSubmit}
        isSubmitting={isSubmittingSolutionFeedback}
        feedbackType={solutionFeedbackType}
      />

      {/* Exit Modal */}
      <ExitModal
        isOpen={showExitModal}
        onClose={handleCloseExitModal}
        onConfirm={handleConfirmExit}
        totalQuestions={totalQuestions}
        correctCount={correctCount}
        incorrectCount={incorrectCount}
        notAnsweredCount={totalQuestions - correctCount - incorrectCount}
        variant={exitModalVariant}
        onChallengeClick={handleChallengeClick}
      />

      {/* Report Question Modal */}
      <ReportQuestionModal
        isOpen={showReportQuestionModal}
        onClose={() => setShowReportQuestionModal(false)}
        onSubmit={handleReportSubmit}
        isSubmitting={isSubmittingReport}
        type="question"
      />

      {/* Quiz Feedback Modal - Shown when exiting quiz */}
      {quizId && (
        <QuizFeedbackModal
          isOpen={showQuizFeedbackModal}
          onClose={handleQuizFeedbackClose}
          onSubmit={handleQuizFeedbackSubmit}
          isSubmitting={isSubmittingQuizFeedback}
          quizId={quizId}
          module={module}
        />
      )}

      {/* Questions Legend Panel */}
      <QuestionsLegendPanel
        isOpen={showLegendPanel}
        onClose={() => setShowLegendPanel(false)}
        questions={questionsForLegend}
        correctCount={correctCount}
        incorrectCount={incorrectCount}
        notAnsweredCount={totalQuestions - correctCount - incorrectCount}
        onQuestionClick={handleQuestionNavigation}
      />
    </div>
  );
};

// Re-export PracticeModule type for use by other modules
export type { PracticeModule };

export default PracticePage;
