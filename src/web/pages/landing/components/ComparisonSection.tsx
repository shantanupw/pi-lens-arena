import cross from "@icons/cross.svg";
import check from "@icons/check.svg";

const ComparisonSection = () => {
  const comparisonData = [
    {
      label: "Learn Concepts",
      youtubeAlone: "Only Video\nContent",
      youtubeWithPiLens: "Video Content +\nResources,\nQuiz, PYQs\n& much more",
      mobileHeight: "h-[128px]",
    },
    {
      label: "Notes",
      youtubeAlone: "Manually Write\nNotes",
      youtubeWithPiLens:
        "Video Summary, Mindmaps,\nShort Notes & Handwritten Notes",
      mobileHeight: "h-[128px]",
    },
    {
      label: "Check your\nLearnings",
      youtubeAlone: "No Learning\nchecks",
      youtubeWithPiLens: "Quiz on every\nvideo",
      mobileHeight: "h-[92px]",
    },
    {
      label: "Previous Year\nQuestions",
      youtubeAlone: "No PYQs",
      youtubeWithPiLens: "Get relevant PYQs\ninstantly",
      mobileHeight: "h-[92px]",
    },
    {
      label: "In-video\nPolls",
      youtubeAlone: "Not available",
      youtubeWithPiLens: "Interactive Polls\nto boost your\nlearnings",
      mobileHeight: "h-[110px]",
    },
  ];

  return (
    <div className="flex flex-col gap-8 md:gap-[64px] items-center px-4 py-10 pb-4 md:px-0 md:py-20 w-full">
      {/* Header Section */}
      <div className="flex flex-col gap-2 md:gap-4 items-center text-center w-full">
        <h2 className="font-['Reddit_Sans:Bold',sans-serif] font-bold text-[24px] md:text-[40px] text-white leading-[32px] md:leading-[50px] whitespace-pre-wrap">
          <span className="text-white">YouTube Alone</span>
          <span>{` vs `}</span>
          <br className="md:hidden" aria-hidden="true" />
          <span className="text-white">YouTube + Pi Lens</span>
        </h2>
        <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold text-[#c1c6ce] text-[16px] md:text-[20px] leading-[24px] md:leading-[30px] whitespace-pre-wrap">
          See the difference Pi Lens makes in your learning experience
        </p>
      </div>

      {/* Comparison Table */}
      <div className="flex items-center justify-center w-full max-w-[1280px] overflow-x-auto">
        {/* Mobile Layout */}
        <div className="flex flex-col md:hidden items-start w-full">
          {/* Header Row */}
          <div className="flex items-start px-4 py-0 relative shrink-0 w-full">
            <div className="self-stretch shrink-0 w-[102.3px]" />
            <div className="content-stretch flex flex-1 items-end min-h-px min-w-px relative rounded-tl-[16px] rounded-tr-[16px]">
              <div className="bg-[#17171c] content-stretch flex h-[52px] items-center justify-center pr-[3px] py-0 relative rounded-tl-[16px] shrink-0">
                <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold leading-[18px] relative shrink-0 text-[12px] text-center text-white whitespace-pre-wrap">
                  Youtube Alone
                </p>
              </div>
              <div className="flex flex-1 flex-row items-end self-stretch">
                <div className="border-[#7c58f1] border-b-0 border-l-2 border-r-2 border-solid border-t-2 content-stretch flex flex-1 h-full items-center justify-center min-h-px min-w-px px-2 py-3 relative rounded-tl-[16px] rounded-tr-[16px]">
                  <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold leading-[18px] relative shrink-0 text-[12px] text-center text-white">
                    {`Youtube + `}
                    <br aria-hidden="true" />
                    Pi Lens
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Table Body */}
          <div className="flex items-start px-4 py-0 relative shrink-0 w-full">
            {/* Left Column: Feature Labels */}
            <div className="border-[#101014] border-b-[0.5px] border-l-[0.5px] border-r-[0.2px] border-solid border-t-0 content-stretch flex flex-col items-start overflow-clip relative rounded-bl-[16px] rounded-tl-[16px] shrink-0 w-[102.333px]">
              {comparisonData.map((row, index) => (
                <div
                  key={index}
                  className={`bg-[#101014] border-0 border-[#414347] border-solid content-stretch flex gap-2 items-center justify-center px-2 py-3 relative shrink-0 w-[102.333px] ${
                    index === 0 ? "rounded-tl-[16px]" : ""
                  } ${index === comparisonData.length - 1 ? "rounded-bl-[16px]" : ""} ${row.mobileHeight}`}
                >
                  <p className="font-['Reddit_Sans:SemiBold',sans-serif] font-semibold leading-[16px] relative shrink-0 text-[12px] text-center text-white whitespace-pre-wrap">
                    {row.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Middle Column: Youtube Alone */}
            <div className="content-stretch flex flex-1 flex-col items-start min-h-px min-w-px relative">
              {comparisonData.map((row, index) => (
                <div
                  key={index}
                  className={`bg-[#17171c] content-stretch flex flex-col gap-1.5 items-center justify-center px-6 py-3 relative shrink-0 w-full ${row.mobileHeight}`}
                >
                  <div className="overflow-clip relative shrink-0 size-4">
                    <img
                      alt="Not available"
                      src={cross}
                      className="block max-w-none size-full"
                    />
                  </div>
                  <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal leading-[16px] relative shrink-0 text-[12px] text-center text-white whitespace-pre-wrap">
                    {row.youtubeAlone}
                  </p>
                </div>
              ))}
            </div>

            {/* Right Column: Youtube + Pi Lens */}
            <div className="border-[#7c58f1] border-b-2 border-l-2 border-r-2 border-solid border-t-0 content-stretch flex flex-1 flex-col items-start min-h-px min-w-px overflow-clip relative rounded-bl-[16px] rounded-br-[16px]">
              {comparisonData.map((row, index) => {
                const isLast = index === comparisonData.length - 1;
                return (
                  <div
                    key={index}
                    className={`content-stretch flex flex-col gap-1.5 items-center justify-center px-6 py-3 relative shrink-0 w-full ${
                      isLast ? "pb-6 rounded-bl-[16px]" : ""
                    } ${row.mobileHeight}`}
                  >
                    <div className="overflow-clip relative shrink-0 size-4">
                      <img
                        alt="Available"
                        src={check}
                        className="block max-w-none size-full"
                      />
                    </div>
                    <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal leading-[16px] relative shrink-0 text-[12px] text-center text-white whitespace-pre-wrap">
                      {row.youtubeWithPiLens}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop Layout */}
        <div className="hidden md:flex flex-row items-center w-[920px] h-[460px]">
          {/* Left Column: Feature Labels - Wrapper for gradient border */}
          <div className="flex flex-col items-start w-[293px] h-[360px] rounded-bl-[16px] rounded-tl-[16px] relative">
            {/* Gradient border on left side */}
            <div
              className="absolute left-0 top-0 bottom-0 w-[1px] rounded-bl-[16px] rounded-tl-[16px]"
              style={{
                background:
                  "linear-gradient(203.47deg, #101014 25.06%, #393945 39.15%, #3A3A46 59.67%, #111116 73.13%)",
              }}
            />
            {/* Inner container with actual content */}
            <div className="flex flex-col items-start w-full h-full rounded-bl-[16px] rounded-tl-[16px] bg-[#101014]">
              {/* Feature label rows */}
              {comparisonData.map((row, index) => (
                <div
                  key={index}
                  className={`flex flex-row items-center w-full h-[72px] ${
                    index === 0 ? "rounded-tl-[16px]" : ""
                  } ${index === comparisonData.length - 1 ? "rounded-bl-[16px]" : ""}`}
                >
                  <div className="flex flex-row items-center pl-8 pr-4 py-4 gap-2 w-full h-[56px]">
                    <p className="font-['Reddit_Sans:Bold',sans-serif] font-bold text-base leading-6 text-white whitespace-pre-wrap">
                      {row.label.replace(/\n/g, " ")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Middle Column: Youtube Alone - Wrapper for gradient border */}
          <div className="flex flex-col items-start w-[282px] h-[416px] rounded-bl-[16px] rounded-tl-[16px] relative">
            {/* Gradient border on right side */}
            <div
              className="absolute right-0 top-0 bottom-0 w-[1px] rounded-bl-[16px]"
              style={{
                background:
                  "linear-gradient(203.47deg, #101014 25.06%, #393945 39.15%, #3A3A46 59.67%, #111116 73.13%)",
              }}
            />
            {/* Inner container with actual content */}
            <div className="flex flex-col items-start w-full h-full rounded-bl-[16px] rounded-tl-[16px] bg-[#17171C]">
              {/* Header */}
              <div className="flex flex-row justify-center items-center w-full h-[56px] rounded-tl-[16px] p-4 gap-2">
                <p className="flex-1 font-['DM_Sans:Bold',sans-serif] font-bold text-base leading-5 text-center text-white whitespace-pre-wrap">
                  Youtube Alone
                </p>
              </div>
              {/* Content rows */}
              {comparisonData.map((row, index) => (
                <div
                  key={index}
                  className="flex flex-row items-center w-full h-[72px] border-0 border-[#414347] box-border px-10 py-4 gap-4"
                >
                  <div className="overflow-clip relative shrink-0 size-4">
                    <img
                      alt="Not available"
                      src={cross}
                      className="block max-w-none w-full h-full"
                    />
                  </div>
                  <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal text-base leading-[22px] text-white whitespace-pre-wrap">
                    {row.youtubeAlone.replace(/\n/g, " ")}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Youtube + PI-Lens - Wrapper for gradient border */}
          <div
            className="flex flex-col items-start w-[345px] h-[460px] rounded-[16px] p-[2px]"
            style={{
              background:
                "conic-gradient(from 180deg at 50% 50%, #04F5FE -10.38deg, #7C58F1 109.04deg, #04F5FE 349.62deg, #7C58F1 469.04deg)",
            }}
          >
            {/* Inner container with actual content */}
            <div className="flex flex-col items-start w-full h-full rounded-[14px] bg-black">
              {/* Header */}
              <div className="flex flex-row justify-center items-center w-full h-[56px] rounded-tr-[14px] p-4 gap-2">
                <p className="flex-1 font-['DM_Sans:Bold',sans-serif] font-bold text-base leading-5 text-center text-white whitespace-pre-wrap">
                  Youtube + PI-Lens
                </p>
              </div>
              {/* Content rows */}
              {comparisonData.map((row, index) => {
                const isLast = index === comparisonData.length - 1;

                return (
                  <div
                    key={index}
                    className={`flex flex-row items-center w-full h-[72px] px-6 py-4 gap-6 box-border ${
                      isLast ? "rounded-br-[14px]" : ""
                    }`}
                  >
                    <div className="overflow-clip relative shrink-0 size-4">
                      <img
                        alt="Available"
                        src={check}
                        className="block max-w-none w-full h-full"
                      />
                    </div>
                    <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal text-base leading-[22px] text-white whitespace-pre-wrap">
                      {row.youtubeWithPiLens.replace(/\n/g, " ")}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonSection;
