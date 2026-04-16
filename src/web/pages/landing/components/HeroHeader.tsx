import plusIcon from "@icons/plus-icon.svg";
import youtubeIcon from "@icons/youtube-icon.svg";
import { useExtensionDetection } from "@/shared/hooks/useExtensionDetection";
import { useAuthStore } from "@/web/stores/authStore";

interface HeroHeaderProps {
  onLoginClick: () => void;
  onAddExtension: () => void;
  onOpenYouTubeVideo?: () => void;
}

const HeroHeader = ({
  onLoginClick,
  onAddExtension,
  onOpenYouTubeVideo,
}: HeroHeaderProps) => {
  const loggedIn = useAuthStore((s) => s.loggedIn);
  const authHydrated = useAuthStore((s) => s.authHydrated);
  const isLoggedIn = authHydrated && loggedIn;
  const { isExtensionInstalled, isChecking } = useExtensionDetection();

  return (
    <div className="content-stretch flex flex-col gap-4 sm:gap-[16px] items-center relative shrink-0 w-full">
      <div className="content-stretch flex flex-col gap-8 sm:gap-[32px] items-center relative shrink-0 w-full">
        <div className="content-stretch flex flex-col gap-2 sm:gap-[16px] items-center relative shrink-0 w-full">
          {/* Main Title */}
          <div className="flex flex-col font-['Reddit_Sans:Bold',sans-serif] font-bold justify-center leading-[0] relative shrink-0 text-[32px] sm:text-[36px] md:text-[40px] text-center text-white w-full px-4 sm:px-0">
            <p className="leading-[48px] sm:leading-[50px] whitespace-pre-wrap">
              Pi Lens - PYQs, Notes, Quiz on YouTube Videos
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="content-stretch flex flex-col sm:flex-row gap-4 sm:gap-[16px] items-stretch sm:items-center justify-center relative w-full px-4 sm:px-0">
          {/* Login/Signup Button - Hide when user is logged in */}
          {!isLoggedIn && (
            <div className="content-stretch flex items-center justify-center relative shrink-0 w-full sm:w-auto">
              <button
                onClick={onLoginClick}
                className="bg-[#5a4bda] content-stretch flex gap-2 sm:gap-[8px] items-center justify-center px-10 sm:px-[40px] py-3.5 sm:py-[14px] relative rounded-[12px] shrink-0 w-full sm:w-auto"
              >
                <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold leading-5 sm:leading-[28px] relative shrink-0 text-sm sm:text-[18px] text-center text-white">
                  Login / Signup
                </p>
              </button>
            </div>
          )}

          {/* Add Extension or Open YouTube Button */}
          <div className="content-stretch flex items-start relative shrink-0 w-full sm:w-auto">
            {isChecking ? (
              <button
                disabled
                className="bg-[#1b2124] content-stretch flex gap-1 sm:gap-[4px] items-center justify-center pl-3.5 sm:pl-[14px] pr-7 sm:pr-[28px] py-3.5 sm:py-[14px] relative rounded-[12px] shrink-0 w-full sm:w-auto opacity-50"
              >
                <div className="overflow-clip relative shrink-0 size-5 sm:size-[20px]">
                  <div className="absolute inset-[20%]">
                    <div className="absolute inset-0">
                      <img
                        alt="Loading"
                        className="block max-w-none size-full"
                        src={plusIcon}
                      />
                    </div>
                  </div>
                </div>
                <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold leading-5 sm:leading-[28px] relative shrink-0 text-sm sm:text-[18px] text-center text-white">
                  Checking...
                </p>
              </button>
            ) : isExtensionInstalled ? (
              <button
                onClick={onOpenYouTubeVideo}
                className="bg-[#FF0000] content-stretch flex gap-2 sm:gap-[8px] items-center justify-center px-6 sm:px-[24px] py-3.5 sm:py-[14px] relative rounded-[12px] shrink-0 w-full sm:w-auto hover:bg-[#cc0000] transition-colors"
              >
                <div className="relative shrink-0 size-5 sm:size-[24px]">
                  <img
                    alt="YouTube"
                    className="block max-w-none size-full"
                    src={youtubeIcon}
                  />
                </div>
                <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold leading-5 sm:leading-[28px] relative shrink-0 text-sm sm:text-[18px] text-center text-white">
                  Try on YouTube
                </p>
              </button>
            ) : (
              <button
                onClick={onAddExtension}
                className="bg-[#1b2124] content-stretch flex gap-1 sm:gap-[4px] items-center justify-center pl-3.5 sm:pl-[14px] pr-7 sm:pr-[28px] py-3.5 sm:py-[14px] relative rounded-[12px] shrink-0 w-full sm:w-auto"
              >
                <div className="overflow-clip relative shrink-0 size-5 sm:size-[20px]">
                  <div className="absolute inset-[20%]">
                    <div className="absolute inset-0">
                      <img
                        alt="Plus"
                        className="block max-w-none size-full"
                        src={plusIcon}
                      />
                    </div>
                  </div>
                </div>
                <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold leading-5 sm:leading-[28px] relative shrink-0 text-sm sm:text-[18px] text-center text-white">
                  Add Extension
                </p>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Works on YouTube Badge */}
      <div className="border-0 border-[#d9dce1] border-solid content-stretch flex gap-2 sm:gap-[8px] h-10 sm:h-[48px] items-center justify-center p-2 sm:p-[8px] relative rounded-[40px] shrink-0 w-full max-w-[298px] sm:w-[298px]">
        <div className="relative shrink-0 size-3 sm:size-[20px]">
          <img
            alt=""
            className="block max-w-none size-full"
            src={youtubeIcon}
          />
        </div>
        <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal leading-4 sm:leading-[24px] relative shrink-0 text-[10px] sm:text-[16px] text-center text-white">
          Works on any Youtube video
        </p>
      </div>
    </div>
  );
};

export default HeroHeader;
