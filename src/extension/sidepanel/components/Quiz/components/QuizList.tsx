import type { QuizListProps, QuizState } from "../types";
import QuizCard from "./QuizCard";

const getQuizState = (action: string): QuizState => {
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

const QuizList = ({
  quizStatuses,
  videoTitle,
  isRefreshing = false,
  onAttemptClick,
  onResumeClick,
  onReattemptClick,
  onShareClick,
}: QuizListProps) => {
  const sortedStatuses = [...quizStatuses].sort(
    (a, b) => a.quizOrder - b.quizOrder,
  );

  return (
    <div className="flex flex-col gap-4">
      {sortedStatuses.map((status) => {
        const correctCount =
          status.correctCount ??
          status.totalQuestions -
            (status.incorrectCount ?? 0) -
            (status.skipCount ?? 0);

        return (
          <QuizCard
            key={status.quizId}
            quizState={getQuizState(status.action)}
            totalQuestions={status.totalQuestions}
            videoTitle={videoTitle}
            correctCount={correctCount}
            questionsAttemptedCount={status.questionsAttemptedCount}
            quizOrder={status.quizOrder}
            isRefreshing={isRefreshing}
            onAttemptClick={() =>
              onAttemptClick(status.quizId, status.quizOrder)
            }
            onResumeClick={() => onResumeClick(status.quizId, status.attemptId)}
            onReattemptClick={() =>
              onReattemptClick(status.quizId, status.attemptId)
            }
            onShareClick={
              onShareClick
                ? () =>
                    onShareClick(
                      status.quizId,
                      status.totalQuestions,
                      correctCount,
                    )
                : undefined
            }
          />
        );
      })}
    </div>
  );
};

export default QuizList;
