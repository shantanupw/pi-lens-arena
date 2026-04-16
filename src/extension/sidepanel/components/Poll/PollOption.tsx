import { PollOptionProps } from "./types";
import { OPTION_ID_TO_LABEL, POLL_QUESTION_TYPE } from "./types";

export const PollOption = ({
  option,
  isSelected,
  onClick,
  questionType = "single",
}: PollOptionProps) => {
  const optionKey =
    typeof option.id === "number"
      ? (OPTION_ID_TO_LABEL[option.id] ?? String(option.id))
      : (OPTION_ID_TO_LABEL[Number(option.id)] ?? String(option.id));

  const handleClick = () => {
    if (questionType === POLL_QUESTION_TYPE.SINGLE) {
      // For single choice: tap to select, re-tap to deselect
      onClick();
    } else {
      // For multiple: always toggle
      onClick();
    }
  };

  return (
    <div
      className={`border border-solid flex flex-row flex-nowrap gap-3 h-16 items-center px-3 py-2 rounded-xl shrink-0 w-full cursor-pointer transition-all duration-200 hover:bg-grey-50 ${
        option.disabled
          ? "opacity-50 cursor-not-allowed"
          : "focus-visible:bg-grey-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--PrimaryColors-500,#B2A9FF)]"
      }`}
      style={{
        backgroundColor: isSelected ? "#332E56" : undefined,
        borderColor: isSelected
          ? "var(--PrimaryColors-500, #B2A9FF)"
          : "rgba(140, 140, 160, 1)",
        borderWidth: "1px",
      }}
      onClick={option.disabled ? undefined : handleClick}
      role="button"
      tabIndex={option.disabled ? -1 : 0}
      aria-pressed={isSelected}
      aria-disabled={option.disabled}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !option.disabled) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {/* Radio button indicator */}
      <div className="relative shrink-0 size-5 flex items-center justify-center">
        <div
          className="size-5 rounded-full border transition-all duration-200"
          style={{
            borderColor: "rgba(140, 140, 160, 1)",
            borderWidth: "1px",
            backgroundColor: isSelected ? "rgba(49, 49, 58, 1)" : "transparent",
          }}
        >
          {isSelected && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="size-2 rounded-full"
                style={{
                  backgroundColor:
                    questionType === POLL_QUESTION_TYPE.MULTIPLE
                      ? "#efefef"
                      : "white",
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Option key (A, B, C, D) - always beside radio on same line */}
      <span className="font-['Reddit_Sans',sans-serif] font-normal leading-5 shrink-0 whitespace-nowrap text-sm text-text-option">
        {optionKey}
      </span>
      {/* Option label/description - if different from key */}
      {option.label !== optionKey && (
        <span className="font-['Reddit_Sans',sans-serif] font-normal leading-5 flex-1 min-w-0 text-sm text-text-option truncate">
          {option.label}
        </span>
      )}
    </div>
  );
};
