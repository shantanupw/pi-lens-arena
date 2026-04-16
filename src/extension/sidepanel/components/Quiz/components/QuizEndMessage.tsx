import type { QuizEndMessageProps } from "../types";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking/constants";

const QuizEndMessage = ({ hasPyqs, onPyqsClick }: QuizEndMessageProps) => {
  const handlePyqsClick = () => {
    trackGaEvent(GAEventName.PI_LENS_VIDEO_QUIZ_ACTIONS, {
      action: "pyq_try_karo_click",
    });
    onPyqsClick?.();
  };

  return (
    <div className="mt-4 flex flex-col items-center text-center">
      <p className="text-sm text-[#BFBFBF]">
        Is video ke saare quizzes complete!
      </p>
      {hasPyqs && (
        <p className="text-sm text-[#BFBFBF]">
          Aur practice chahiye? Toh{" "}
          <button
            onClick={handlePyqsClick}
            className="text-[#7363FC] hover:underline cursor-pointer font-semibold"
          >
            PYQs try karo &gt;
          </button>
        </p>
      )}
    </div>
  );
};

export default QuizEndMessage;
