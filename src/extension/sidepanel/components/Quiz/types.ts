export type QuizState = "not-started" | "in-progress" | "completed";

export interface QuizMetaItem {
  quizId: string;
  quizOrder: number;
}

export interface QuizMeta {
  quizzes: QuizMetaItem[];
}

export interface QuizStatusWithOrder {
  quizId: string;
  action: "Start" | "Resume" | "Re-attempt";
  totalQuestions: number;
  quizOrder: number;
  createdAt?: string;
  attemptId?: string;
  lastAttemptedAt?: string;
  questionsAttemptedCount?: number;
  lastCompletedAt?: string;
  correctCount?: number;
  skipCount?: number;
  incorrectCount?: number;
}

export interface QuizPlayStatusResponse {
  statusCode?: number;
  success?: boolean;
  data?: {
    quizStatuses?: QuizStatusWithOrder[];
  };
  from?: string;
}

export interface AddQuizRequest {
  quizId: string;
  quizOrder: number;
  videoId: string;
}

export interface AddQuizResponse {
  statusCode?: number;
  success?: boolean;
  data?: {
    message?: string;
  };
  from?: string;
}

export interface QuizCardProps {
  quizState: QuizState;
  totalQuestions: number;
  videoTitle?: string;
  correctCount?: number;
  questionsAttemptedCount?: number;
  quizOrder?: number;
  isRefreshing?: boolean;
  onResumeClick: () => void;
  onReattemptClick: () => void;
  onAttemptClick: () => void;
  onShareClick?: () => void;
}

export interface QuizCardHeaderProps {
  totalQuestions: number;
  videoTitle?: string;
  quizState: QuizState;
  correctCount?: number;
  questionsAttemptedCount?: number;
  quizOrder?: number;
}

export interface QuizProgressBadgeProps {
  attemptedCount: number;
  totalQuestions: number;
}

export interface QuizCardActionsProps {
  quizState: QuizState;
  isRefreshing?: boolean;
  onResumeClick: () => void;
  onReattemptClick: () => void;
  onAttemptClick: () => void;
  onShareClick?: () => void;
}

export interface QuizScoreBadgeProps {
  correctCount: number;
  totalQuestions: number;
}

export interface QuizListProps {
  quizStatuses: QuizStatusWithOrder[];
  videoTitle?: string;
  isRefreshing?: boolean;
  onAttemptClick: (quizId: string, quizOrder: number) => void;
  onResumeClick: (quizId: string, attemptId?: string) => void;
  onReattemptClick: (quizId: string, attemptId?: string) => void;
  onShareClick?: (quizId: string, totalQuestions: number, correctCount: number) => void;
}

export interface QuizEndMessageProps {
  hasPyqs: boolean;
  onPyqsClick?: () => void;
}
