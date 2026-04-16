import type { LeaderboardEntry, LeaderboardScreenProps } from "../types";
import { PollHeader } from "../PollHeader";
import { PollTimer } from "../PollTimer";
import NoUser from "@/extension/sidepanel/assets/svg/NoUser.svg";

interface LeaderboardItemProps {
  entry: LeaderboardEntry;
  isCurrentUser?: boolean;
}

const LeaderboardItem = ({ entry, isCurrentUser }: LeaderboardItemProps) => {
  const isHighlighted = isCurrentUser || entry.isCurrentUser;

  return (
    <div
      className={`border border-solid box-border flex gap-2 items-center p-3 rounded-lg shrink-0 w-full ${
        isHighlighted ? "bg-[#533c13] border-[#533c13]" : "border-[#42424d]"
      }`}
    >
      {/* Name and Stats */}
      <div className="box-border flex flex-1 flex-col items-start justify-center min-h-0 min-w-0 pb-0.5 pt-0 px-0 shrink-0">
        {/* Name */}
        <p className="font-['Reddit_Sans',sans-serif] font-normal leading-6 min-w-full overflow-ellipsis overflow-hidden relative shrink-0 text-base text-text-heading w-min whitespace-nowrap">
          {entry?.userName}
        </p>
        {/* Stats */}
        <div
          className={`box-border flex items-center mb-[-2px] relative shrink-0 ${
            isHighlighted ? "gap-1" : "gap-2"
          }`}
        >
          {/* Correct Count */}
          <p className="font-['Reddit_Sans',sans-serif] font-normal leading-[18px] relative shrink-0 text-[#73e2a3] text-xs">
            Correct : {entry.correctCount ?? 0}
          </p>
          {/* Divider */}
          {entry?.time && (
            <>
              <span className="h-2 w-0 border-l border-[#989da5] shrink-0" />
              {/* Time */}
              <p className="font-['Reddit_Sans',sans-serif] font-normal leading-[18px] relative shrink-0 text-[#bfbfbf] text-xs">
                {entry?.time}
              </p>
            </>
          )}
        </div>
      </div>
      {/* Rank */}
      <p className="font-['Reddit_Sans',sans-serif] font-semibold leading-6 relative shrink-0 text-base text-text-heading">
        #{entry?.rank}
      </p>
    </div>
  );
};

export const LeaderboardScreen = ({
  leaderboard,
  currentUserEntry,
  onClose,
  onHome,
  onBack,
  showTimer = false,
  timerDuration,
  isLive = false,
}: LeaderboardScreenProps) => {
  // Check if we should show empty state
  const hasNoCorrectAnswers =
    leaderboard?.length === 0 &&
    (!currentUserEntry || (currentUserEntry?.correctCount ?? 0) === 0);

  return (
    <div className="conic-gradient-border relative size-full flex flex-col overflow-hidden">
      {/* Header Section - Fixed at top */}
      <div className="flex-shrink-0">
        <PollHeader
          title="Leaderboard"
          isLive={isLive}
          onClose={onClose}
          onHome={onHome}
          onBack={onBack}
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
        {hasNoCorrectAnswers ? (
          /* Empty State */
          <div className="box-border flex flex-col gap-2 items-center justify-center px-2 py-4 flex-1 w-full">
            <div className="relative shrink-0 size-10 mb-2">
              <img
                alt="No student answered correctly"
                className="block max-w-none size-full"
                src={NoUser}
              />
            </div>
            <div className="flex flex-col font-['Reddit_Sans',sans-serif] font-bold justify-center leading-0 shrink-0 text-lg text-text-heading text-center whitespace-nowrap">
              <p className="leading-[28px]">No student answered correctly</p>
            </div>
          </div>
        ) : (
          /* Leaderboard List */
          <div className="box-border flex flex-col gap-2 items-start p-6 min-h-0 w-full flex-1 overflow-y-auto scrollbar-hide">
            {leaderboard?.map((entry) => (
              <LeaderboardItem
                key={entry?.userId}
                entry={entry}
                isCurrentUser={entry?.userId === currentUserEntry?.userId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer Section - Current User Entry */}
      {currentUserEntry && (
        <div className="bg-grey-10 box-border flex flex-col gap-2 items-start justify-center p-6 flex-shrink-0 w-full">
          <LeaderboardItem entry={currentUserEntry} isCurrentUser={true} />
        </div>
      )}
    </div>
  );
};
