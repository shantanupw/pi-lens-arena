import { useState } from "react";
import type { VotePollProps } from "../types";

export const VotePoll = ({ onVote, onAnimationComplete }: VotePollProps) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [voteType, setVoteType] = useState<"upvote" | "downvote" | null>(null);

  const handleVote = (vote: "upvote" | "downvote") => {
    if (isAnimating) return;

    setVoteType(vote);
    setIsAnimating(true);
    onVote(vote);

    // Animation duration - then return to overlay expanded state
    setTimeout(() => {
      setIsAnimating(false);
      setVoteType(null);
      onAnimationComplete?.();
    }, 1500);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Instruction Text */}
      <div className="box-border flex flex-col gap-1 items-center justify-center pb-2 pt-6 px-6 shrink-0 w-full">
        <p className="font-['Reddit_Sans',sans-serif] font-semibold leading-6 min-w-full shrink-0 text-base text-text-body w-min whitespace-pre-wrap">
          Select an option
        </p>
      </div>

      {/* Vote Options */}
      <div className="box-border flex flex-col gap-3 items-start px-6 py-2 shrink-0 w-full">
        {isAnimating ? (
          <div className="flex flex-col items-center justify-center gap-4 w-full min-h-[200px]">
            <div
              className={`text-6xl transition-all duration-500 ${
                voteType === "upvote"
                  ? "animate-bounce text-secondary-green-400"
                  : "animate-bounce text-auxillary-red-400"
              }`}
            >
              {voteType === "upvote" ? "👍" : "👎"}
            </div>
            <p className="text-text-heading font-['Reddit_Sans',sans-serif] font-semibold text-lg">
              {voteType === "upvote" ? "Upvoted!" : "Downvoted!"}
            </p>
          </div>
        ) : (
          <>
            {/* Upvote Option */}
            <button
              type="button"
              onClick={() => handleVote("upvote")}
              className="bg-grey-white border border-grey-300 border-solid flex gap-3 h-16 items-center justify-center px-3 py-2 rounded-xl shrink-0 w-full cursor-pointer transition-all duration-200 hover:bg-grey-50"
              aria-label="Upvote"
            >
              <div className="flex flex-col font-['Reddit_Sans',sans-serif] font-normal justify-center leading-0 shrink-0 text-lg text-text-heading whitespace-nowrap">
                <span className="leading-[28px]">👍</span>
              </div>
            </button>

            {/* Downvote Option */}
            <button
              type="button"
              onClick={() => handleVote("downvote")}
              className="bg-grey-white border border-grey-300 border-solid flex gap-3 h-16 items-center justify-center px-3 py-2 rounded-xl shrink-0 w-full cursor-pointer transition-all duration-200 hover:bg-grey-50"
              aria-label="Downvote"
            >
              <div className="flex flex-col font-['Reddit_Sans',sans-serif] font-normal justify-center leading-0 shrink-0 text-lg text-text-heading whitespace-nowrap">
                <span className="leading-[28px]">👎</span>
              </div>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
