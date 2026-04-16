type QuestionStatus = "correct" | "incorrect" | "not-answered" | "current";

interface QuestionItem {
  questionNumber: number;
  status: QuestionStatus;
}

interface QuestionsLegendPanelProps {
  isOpen: boolean;
  onClose: () => void;
  questions: QuestionItem[];
  correctCount: number;
  incorrectCount: number;
  notAnsweredCount: number;
  onQuestionClick: (questionIndex: number) => void;
}

const QuestionsLegendPanel = ({
  isOpen,
  onClose,
  questions,
  correctCount,
  incorrectCount,
  notAnsweredCount,
  onQuestionClick,
}: QuestionsLegendPanelProps) => {
  const getQuestionStyles = (status: QuestionStatus) => {
    switch (status) {
      case "correct":
        return "bg-[#0F2E1F] border-[#0F2E1F] text-secondary-green-400";
      case "incorrect":
        return "bg-[#2E1414] border-[#2E1414] text-auxillary-red-400";
      case "current":
        return "bg-grey-50 border-white text-text-heading";
      case "not-answered":
      default:
        return "bg-grey-50 border-grey-200 text-text-body";
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Sidepanel */}
      <div
        className={`fixed left-0 top-0 z-50 h-full w-[85%] max-w-sm bg-grey-6 flex flex-col transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4">
          <h2 className="text-lg font-semibold text-text-heading">
            All Questions
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-grey-200 rounded-lg transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Questions Grid */}
        <div className="flex-1 overflow-y-auto p-4 pt-0">
          <div className="grid grid-cols-5 gap-3">
            {questions.map((question, index) => (
              <button
                key={question.questionNumber}
                onClick={() => {
                  onQuestionClick(index);
                  onClose();
                }}
                className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center text-base font-semibold transition-all hover:opacity-80 ${getQuestionStyles(
                  question.status
                )}`}
              >
                {question.questionNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Legend Footer */}
        <div className="mx-4 mb-4 mt-auto border border-grey-200 rounded-lg overflow-hidden">
          {/* Correct */}
          <div className="flex items-center justify-between py-3 px-4 border-b border-grey-200">
            <span className="text-sm text-text-heading">Correct</span>
            <span className="text-sm font-semibold text-text-heading">
              {correctCount}
            </span>
          </div>

          {/* Incorrect */}
          <div className="flex items-center justify-between py-3 px-4 border-b border-grey-200">
            <span className="text-sm text-auxillary-red-400">Incorrect</span>
            <span className="text-sm font-semibold text-auxillary-red-400">
              {incorrectCount}
            </span>
          </div>

          {/* Not Answered */}
          <div className="flex items-center justify-between py-3 px-4">
            <span className="text-sm text-text-body">Not answered</span>
            <span className="text-sm font-semibold text-text-body">
              {notAnsweredCount}
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

// Close Icon
const CloseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M18 6L6 18M6 6L18 18"
      stroke="#D9D9DA"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default QuestionsLegendPanel;
