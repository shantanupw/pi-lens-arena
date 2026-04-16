import { useState } from "react";
import StarFilled from "@/extension/sidepanel/assets/svg/StarFilled.svg";
import StarOutline from "@/extension/sidepanel/assets/svg/StarOutline.svg";

interface StarRatingProps {
  rating: number;
  onRatingChange: (rating: number) => void;
  size?: number;
}

export const StarRating = ({
  rating,
  onRatingChange,
  size = 40,
}: StarRatingProps) => {
  const [hoverRating, setHoverRating] = useState<number>(0);

  const handleStarClick = (starIndex: number) => {
    onRatingChange(starIndex);
  };

  const handleStarHover = (starIndex: number) => {
    setHoverRating(starIndex);
  };

  const handleMouseLeave = () => {
    setHoverRating(0);
  };

  const displayRating = hoverRating || rating;

  return (
    <div
      className="flex gap-2 h-12 items-center justify-center shrink-0"
      style={{ width: "296px" }}
      onMouseLeave={handleMouseLeave}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const isFilled = starIndex <= displayRating;
        return (
          <button
            key={starIndex}
            type="button"
            className="block cursor-pointer relative shrink-0"
            style={{ width: `${size}px`, height: `${size}px` }}
            onClick={() => handleStarClick(starIndex)}
            onMouseEnter={() => handleStarHover(starIndex)}
            aria-label={`Rate ${starIndex} out of 5 stars`}
          >
            <div className="absolute inset-[3.31%_5.47%_11.74%_5.47%]">
              <img
                alt={isFilled ? "Filled star" : "Empty star"}
                className="block max-w-none size-full"
                src={isFilled ? StarOutline : StarFilled}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};
