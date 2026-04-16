import { PollSubmitButtonProps } from "./types";

export const PollSubmitButton = ({
  label = "Submit",
  onClick,
  disabled = false,
  className = "",
  isAwaitingResult = false,
}: PollSubmitButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isAwaitingResult}
      className={`flex h-12 items-center justify-center px-6 py-3 rounded-md shrink-0 w-full font-['Reddit_Sans',sans-serif] font-semibold leading-6 text-base transition-all duration-200 ${
        disabled || isAwaitingResult
          ? "text-[#09090B] cursor-not-allowed"
          : "bg-grey-900 text-[#09090B] hover:opacity-90"
      } ${className}`}
      style={{
        backgroundColor:
          disabled || isAwaitingResult
            ? "#89898B" // Disabled or awaiting result
            : "#D9D9DA", // Enabled (selected option)
      }}
      aria-label={label}
    >
      {label}
    </button>
  );
};
