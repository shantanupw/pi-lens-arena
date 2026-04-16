import { useMemo } from "react";
import { useOnboardingContext } from "../context/OnboardingContext";
import PiLensIcon from "../../../components/assets/icons/pi-lens-icon.svg";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

export const ClassStep = () => {
  const {
    name,
    selectedClass,
    setSelectedClass,
    handleNext,
    handlePrevious,
    skipNameStep,
    config,
    isLoadingConfig,
  } = useOnboardingContext();

  // Sort and prepare class options from config
  const classOptions = useMemo(() => {
    if (!config?.classes?.options) return [];
    return [...config.classes.options].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
  }, [config]);

  const isMultiSelect = config?.classes?.isMultiSelect ?? false;

  // Parse selectedClass as array for multiselect
  const selectedClasses = useMemo(() => {
    if (!selectedClass) return [];
    return selectedClass.split(",").filter(Boolean);
  }, [selectedClass]);

  const toggleClass = (classValue: string) => {
    if (isMultiSelect) {
      const classes = selectedClasses.includes(classValue)
        ? selectedClasses.filter((c) => c !== classValue)
        : [...selectedClasses, classValue];
      setSelectedClass(classes.join(","));
    } else {
      setSelectedClass(classValue);
    }
  };

  const isClassSelected = (classValue: string) => {
    return isMultiSelect
      ? selectedClasses.includes(classValue)
      : selectedClass === classValue;
  };

  if (isLoadingConfig) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
        <p className="text-neutral-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-black text-white pb-12">
      {/* Logo at top-left */}
      <div className="absolute top-8 left-8">
        <div className="flex items-center gap-2">
          <img src={PiLensIcon} alt="Pi Lens" className="w-10 h-10" />
          <span className="text-lg font-semibold">Pi Lens</span>
        </div>
      </div>

      {/* Centered Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {/* Progress Indicator */}
        <div className="flex gap-2 mb-16">
          <div className="w-16 h-1 bg-white rounded"></div>
          <div className="w-16 h-1 bg-white rounded"></div>
          <div className="w-16 h-1 bg-neutral-700 rounded"></div>
        </div>

        {/* Progress Text */}
        <p className="text-neutral-400 text-sm mb-2">2 of 3</p>

        {/* Greeting */}
        <p className="text-neutral-400 text-base mb-4">
          Nice to meet you, {name}!
        </p>

        {/* Question */}
        <h1 className="text-3xl font-semibold mb-12 text-center">
          Which class are you in?
        </h1>

        {/* Class Options */}
        <div className="grid grid-cols-3 gap-4 w-full max-w-2xl mb-8">
          {classOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => toggleClass(option.value)}
              className={`px-8 py-4 rounded-lg border transition-colors ${
                isClassSelected(option.value)
                  ? "bg-neutral-700 border-neutral-600 text-white"
                  : "bg-transparent border-neutral-700 text-neutral-300 hover:border-neutral-600"
              }`}
            >
              {option.displayName}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="fixed bottom-0 left-0 right-0 flex justify-center px-8 max-w-7xl mx-auto gap-4 bg-black py-3">
        {/* <button
          disabled
          className="px-8 py-3 rounded-lg border border-neutral-700 text-neutral-600 cursor-not-allowed"
        >
          Previous
        </button> */}
        <button
          onClick={() => {
            trackGaEvent(GAEventName.PI_LENS_CLASS_SUBMIT, {
              class: selectedClass,
              is_multi_select: isMultiSelect,
            });
            handleNext();
          }}
          disabled={!selectedClass}
          className="px-8 py-3 rounded-lg bg-white text-black hover:bg-neutral-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white font-medium"
        >
          Continue
        </button>
      </div>
    </div>
  );
};
