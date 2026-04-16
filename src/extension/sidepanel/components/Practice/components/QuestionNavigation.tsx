import { GridIcon, ReportIcon } from "./Icons";

interface Question {
  id: string;
  questionNumber: number;
  year?: string;
  questionText: string;
  questionImage?: string;
  options: Array<{ id: string; label: string; text: string }>;
  correctAnswerIds: string[];
  questionType: string;
  solution?: string;
}

interface QuestionNavProps {
  totalQuestions: number;
  currentQuestion?: Question;
  progress: number;
  onOpenLegend: () => void;
  onReport: () => void;
  onEndSubmit: () => void;
}

const QuestionNavigation = ({
  totalQuestions,
  currentQuestion,
  progress,
  onOpenLegend,
  onReport,
  onEndSubmit,
}: QuestionNavProps) => {
  if (!totalQuestions || !currentQuestion) return null;

  return (
    <>
      <div className="flex items-center justify-between px-4 pb-2">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={onOpenLegend}
        >
          <GridIcon />
          <span className="text-base font-semibold text-text-heading">
            Q{currentQuestion.questionNumber}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onEndSubmit}
            className="px-4 py-2 bg-grey-50 text-text-heading font-semibold text-sm rounded-lg border border-grey-200 hover:bg-grey-200 transition-colors"
          >
            End & Submit
          </button>
          <div className="cursor-pointer p-2" onClick={onReport}>
            <ReportIcon />
          </div>
        </div>
      </div>

      <div className="h-1 bg-grey-200 mx-4">
        <div
          className="h-full bg-secondary-green-400 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </>
  );
};

export default QuestionNavigation;
