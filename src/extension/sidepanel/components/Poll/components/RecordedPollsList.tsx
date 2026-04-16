import type { RecordedPoll, RecordedPollsListProps } from "../types";
import { PollHeader } from "../PollHeader";
import { PollTimer } from "../PollTimer";

interface PollListItemProps {
  poll: RecordedPoll;
  index: number;
  onClick?: () => void;
}

const PollListItem = ({ poll, index, onClick }: PollListItemProps) => {
  const getPollTypeLabel = () => {
    switch (poll.type) {
      case "single":
        return "Single Choice Poll";
      case "multiple":
        return "Multi Choice Poll";
      case "integer":
        return "Integer Poll";
      case "vote":
        return "Vote Poll";
      default:
        return poll.title || "Poll";
    }
  };

  return (
    <div
      className="border border-[#42424d] border-solid box-border flex gap-2 items-center leading-6 p-4 rounded-lg shrink-0 text-base text-text-heading w-full cursor-pointer hover:bg-grey-50 transition-colors"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      {/* Index */}
      <p className="font-['Reddit_Sans',sans-serif] font-bold relative shrink-0 text-center w-6 whitespace-pre-wrap">
        {index + 1}.
      </p>
      {/* Poll Type */}
      <p className="flex-1 min-h-0 min-w-0 overflow-ellipsis overflow-hidden relative shrink-0 whitespace-nowrap font-['Reddit_Sans',sans-serif] font-normal">
        {getPollTypeLabel()}
      </p>
      {/* Timestamp */}
      <p className="font-['Reddit_Sans',sans-serif] font-semibold relative shrink-0">
        {poll.timestamp}
      </p>
    </div>
  );
};

export const RecordedPollsList = ({
  polls,
  onPollSelect,
  onClose,
  onHome,
  showTimer = false,
  timerDuration,
  isLive = false,
}: RecordedPollsListProps) => {
  return (
    <div className="conic-gradient-border relative size-full flex flex-col overflow-hidden">
      {/* Header Section - Fixed at top */}
      <div className="flex-shrink-0">
        <PollHeader
          title="Polls"
          isLive={isLive}
          onClose={onClose}
          onHome={onHome}
        />

        {/* Timer Section - Only show if timed */}
        {showTimer && timerDuration && (
          <PollTimer
            duration={timerDuration}
            onComplete={() => {}}
            color="green"
          />
        )}
      </div>

      {/* Content Section */}
      <div className="bg-grey-6 flex flex-1 flex-col items-start min-h-0 min-w-0 shrink-0 w-full">
        {/* Heading */}
        <div className="box-border flex flex-col gap-2 items-center justify-center px-2 py-4 shrink-0 w-full">
          <div className="flex flex-col font-['Reddit_Sans',sans-serif] font-bold justify-center leading-0 shrink-0 text-lg text-text-heading text-center whitespace-nowrap">
            <p className="leading-[28px]">Access polls on these timestamps</p>
          </div>
        </div>

        {/* Polls List */}
        <div className="box-border flex flex-col gap-2 items-start px-6 py-1 min-h-0 w-full flex-1 overflow-y-auto scrollbar-hide">
          {polls.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 p-6 w-full">
              <p className="text-text-body font-['Reddit_Sans',sans-serif] font-normal text-base text-center">
                No recorded polls available
              </p>
            </div>
          ) : (
            polls.map((poll, index) => (
              <PollListItem
                key={poll.pollId}
                poll={poll}
                index={index}
                onClick={() => onPollSelect?.(poll)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

