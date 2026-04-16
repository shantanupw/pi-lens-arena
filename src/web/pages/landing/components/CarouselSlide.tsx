import React from "react";
import { useLocalLottie } from "@/shared/hooks/useLocalLottie";

export interface CarouselSlideProps {
  slideData: {
    id: number;
    heroAnimation: any;
    text: React.ReactNode;
  };
  opacity: number;
  currentSlideIndex: number;
  totalSlides: number;
  slideKey: string;
}

// Carousel Slide Component
const CarouselSlide = ({
  slideData,
  opacity,
  currentSlideIndex,
  totalSlides,
  slideKey,
}: CarouselSlideProps) => {
  const { containerRef } = useLocalLottie({
    animationData: slideData.heroAnimation,
    loop: false,
    autoplay: true,
  });

  return (
    <div
      key={slideKey}
      className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[311px] sm:w-[500px] md:w-[719.339px] flex flex-col gap-2 sm:gap-4 md:gap-[24px] items-center transition-opacity duration-1000 z-20`}
      style={{ opacity }}
    >
      {/* Hero Lottie Animation */}
      <div className="col-[1] h-[161.803px] sm:h-[250px] md:h-[369.107px] ml-0 mt-0 relative row-[1] w-full">
        <div
          ref={containerRef}
          className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full"
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      {/* Call to Action Text */}
      <div className="flex flex-col font-['Reddit_Sans:Bold',sans-serif] font-bold justify-end leading-[0] min-w-full relative shrink-0 text-[0px] text-center text-white w-[min-content]">
        <p className="leading-[32px] sm:leading-[48px] md:leading-[65.793px] text-[20px] sm:text-[32px] md:text-[43.862px] whitespace-pre-wrap">
          {slideData.text}
        </p>
      </div>

      {/* Progress Indicator */}
      <div className="content-stretch flex gap-1 sm:gap-2 md:gap-[4px] items-center relative shrink-0">
        {Array.from({ length: totalSlides }).map((_, index) => (
          <div
            key={index}
            className={`bg-[#7363fc] rounded-[8px] shrink-0 ${
              index === currentSlideIndex
                ? "h-[3.5px] w-[14px] sm:h-[6px] sm:w-[24px] md:h-[8px] md:w-[32px]"
                : "opacity-30 size-[3.5px] sm:size-[6px] md:size-[8px]"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export default CarouselSlide;
