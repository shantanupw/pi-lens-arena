import type { PollResultScreenProps } from "../types";
import { useLocalLottie } from "@/shared/hooks/useLocalLottie";
import { celebration as celebrationAnimation } from "@lottie";
import Incorrect from "@/extension/sidepanel/assets/svg/Incorrect.svg";
import Correct from "@/extension/sidepanel/assets/svg/Correct.svg";
import NoUser from "@/extension/sidepanel/assets/svg/NoUser.svg";
import NotAnswered from "@/extension/sidepanel/assets/svg/NotAnswered.svg";

export const PollResultScreen = ({
  isCorrect,
  correctOptionLabel,
  userAnswerLabel,
  topResponses = [],
  hasCorrectAnswers = true,
  currentUserEntry,
  onViewLeaderboard,
  isLoadingLeaderboard = false,
}: PollResultScreenProps & { isLoadingLeaderboard?: boolean }) => {
  // Check if user didn't answer at all
  const didNotAnswer = !userAnswerLabel || userAnswerLabel.trim() === "";
  const hasCorrectOptionLabel = Boolean(correctOptionLabel?.trim());

  // Only load celebration animation when answer is correct
  const { containerRef: celebrationRef } = useLocalLottie({
    animationData: isCorrect ? celebrationAnimation : null,
    loop: false,
    autoplay: true,
  });

  // Determine which message and icon to show
  const renderHeader = () => {
    if (isCorrect) {
      return (
        <>
          {/* Success Icon with Lottie Animation Background - overflow-clip prevents scale-[5] from covering scroll area */}
          <div className="overflow-clip relative shrink-0 size-[72px] mb-2">
            {/* Lottie Animation in Background - Full size */}
            <div className="absolute inset-0 scale-[5] z-0 flex items-center justify-center pointer-events-none">
              <div ref={celebrationRef} style={{ width: 417, height: 399 }} />
            </div>
            {/* Correct SVG Icon on Top - pointer-events-none so scroll works through icon area */}
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <img
                alt="Correct answer icon"
                className="block size-[52px] drop-shadow-lg"
                src={Correct}
              />
            </div>
          </div>
          {/* Success Message */}
          <p className="font-['Reddit_Sans',sans-serif] font-semibold text-[18px] leading-[28px] min-w-full shrink-0 text-secondary-green-400 text-center w-min whitespace-pre-wrap">
            Yay! You got it right! 🎉
          </p>
          {hasCorrectOptionLabel && (
            <p className="font-['Reddit_Sans',sans-serif] font-semibold text-[18px] leading-[28px] min-w-full shrink-0 text-[#F6FEF9] text-center w-min whitespace-pre-wrap">
              Correct answer: {correctOptionLabel}
            </p>
          )}
        </>
      );
    } else if (didNotAnswer) {
      return (
        <>
          {/* Not Answered Icon */}
          <div className="overflow-clip relative shrink-0 size-[72px] mb-2">
            <div className="absolute inset-[9.38%]">
              <img
                alt="Not answered icon"
                className="block max-w-none size-full"
                src={NotAnswered}
              />
            </div>
          </div>
          {/* Not Answered Message */}
          <div className="font-['Reddit_Sans',sans-serif] font-semibold text-[18px] leading-[28px] min-w-full shrink-0 text-[#FAC515] text-center w-min whitespace-pre-wrap">
            You didn't answer.
          </div>
          {hasCorrectOptionLabel && (
            <p className="font-['Reddit_Sans',sans-serif] font-semibold text-[18px] leading-[28px] min-w-full shrink-0 text-[#F6FEF9] text-center w-min whitespace-pre-wrap">
              Correct answer: {correctOptionLabel}
            </p>
          )}
        </>
      );
    } else {
      return (
        <>
          {/* Wrong Answer Icon */}
          <div className="overflow-clip relative shrink-0 size-[72px] mb-2">
            <div className="absolute inset-[9.38%]">
              <img
                alt="Wrong answer icon"
                className="block max-w-none size-full"
                src={Incorrect}
              />
            </div>
          </div>
          {/* Error Message */}
          <div className="font-['Reddit_Sans',sans-serif] font-semibold text-[18px] leading-[28px] min-w-full shrink-0 text-[#f97066] text-center w-min whitespace-pre-wrap">
            That's not correct
            <br />
            {hasCorrectOptionLabel && (
              <span className="font-['Reddit_Sans',sans-serif] font-semibold text-[18px] leading-[28px] min-w-full shrink-0 text-[#F6FEF9] text-center w-min whitespace-pre-wrap">
                Correct answer: {correctOptionLabel}
              </span>
            )}
          </div>
        </>
      );
    }
  };

  return (
    <div className="bg-grey-6 flex flex-1 flex-col items-stretch min-h-0 min-w-0 overflow-hidden w-full">
      {/* Result Message Section */}
      <div className="box-border flex flex-col gap-1 items-center justify-center pb-2 pt-6 px-6 shrink-0 w-full">
        {renderHeader()}
      </div>

      {/* Content Section - Either Top Responses or No Correct Answers */}
      {hasCorrectAnswers && topResponses.length > 0 ? (
        <>
          {/* Top Responses Section */}
          <div className="box-border flex flex-col gap-2 items-center justify-center px-2 py-4 shrink-0 w-full">
            <div className="flex flex-col items-center justify-center font-['Reddit_Sans',sans-serif] font-normal text-[16px] leading-[24px] shrink-0 text-text-heading text-center whitespace-nowrap">
              <p className="text-[16px] leading-[24px]">Top responses</p>
            </div>
          </div>

          {/* Leaderboard List - Append currentUserEntry when not in top 5 (from show-user-result API); scrolls with content, no sticky */}
          <div className="box-border flex flex-col gap-2 items-start px-6 py-1 min-h-0 w-full flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y no-scrollbar scrollbar-hide">
            {(currentUserEntry &&
            !topResponses.some((e) => e.userId === currentUserEntry.userId)
              ? [...topResponses, currentUserEntry]
              : topResponses
            )?.map((entry) => {
              const isCurrentUser =
                entry.isCurrentUser ||
                currentUserEntry?.userId === entry.userId;

              return (
                <div
                  key={entry.userId}
                  className={`border border-solid box-border flex gap-2 items-center leading-6 p-4 rounded-lg shrink-0 w-full ${
                    isCurrentUser
                      ? "bg-[#533c13] border-[#533c13]"
                      : "border-[#42424d]"
                  }`}
                >
                  {/* Rank */}
                  <p
                    className={`font-['Reddit_Sans',sans-serif] relative shrink-0 text-center w-6 whitespace-pre-wrap text-white font-bold text-[16px] leading-[24px]`}
                  >
                    {entry.rank}.
                  </p>
                  {/* Name */}
                  <p
                    className={`flex-1 min-h-0 min-w-0 overflow-ellipsis overflow-hidden relative shrink-0 whitespace-nowrap font-['Reddit_Sans',sans-serif] text-white font-normal text-[16px] leading-[24px]`}
                  >
                    {entry.userName}
                  </p>
                  {/* Time */}
                  <p
                    className={`font-['Reddit_Sans',sans-serif] relative shrink-0 text-[16px] leading-[24px] ${
                      isCurrentUser
                        ? "font-semibold text-[#D9D9DA]"
                        : "font-semibold text-text-heading"
                    }`}
                  >
                    {entry.time}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* No Correct Answers Section */
        <div className="box-border flex flex-col gap-2 items-center justify-center px-2 py-4 flex-1 w-full">
          <div className="relative shrink-0 size-10 mb-2">
            <img
              alt="No student answered correctly"
              className="block max-w-none size-full"
              src={NoUser}
            />
          </div>
          <div className="flex flex-col font-['Reddit_Sans',sans-serif] font-bold leading-0 shrink-0 text-lg text-text-heading text-center whitespace-nowrap">
            <p className="leading-[28px]">No student answered correctly</p>
          </div>
        </div>
      )}

      {/* Footer Button */}
      <div className="bg-grey-10 box-border flex flex-col gap-2 items-start justify-center p-6 flex-shrink-0 w-full">
        <button
          type="button"
          onClick={onViewLeaderboard}
          disabled={isLoadingLeaderboard}
          className="border border-grey-900 border-solid box-border flex flex-1 gap-2 items-center justify-center min-h-0 min-w-0 px-5 py-3 rounded-md shrink-0 w-full cursor-pointer hover:bg-grey-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <p className="font-['Reddit_Sans',sans-serif] font-semibold leading-6 relative shrink-0 text-base text-center text-text-heading">
            {isLoadingLeaderboard ? "Loading..." : "View Leaderboard"}
          </p>
        </button>
      </div>
    </div>
  );
};
