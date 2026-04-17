import type { QuizCardProps } from "../types";
import QuizCardHeader from "./QuizCardHeader";
import QuizCardActions from "./QuizCardActions";
import QuizAchievementBadge from "./QuizAchievementBadge";

const QuizCard = ({
  quizState,
  totalQuestions,
  videoTitle,
  correctCount = 0,
  questionsAttemptedCount = 0,
  quizOrder,
  isRefreshing = false,
  onResumeClick,
  onReattemptClick,
  onAttemptClick,
  onShareClick,
}: QuizCardProps) => {
  return (
    <div className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-[#3A3A46] bg-[#1e1e24] p-4">
      <QuizCardHeader
        totalQuestions={totalQuestions}
        videoTitle={videoTitle}
        quizState={quizState}
        correctCount={correctCount}
        questionsAttemptedCount={questionsAttemptedCount}
        quizOrder={quizOrder}
      />

      {/* Achievement badge — only on completed state */}
      {quizState === "completed" && (
        <QuizAchievementBadge
          correctCount={correctCount}
          totalQuestions={totalQuestions}
        />
      )}

      <QuizCardActions
        quizState={quizState}
        isRefreshing={isRefreshing}
        onResumeClick={onResumeClick}
        onReattemptClick={onReattemptClick}
        onAttemptClick={onAttemptClick}
        onShareClick={onShareClick}
      />
    </div>
  );
};

export default QuizCard;
