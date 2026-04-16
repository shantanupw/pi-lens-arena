interface FeedbackOptionProps {
  option: { id: string; label: string };
  isSelected: boolean;
  onToggle: () => void;
}

export const FeedbackOption = ({
  option,
  isSelected,
  onToggle,
}: FeedbackOptionProps) => {
  return (
    <div
      className="flex gap-2.5 items-center relative rounded px-2.5 py-0.5 shrink-0 w-full cursor-pointer hover:bg-grey-50 transition-colors"
      onClick={onToggle}
      role="checkbox"
      aria-checked={isSelected}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle();
        }
      }}
    >
      {/* Checkbox */}
      <div className="flex items-start relative shrink-0">
        <div className="box-border flex gap-2 items-center p-0.5 relative shrink-0">
          <div className="box-border flex gap-2.5 items-start p-0.5 relative shrink-0">
            {isSelected ? (
              <div className="relative shrink-0 size-4">
                <div className="absolute inset-0">
                  <img
                    alt="Checked"
                    className="block max-w-none size-full"
                    src="https://www.figma.com/api/mcp/asset/0cd14a30-07ff-4d16-8d87-32cc707822d0"
                  />
                </div>
              </div>
            ) : (
              <div className="bg-grey-white border border-[#42424d] border-solid rounded shrink-0 size-4" />
            )}
          </div>
        </div>
      </div>
      {/* Label */}
      <div className="flex flex-1 flex-col font-['Reddit_Sans',sans-serif] font-normal justify-center leading-0 min-h-0 min-w-0 relative shrink-0 text-base text-text-body">
        <p className="leading-6 whitespace-pre-wrap">{option.label}</p>
      </div>
    </div>
  );
};
