import acuteIcon from "@icons/acute.svg";
import autoStoriesIcon from "@icons/auto_stories.svg";
import targetIcon from "@icons/target.svg";

interface FeatureCardProps {
  iconUrl: string;
  iconAlt: string;
  title: string;
  description: string;
}

const FeatureCard = ({
  iconUrl,
  iconAlt,
  title,
  description,
}: FeatureCardProps) => {
  return (
    <div className="border-solid border-[#747474] border-[0.5px] flex flex-col gap-4 sm:gap-8 items-center justify-center px-6 py-4 sm:p-6 rounded-[24px] sm:rounded-2xl w-full max-w-[394px]">
      {/* Icon Container */}
      <div className="bg-[#09090b] flex items-center justify-center overflow-hidden px-[5px] py-[3px] sm:px-1.5 sm:py-1 rounded-[16px] sm:rounded-2xl w-14 h-14 sm:w-16 sm:h-16">
        <div className="relative w-10 h-10 sm:w-12 sm:h-12 shrink-0">
          <img
            alt={iconAlt}
            src={iconUrl}
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-2 sm:gap-2 items-center text-center">
        <h3 className="font-semibold text-[18px] sm:text-2xl leading-[26px] sm:leading-8 text-white w-full font-['Reddit_Sans',sans-serif]">
          {title}
        </h3>
        <p className="font-normal text-[#c1c6ce] text-[14px] sm:text-lg leading-[20px] sm:leading-7 w-full font-['Reddit_Sans',sans-serif] whitespace-pre-wrap">
          {description}
        </p>
      </div>
    </div>
  );
};

const FeaturesSection = () => {
  const features = [
    {
      iconUrl: acuteIcon,
      iconAlt: "Time saving icon",
      title: "Saves Study Time",
      description: "Instantly get Resources\non any Study video",
    },
    {
      iconUrl: autoStoriesIcon,
      iconAlt: "Book icon",
      title: "For All Subjects",
      description: "Physics, Chemistry, Math,\nBiology and more",
    },
    {
      iconUrl: targetIcon,
      iconAlt: "Target icon",
      title: "Instant Practice",
      description: "Get PYQs & Quiz\non any Study video",
    },
  ];

  return (
    <div className="flex flex-col gap-8 sm:gap-12 md:gap-16 items-center px-4 sm:px-0 pt-10 pb-4 sm:py-10 md:py-20 w-full">
      {/* Header Section */}
      <div className="flex flex-col gap-2 sm:gap-4 items-center text-center w-full">
        <h2 className="text-[24px] sm:text-2xl md:text-3xl lg:text-[40px] font-bold text-white leading-[32px] sm:leading-tight md:leading-[50px] font-['Reddit_Sans',sans-serif] px-4">
          Everything that you need to Learn Better
        </h2>
        <p className="text-[16px] sm:text-base md:text-lg lg:text-[20px] font-semibold text-[#c1c6ce] leading-[24px] sm:leading-6 md:leading-7 lg:leading-[30px] font-['Reddit_Sans',sans-serif] px-4 max-w-3xl">
          Pi Lens transforms every YouTube video into an interactive learning
          experience
        </p>
      </div>

      {/* Feature Cards */}
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 md:gap-12 items-center justify-center w-full max-w-[1280px]">
        {features.map((feature, index) => (
          <FeatureCard
            key={index}
            iconUrl={feature.iconUrl}
            iconAlt={feature.iconAlt}
            title={feature.title}
            description={feature.description}
          />
        ))}
      </div>
    </div>
  );
};

export default FeaturesSection;
