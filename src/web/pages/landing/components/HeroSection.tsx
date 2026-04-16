import { useEffect, useState } from "react";

// Carousel Lottie Animations
import { carouselItems } from "./carouselItems";
import piLensLogo from "@icons/Logo.svg";
import blueBg from "@icons/Blue_BG.png";
import CarouselSlide from "./CarouselSlide";
import HeroHeader from "./HeroHeader";
import { CHROME_WEB_STORE_URL } from "@/shared/constants/links.constants";

interface HeroSectionProps {
  onLoginClick: () => void;
}

// Carousel slide data is now imported from carouselSlides.tsx

const HeroSection = ({ onLoginClick }: HeroSectionProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [nextSlide, setNextSlide] = useState<number | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const handleAddExtension = () => {
    window.open(CHROME_WEB_STORE_URL, "_blank");
  };

  const handleOpenYouTubeVideo = () => {
    window.open("https://www.youtube.com/watch?v=EEwqHBmp7zU", "_blank");
  };

  // Lottie animations are loaded on demand, no preloading needed

  // Auto-scroll carousel with crossfade - ellipses stay visible
  useEffect(() => {
    const interval = setInterval(() => {
      const next = (currentSlide + 1) % carouselItems.length;

      // Set next slide first
      setNextSlide(next);

      // Start transition after a brief delay
      setTimeout(() => {
        setIsTransitioning(true);

        // After transition, update current slide
        setTimeout(() => {
          setCurrentSlide(next);
          setIsTransitioning(false);
          setTimeout(() => {
            setNextSlide(null);
          }, 100);
        }, 1000); // Transition duration
      }, 50);
    }, 6000); // Change slide every 5 seconds

    return () => clearInterval(interval);
  }, [currentSlide]);

  const currentSlideData = carouselItems[currentSlide];
  const nextSlideData = nextSlide !== null ? carouselItems[nextSlide] : null;

  return (
    <div className="relative flex flex-col gap-10 sm:gap-16 md:gap-20 items-center w-full overflow-visible">
      {/* Top Section: Logo, Title, Buttons, Badge */}
      <div className="content-stretch flex flex-col gap-2 sm:gap-[8px] items-center relative w-full px-4 sm:px-0">
        {/* Logo */}
        <div className="overflow-clip relative shrink-0">
          <div className="flex items-center justify-center">
            <img
              alt="Pi Lens Logo"
              className="block max-w-none w-24 h-24 sm:w-[96px] sm:h-[96px] md:w-[156px] md:h-[156px]"
              src={piLensLogo}
            />
          </div>
        </div>

        {/* Title and Buttons Section */}
        <HeroHeader
          onLoginClick={onLoginClick}
          onAddExtension={handleAddExtension}
          onOpenYouTubeVideo={handleOpenYouTubeVideo}
        />
      </div>

      {/* Hero Image Card with Carousel */}
      <div className="rounded-full w-full flex justify-center">
        <div
          className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full mt-40"
          style={{
            backgroundImage: `url(${blueBg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }}
        ></div>
        <div className="border border-[rgba(0,0,0,0.1)] border-solid h-[304px] sm:h-[500px] md:h-[720px] relative rounded-2xl sm:rounded-[32px] md:rounded-[48px] shadow-[0px_12px_32px_0px_rgba(0,0,0,0.1)] shrink-0 w-full max-w-[360px] sm:max-w-[600px] md:max-w-[1280px] mx-4 sm:mx-0">
          {/* Current Slide Content */}
          <CarouselSlide
            slideData={currentSlideData}
            opacity={isTransitioning ? 0 : 1}
            currentSlideIndex={currentSlide}
            totalSlides={carouselItems.length}
            slideKey={`slide-${currentSlide}`}
          />

          {/* Next Slide Content - fade in during transition */}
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
  );
};

export default HeroSection;
