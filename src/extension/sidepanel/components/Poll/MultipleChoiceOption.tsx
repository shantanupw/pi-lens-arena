import { MultipleChoiceOptionProps, OPTION_ID_TO_LABEL } from "./types";

export const MultipleChoiceOption = ({
  option,
  isSelected,
  onClick,
}: MultipleChoiceOptionProps) => {
  const optionKey =
    typeof option.id === "number"
      ? (OPTION_ID_TO_LABEL[option.id] ?? String(option.id))
      : (OPTION_ID_TO_LABEL[Number(option.id)] ?? String(option.id));

  return (
    <div
      className={`border border-solid flex flex-row flex-nowrap gap-3 h-16 items-center px-3 py-2 rounded-xl shrink-0 w-full cursor-pointer transition-all duration-200 hover:bg-grey-50 ${
        option.disabled
          ? "opacity-50 cursor-not-allowed"
          : "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--PrimaryColors-500,#B2A9FF)]"
      }`}
      style={{
        backgroundColor: isSelected ? "#332E56" : undefined,
        borderColor: isSelected
          ? "var(--PrimaryColors-500, #B2A9FF)"
          : "rgba(140, 140, 160, 1)",
        borderWidth: "1px",
      }}
      onClick={option.disabled ? undefined : onClick}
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
      {/* Checkbox indicator */}
      <div className="relative shrink-0 size-5 flex items-center justify-center">
        <div
          className="size-5 rounded border transition-all duration-200"
          style={{
            borderColor: "rgba(140, 140, 160, 1)",
            borderWidth: "1px",
            backgroundColor: isSelected ? "rgba(49, 49, 58, 1)" : "transparent",
          }}
        >
          {isSelected && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="size-3 rounded-[1.67px] bg-[#efefef]" />
            </div>
          )}
        </div>
      </div>

      {/* Option key (A, B, C, D) - always beside checkbox on same line */}
      <span className="font-['Reddit_Sans',sans-serif] font-normal leading-7 shrink-0 whitespace-nowrap text-lg text-text-heading">
        {optionKey}
      </span>
      {/* Option label/description - if different from key */}
      {option.label !== optionKey && (
        <span className="font-['Reddit_Sans',sans-serif] font-normal leading-7 flex-1 min-w-0 text-lg text-text-heading truncate">
          {option.label}
        </span>
      )}
    </div>
  );
};
