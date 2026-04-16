import { useState, useEffect } from "react";
import { carouselItems } from "../../landing/components/carouselItems";
import CarouselSlide from "../../landing/components/LoginCarouselSlide";
import blueBg from "@icons/Blue_BG.png";

export const Carousel = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [nextSlide, setNextSlide] = useState<number | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const next = (currentSlide + 1) % carouselItems.length;
      setNextSlide(next);
      setTimeout(() => {
        setIsTransitioning(true);
        setTimeout(() => {
          setCurrentSlide(next);
          setIsTransitioning(false);
          setTimeout(() => {
            setNextSlide(null);
          }, 100);
        }, 1000); // Transition duration
      }, 50);
    }, 6000);
    return () => clearInterval(interval);
  }, [currentSlide]);

  const currentSlideData = carouselItems[currentSlide];
  const nextSlideData = nextSlide !== null ? carouselItems[nextSlide] : null;

  return (
    <div className="w-full md:w-45/100 bg-gradient-to-br from-[#a8d5ff] via-[#7eb8f0] to-[#5a9de5] relative overflow-hidden min-h-[200px] md:min-h-0 flex items-center justify-center">
      <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
        {/* Hero Image Card with Carousel */}
        <div className="rounded-full w-full">
          <div
            className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full"
            style={{
              background: `url(${blueBg}) #000`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }}
          ></div>
          <div className="border border-[rgba(0,0,0,0.1)] border-solid h-[304px] sm:h-[500px] md:h-[720px] relative rounded-2xl sm:rounded-[32px] md:rounded-[48px] shadow-[0px_12px_32px_0px_rgba(0,0,0,0.1)] shrink-0 w-full max-w-[360px] sm:max-w-[600px] md:max-w-[1280px] mx-4 sm:mx-0">
            {/* // Current Slide Content  */}
            <CarouselSlide
              slideData={currentSlideData}
              opacity={isTransitioning ? 0 : 1}
              currentSlideIndex={currentSlide}
              totalSlides={carouselItems.length}
              slideKey={`slide-${currentSlide}`}
            />

            {/* // Next Slide Content - fade in during transition */}
            {nextSlideData && nextSlide !== null && (
              <CarouselSlide
                slideData={nextSlideData}
                opacity={isTransitioning ? 1 : 0}
                currentSlideIndex={nextSlide}
                totalSlides={carouselItems.length}
                slideKey={`slide-next-${nextSlide}`}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
