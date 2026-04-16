import { onboarding1, onboarding2, onboarding3 } from "@lottie";

export interface SharedCarouselItem {
  id: number;
  heroAnimation: any;
  heroImageStyles: string;
  text: JSX.Element;
}

export const carouselItems: SharedCarouselItem[] = [
  {
    id: 1,
    heroAnimation: onboarding2,
    heroImageStyles: "h-[385.696px] ml-0 mt-0 relative row-[1] w-[720px]",
    text: (
      <>
        <span className="text-white">Get </span>
        <span className="text-[#9387ff]">Notes and Mindmaps</span>
        <span className="text-white"> on</span>
        <br className="" aria-hidden="true" />
        <span className="text-white">YouTube video</span>
      </>
    ),
  },
  {
    id: 2,
    heroAnimation: onboarding3,
    heroImageStyles: "h-[348.341px] ml-0 mt-0 relative row-[1] w-[720px]",
    text: (
      <>
        <span className="text-white">Practice </span>
        <span className="text-[#9387ff]">Quiz & PYQs </span>
        <span className="text-white">from your study videos</span>
        <br className="" aria-hidden="true" />
      </>
    ),
  },
  {
    id: 3,
    heroAnimation: onboarding1,
    heroImageStyles: "h-[369.107px] ml-0 mt-0 relative row-[1] w-[720px]",
    text: (
      <>
        <span className="text-white">Stay ahead with </span>
        <span className="text-[#9387ff]">
          Polls
          <br className="" aria-hidden="true" />
        </span>
        <span className="text-white">on PhysicsWallah videos</span>
      </>
    ),
  },
];
