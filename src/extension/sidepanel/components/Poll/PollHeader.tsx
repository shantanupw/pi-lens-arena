import { PollHeaderProps, PollQuestionType, POLL_QUESTION_TYPE } from "./types";
import SidepanelHeader from "@/shared/components/SidepanelHeader";

// Get poll type heading based on question type
const getPollTypeHeading = (questionType?: PollQuestionType): string => {
  switch (questionType) {
    case POLL_QUESTION_TYPE.SINGLE:
      return "Single Choice Poll";
    case POLL_QUESTION_TYPE.MULTIPLE:
      return "Multiple choice poll";
    case POLL_QUESTION_TYPE.INTEGER:
      return "Integer poll";
    case POLL_QUESTION_TYPE.VOTE:
      return "Vote";
    default:
      return "Poll";
  }
};

export const PollHeader = ({
  title = "Single Choice Poll",
  pollSeqNumber,
  isLive = false,
  onClose,
  onHome,
  onBack,
  questionType,
}: PollHeaderProps) => {
  const displayTitle =
    pollSeqNumber != null
      ? `Q${pollSeqNumber} • ${questionType ? getPollTypeHeading(questionType) : title}`
      : questionType
        ? getPollTypeHeading(questionType)
        : title;

  return (
    <SidepanelHeader
      title={
        <h2 className="flex flex-col font-['Reddit_Sans',sans-serif] font-bold justify-center leading-0 shrink-0 text-xl text-text-heading whitespace-nowrap">
          <span className="leading-[30px]">{displayTitle}</span>
        </h2>
      }
      showBackButton={Boolean(onBack)}
      onBackClick={onBack}
      onHomeClick={onHome}
      showCloseButton={Boolean(onClose)}
      onCloseClick={onClose}
      badgeLabel={isLive ? "Live" : undefined}
      className="bg-grey-10 flex gap-3 items-center p-4 shrink-0 w-full"
      contentClassName="gap-2 items-center min-h-0 min-w-0 shrink-0"
    />
  );
};
