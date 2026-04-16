import { useState, useMemo } from "react";
import { useOnboardingContext } from "../context/OnboardingContext";
import PiLensIcon from "../../../components/assets/icons/pi-lens-icon.svg";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

export const GoalsStep = () => {
  const {
    selectedGoals,
    setSelectedGoals,
    selectedBoard,
    setSelectedBoard,
    handlePrevious,
    handleComplete,
    isCompleting,
    config,
    isLoadingConfig,
  } = useOnboardingContext();

  const [showBoardModal, setShowBoardModal] = useState(false);
  const [otherGoalsText, setOtherGoalsText] = useState("");
  const [showOtherGoalsError, setShowOtherGoalsError] = useState(false);

  // Sort and prepare options from config
  const goalOptions = useMemo(() => {
    if (!config?.exams?.options) return [];
    return [...config.exams.options].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
  }, [config]);

  const boardOptions = useMemo(() => {
    if (!config?.board?.options) return [];
    return [...config.board.options].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
  }, [config]);

  const isBoardMultiSelect = config?.board?.isMultiSelect ?? false;

  // Check if "Others" is selected
  const isOthersSelected = selectedGoals.some(
    (goal) => goal.toLowerCase() === "others" || goal.toLowerCase() === "other",
  );

  // Parse selectedBoard as array for multiselect
  const selectedBoards = useMemo(() => {
    if (!selectedBoard) return [];
    return selectedBoard.split(",").filter(Boolean);
  }, [selectedBoard]);

  const toggleGoal = (goal: string) => {
    if (selectedGoals.includes(goal)) {
      setSelectedGoals(selectedGoals.filter((g) => g !== goal));
      // Clear board if School / Board Exams is unchecked
      if (goal === "SCHOOL_PREPARATION") {
        setSelectedBoard("");
      }
    } else {
      setSelectedGoals([...selectedGoals, goal]);
    }
  };

  const handleBoardSelect = (board: string) => {
    if (isBoardMultiSelect) {
      // Toggle board in multiselect mode
      const boards = selectedBoards.includes(board)
        ? selectedBoards.filter((b) => b !== board)
        : [...selectedBoards, board];
      setSelectedBoard(boards.join(","));
    } else {
      // Single select mode - modal stays open until user clicks Continue
      setSelectedBoard(board);
    }
  };

  const isBoardSelected = (board: string) => {
    return isBoardMultiSelect
      ? selectedBoards.includes(board)
      : selectedBoard === board;
  };

  const getSelectedBoardLabel = () => {
    if (isBoardMultiSelect) {
      if (selectedBoards.length === 0) return "";
      if (selectedBoards.length === 1) {
        const board = boardOptions.find((b) => b.value === selectedBoards[0]);
        return board?.displayName || "";
      }
      return `${selectedBoards.length} boards selected`;
    } else {
      const board = boardOptions.find((b) => b.value === selectedBoard);
      return board?.displayName || "";
    }
  };

  if (isLoadingConfig) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-black text-white">
      {/* Logo at top-left */}
      <div className="absolute top-8 left-8">
        <div className="flex items-center gap-2">
          <img src={PiLensIcon} alt="Pi Lens" className="w-10 h-10" />
          <span className="text-lg font-semibold">Pi Lens</span>
        </div>
      </div>

      {/* Centered Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-20">
        {/* Progress Indicator */}
        <div className="flex gap-2 mb-8">
          <div className="w-20 h-1 bg-gray-700 rounded"></div>
          <div className="w-20 h-1 bg-gray-700 rounded"></div>
          <div className="w-20 h-1 bg-white rounded"></div>
        </div>

        {/* Progress Text */}
        <p className="text-gray-400 text-sm mb-8">3 of 3</p>

        {/* Greeting */}
        <p className="text-gray-400 text-base mb-3">
          Great! We're almost there...
        </p>

        {/* Question */}
        <h1 className="text-3xl font-semibold mb-12 text-center">
          What’s your study goal?
        </h1>

        {/* Goal Options */}
        <div className="w-full max-w-2xl space-y-4 mb-8">
          {goalOptions.map((option) => (
            <div
              key={option.value}
              className={`rounded-2xl border transition-all ${
                selectedGoals.includes(option.value)
                  ? "bg-[#1a1a1a] border-gray-800"
                  : "bg-transparent border-gray-800"
              }`}
            >
              {/* Main Goal Button */}
              <button
                onClick={() => toggleGoal(option.value)}
                className="w-full px-6 py-5 flex items-center justify-between text-left"
              >
                <span
                  className={`text-base ${selectedGoals.includes(option.value) ? "text-white" : "text-gray-300"}`}
                >
                  {option.displayName}
                </span>
                <div
                  className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
                    selectedGoals.includes(option.value)
                      ? "border-white bg-white"
                      : "border-gray-600"
                  }`}
                >
                  {selectedGoals.includes(option.value) && (
                    <svg
                      className="w-3.5 h-3.5 text-black"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </div>
              </button>

              {/* Others textarea (shown inside the card when Others is checked) */}
              {(option.value.toLowerCase() === "others" ||
                option.value.toLowerCase() === "other") &&
                selectedGoals.includes(option.value) && (
                  <div className="px-6 pb-5 pt-2">
                    <textarea
                      value={otherGoalsText}
                      onChange={(e) => {
                        setOtherGoalsText(e.target.value);
                        if (e.target.value.trim()) {
                          setShowOtherGoalsError(false);
                        }
                      }}
                      placeholder="Tell us about your other goals"
                      rows={3}
                      className={`w-full p-4 bg-[#0a0a0a] rounded-xl border resize-none text-gray-300 placeholder-gray-600 focus:outline-none focus:border-gray-600 transition-colors ${
                        showOtherGoalsError
                          ? "border-red-500"
                          : "border-gray-800"
                      }`}
                    />
                    {showOtherGoalsError && (
                      <p className="text-red-500 text-xs mt-2">
                        Please describe your other goals
                      </p>
                    )}
                  </div>
                )}

              {/* Board Selection Button (shown inside the card when School / Board Exams is checked) */}
              {option.value === "SCHOOL_PREPARATION" &&
                selectedGoals.includes("SCHOOL_PREPARATION") && (
                  <div className="px-6 pb-5 pt-2">
                    {selectedBoard ? (
                      // Show selected board with edit option
                      <div className="p-4 bg-[#0a0a0a] rounded-xl border border-gray-800 flex items-center justify-between">
                        <span className="text-sm text-gray-300">
                          {getSelectedBoardLabel()}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowBoardModal(true);
                          }}
                          className="text-sm text-gray-400 hover:text-white transition-colors px-4 py-2 rounded-lg bg-[#1a1a1a] hover:bg-[#2a2a2a]"
                        >
                          Edit
                        </button>
                      </div>
                    ) : (
                      // Show clickable button to open modal
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowBoardModal(true);
                        }}
                        className="w-full py-5 bg-[#0a0a0a] rounded-xl text-gray-400 hover:text-gray-300 transition-colors text-center"
                      >
                        Select your board (Optional)
                      </button>
                    )}
                  </div>
                )}
            </div>
          ))}
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="fixed bottom-0 left-0 right-0 flex justify-between px-8 max-w-7xl mx-auto bg-black py-3">
        <button
          onClick={handlePrevious}
          disabled={isCompleting}
          className="px-8 py-3 rounded-lg border border-neutral-700 text-white hover:bg-neutral-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <button
          onClick={() => {
            // Validate Others field if selected
            if (isOthersSelected && !otherGoalsText.trim()) {
              setShowOtherGoalsError(true);
              return;
            }

            trackGaEvent(GAEventName.PI_LENS_GOAL_SUBMIT, {
              goals: selectedGoals,
              board: selectedBoard,
              other_goal: isOthersSelected ? otherGoalsText : undefined,
            });

            handleComplete(otherGoalsText).then(() => {
              trackGaEvent(GAEventName.PI_LENS_ONBOARDING_COMPLETED, {});
            });
          }}
          disabled={selectedGoals.length === 0 || isCompleting}
          className="px-8 py-3 rounded-lg bg-white text-black hover:bg-neutral-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white font-medium"
        >
          {isCompleting ? "Saving..." : "Continue"}
        </button>
      </div>

      {/* Board Selection Modal */}
      {showBoardModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-[#0f0f0f] rounded-2xl p-6 w-full max-w-lg border border-gray-800 shadow-2xl max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-6 flex-shrink-0">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Select your board (Optional)
                </h2>
                {isBoardMultiSelect && (
                  <p className="text-sm text-gray-400 mt-1">
                    You can select multiple boards
                  </p>
                )}
              </div>
              <button
                onClick={() => setShowBoardModal(false)}
                className="text-gray-500 hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Board Options - Scrollable */}
            <div className="space-y-3 mb-6 overflow-y-auto pr-2">
              {boardOptions.map((board) => (
                <button
                  key={board.value}
                  onClick={() => handleBoardSelect(board.value)}
                  className={`w-full px-5 py-4 rounded-xl border transition-all flex items-center justify-between ${
                    isBoardSelected(board.value)
                      ? "bg-[#5865F2]/10 border-[#5865F2] text-white"
                      : "bg-transparent border-gray-800 text-gray-300 hover:border-gray-700"
                  }`}
                >
                  <span className="text-left">{board.displayName}</span>
                  {isBoardMultiSelect ? (
                    // Checkbox for multiselect
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                        isBoardSelected(board.value)
                          ? "border-white bg-white"
                          : "border-gray-600"
                      }`}
                    >
                      {isBoardSelected(board.value) && (
                        <svg
                          className="w-3 h-3 text-black"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                  ) : (
                    // Radio button for single select
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                        isBoardSelected(board.value)
                          ? "border-[#5865F2] bg-transparent"
                          : "border-gray-700"
                      }`}
                    >
                      {isBoardSelected(board.value) && (
                        <div className="w-2.5 h-2.5 rounded-full bg-[#5865F2]"></div>
                      )}
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Modal Actions */}
            <div className="flex gap-3 flex-shrink-0">
              <button
                onClick={() => {
                  setSelectedBoard("");
                  setShowBoardModal(false);
                }}
                className="flex-1 px-6 py-3 rounded-xl border border-gray-800 text-white hover:bg-gray-900 transition-colors font-medium"
              >
                Skip
              </button>
              <button
                onClick={() => setShowBoardModal(false)}
                disabled={!selectedBoard}
                className="flex-1 px-6 py-3 rounded-xl bg-white text-black hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium"
              >
                {isBoardMultiSelect ? "Done" : "Continue"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
