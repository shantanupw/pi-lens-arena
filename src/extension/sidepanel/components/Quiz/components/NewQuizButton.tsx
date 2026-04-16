import Plus from "./svg/Plus.svg";

interface NewQuizButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

const NewQuizButton = ({ onClick, disabled = false }: NewQuizButtonProps) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-md border border-[#3d3d3d] bg-[#101014] px-4 py-2 transition-colors ${
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:bg-[#2a2a32]"
      }`}
    >
      <img src={Plus} />
      <span className="text-xs font-semibold leading-[18px] text-[#BFBFBF]">
        New Quiz
      </span>
    </button>
  );
};

export default NewQuizButton;
